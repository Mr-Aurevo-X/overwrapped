// The parcel: one sheet at a time, each a little smaller than the last.
import { Paper, randomizer } from "./paper.js";
import { papers, box } from "./wraps.js";
import { View } from "./view.js";

const FRAME = 1000 / 120;

export class Parcel {
  constructor(canvas, { layers, seed, fragile, sound, onTouch, onLayer, onOpen }) {
    Object.assign(this, { canvas, layers, sound, onTouch, onLayer, onOpen });
    this.random = randomizer(seed);
    this.wraps = papers(layers, this.random, fragile);
    this.prepare();
    this.index = 0;
    this.falling = [];
    this.sheet = this.next();
    this.heard = 0;
    this.behind = 0;
    this.stop = new AbortController();
    const on = (name, act) => canvas.addEventListener(name, act, { signal: this.stop.signal });
    on("pointerdown", (event) => this.down(event));
    on("pointermove", (event) => { if (event.pointerId === this.pointer) this.sheet?.move(...this.spot(event)); });
    for (const name of ["pointerup", "pointercancel", "lostpointercapture"]) on(name, (event) => { if (event.pointerId === this.pointer) this.up(); });
    on("contextmenu", (event) => event.preventDefault());
    // Phones may take the graphics away while the page is in the background.
    on("webglcontextlost", (event) => { event.preventDefault(); this.lost = true; });
    on("webglcontextrestored", () => { this.lost = false; this.prepare(); });
    this.last = performance.now();
    this.frame = requestAnimationFrame((now) => this.tick(now));
  }

  prepare() {
    this.view = new View(this.canvas);
    for (const wrap of this.wraps) wrap.texture = this.view.texture(wrap.picture);
    this.box = this.view.texture(this.cardboard ??= box());
  }

  next() {
    const wrap = this.wraps[this.index];
    return wrap ? new Paper({ random: this.random, tape: wrap.tape }) : null;
  }

  size(index) {
    const { clientWidth: width, clientHeight: height } = this.canvas;
    const share = this.layers > 1 ? index / (this.layers - 1) : 0;
    const onItsSide = width > height && height <= 480;
    return Math.min(width * (onItsSide ? 0.19 : 0.42), height * (onItsSide ? 0.42 : 0.29), 250) * (1 - 0.38 * share);
  }

  middle() { return { x: this.canvas.clientWidth / 2, y: this.canvas.clientHeight * 0.5 }; }

  spot(event) {
    const middle = this.middle(), size = this.size(this.index), area = this.canvas.getBoundingClientRect();
    return [(event.clientX - area.left - middle.x) / size, (middle.y - event.clientY + area.top) / size];
  }

  down(event) {
    if (this.pointer !== undefined || !this.sheet || event.button > 0) return;
    this.pointer = event.pointerId;
    try { this.canvas.setPointerCapture(event.pointerId); } catch { /* the finger is already gone */ }
    this.onTouch();
    this.sheet.grab(...this.spot(event));
  }

  up() {
    this.pointer = undefined;
    this.sheet?.release();
    this.onTouch(); // iPhones only allow sound once the finger is lifted
  }

  tick(now) {
    this.behind = Math.min(this.behind + now - this.last, FRAME * 3);
    this.last = now;
    while (this.behind >= FRAME) {
      this.behind -= FRAME;
      this.sheet?.step();
      for (const old of this.falling) { old.sheet.step(); old.steps++; }
    }
    if (this.sheet && this.sheet.rips > this.heard) this.sound.rip(this.sheet.rips - this.heard);
    this.heard = this.sheet?.rips ?? 0;
    if (this.sheet?.done) this.peeled();
    this.falling = this.falling.filter((old) => old.steps < 190);
    if (!this.lost) this.draw();
    if (this.sheet || this.falling.length) this.frame = requestAnimationFrame((time) => this.tick(time));
    else this.close();
  }

  peeled() {
    this.sheet.release();
    this.falling.push({ sheet: this.sheet, wrap: this.wraps[this.index], size: this.size(this.index), steps: 0 });
    this.index++;
    this.sheet = this.next();
    this.heard = 0;
    this.pointer = undefined;
    if (this.sheet) { this.sound.layer(); this.onLayer(this.layers - this.index); } else this.onOpen();
  }

  draw() {
    const { view } = this;
    view.begin(this.middle());
    if (this.sheet) {
      const under = this.wraps[this.index + 1];
      // The next layer waits right below, at its own size, on the box it wraps.
      view.flat(this.box, this.size(this.index), 0);
      view.flat(under ? under.texture : this.box, this.size(this.index + (under ? 1 : 0)), 0.01);
      view.paper(this.sheet, this.wraps[this.index].texture, this.size(this.index), 0.02);
    }
    for (const old of [...this.falling].reverse()) {
      view.above();
      view.paper(old.sheet, old.wrap.texture, old.size, 0.02);
    }
  }

  skip() {
    if (!this.sheet) return;
    this.sheet = null;
    this.onOpen(true);
  }

  close() {
    this.stop.abort();
    cancelAnimationFrame(this.frame);
    for (const wrap of this.wraps) this.view.drop(wrap.texture);
    this.view.drop(this.box);
    this.wraps = [];
  }
}
