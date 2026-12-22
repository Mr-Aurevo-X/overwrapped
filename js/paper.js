// A sheet of paper glued on a parcel that spans -1..1. It peels, rips and falls.
// Triangles own the shape: a rip splits a point in two and shares its triangles out.
const CELLS = 22;
const CORNERS = 3;
const TURNS = 6;
const STEP = 1 / 120;
const HAND = 0.16; // how much paper fingers pinch
const REACH = 0.06; // how far a hand can move in one step
const LIFT = 0.3;
const FEW = 0.2; // with less than this left, the rest gives up

export function randomizer(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Paper {
  constructor({ random, tape = () => false }) {
    this.random = random;
    const side = CELLS + 1;
    const most = CELLS * CELLS * 2 * CORNERS;
    this.position = new Float32Array(most * 3);
    this.before = new Float32Array(most * 3);
    this.rest = new Float32Array(most * 2);
    this.torn = new Float32Array(most);
    this.glue = new Float32Array(most); // stretch that unsticks a point, 0 once loose
    this.strength = new Float32Array(most); // stretch that rips it
    this.free = new Uint8Array(most); // belongs to a piece that nothing holds
    this.around = Array.from({ length: most }, () => []);
    this.triangles = [];
    this.lengths = [];
    this.count = side * side;
    this.held = new Map();
    this.hand = null;
    this.target = null;
    this.rips = 0;
    this.done = false;
    this.changed = false;

    for (let y = 0; y < side; y++) {
      for (let x = 0; x < side; x++) {
        const i = y * side + x;
        const inner = x > 0 && y > 0 && x < CELLS && y < CELLS;
        const shake = () => (inner ? (random() - 0.5) * 0.7 : 0);
        const u = ((x + shake()) / CELLS) * 2 - 1, v = ((y + shake()) / CELLS) * 2 - 1;
        this.rest.set([u, v], i * 2);
        this.position.set([u, v, 0], i * 3);
        this.before.set([u, v, 0], i * 3);
        const taped = tape(u, v);
        this.glue[i] = (0.01 + 0.05 * random() ** 2) * (taped ? 10 : 1);
        this.strength[i] = (0.8 + 0.6 * random()) * (taped ? 1.6 : 1);
      }
    }
    for (let y = 0; y < CELLS; y++) {
      for (let x = 0; x < CELLS; x++) {
        const a = y * side + x, b = a + 1, c = a + side, d = c + 1;
        const pair = random() < 0.5 ? [[a, b, c], [b, d, c]] : [[a, b, d], [a, d, c]];
        for (const triangle of pair) {
          for (const i of triangle) this.around[i].push(this.triangles.length);
          this.lengths.push(triangle.map((i, k) => this.flat(i, triangle[(k + 1) % 3])));
          this.triangles.push(triangle);
        }
      }
    }
    this.glued = this.count;
    this.total = this.count;
  }

  get left() { return this.glued / this.total; }

  flat(a, b) {
    return Math.hypot(this.rest[a * 2] - this.rest[b * 2], this.rest[a * 2 + 1] - this.rest[b * 2 + 1]);
  }

  /** Pinches the paper near a spot. Says whether there was any. */
  grab(x, y) {
    this.release();
    this.hand = [x, y, 0];
    this.target = [x, y];
    return this.pinch();
  }

  pinch() {
    const [x, y] = this.hand;
    for (let i = 0; i < this.count; i++) {
      const dx = this.position[i * 3] - x, dy = this.position[i * 3 + 1] - y;
      if (dx * dx + dy * dy < HAND * HAND) this.held.set(i, [dx, dy, this.position[i * 3 + 2]]);
    }
    this.hand[2] = 0;
    return this.held.size > 0;
  }

  move(x, y) { if (this.hand) this.target = [x, y]; }

  release() {
    this.held.clear();
    this.hand = null;
    this.changed = true;
  }

  /** Lets go of everything at once. */
  open() {
    for (let i = 0; i < this.count; i++) this.loosen(i);
    this.done = true;
  }

  loosen(i) {
    if (!this.glue[i]) return;
    this.glue[i] = 0;
    this.glued--;
    this.changed = true;
    this.before[i * 3 + 2] -= 0.004 + 0.012 * this.random();
  }

  step() {
    this.follow();
    this.fall();
    for (let turn = 0; turn < TURNS; turn++) this.tighten();
    this.give();
    if (this.changed) this.sort();
    if (!this.done && this.left < FEW) this.open();
  }

  follow() {
    if (!this.hand) return;
    const dx = this.target[0] - this.hand[0], dy = this.target[1] - this.hand[1];
    const far = Math.hypot(dx, dy), part = far > REACH ? REACH / far : 1;
    this.hand[0] += dx * part;
    this.hand[1] += dy * part;
    // An empty hand catches the next bit of paper it meets.
    if (!this.held.size && !this.pinch()) return;
    this.hand[2] = Math.min(LIFT, this.hand[2] + Math.min(far, REACH) * 0.5);
    for (const [i, [ox, oy, oz]] of this.held) {
      if (this.glue[i]) continue;
      this.position[i * 3] = this.hand[0] + ox;
      this.position[i * 3 + 1] = this.hand[1] + oy;
      this.position[i * 3 + 2] = this.hand[2] + oz;
    }
    // Fingers that moved away from glued paper pull it off.
    if (this.hand[2] > 0.02) for (const i of this.held.keys()) this.loosen(i);
  }

  fall() {
    const { position, before } = this;
    for (let i = 0; i < this.count; i++) {
      if (this.glue[i]) continue;
      const pull = this.free[i] ? 7 : 0.8;
      for (let k = i * 3, axis = 0; axis < 3; axis++, k++) {
        const now = position[k];
        const speed = Math.max(-0.08, Math.min(0.08, (now - before[k]) * (axis === 2 ? 0.95 : 0.985)));
        before[k] = now;
        position[k] = now + speed - (axis === 1 ? pull * STEP * STEP : 0);
      }
      if (position[i * 3 + 2] < 0) position[i * 3 + 2] = 0;
    }
  }

  distance(a, b) {
    const p = this.position;
    const x = p[b * 3] - p[a * 3], y = p[b * 3 + 1] - p[a * 3 + 1], z = p[b * 3 + 2] - p[a * 3 + 2];
    return Math.sqrt(x * x + y * y + z * z); // much faster than Math.hypot
  }

  tighten() {
    const p = this.position, { glue, held } = this;
    for (let t = 0; t < this.triangles.length; t++) {
      const triangle = this.triangles[t];
      if (glue[triangle[0]] && glue[triangle[1]] && glue[triangle[2]]) continue;
      for (let k = 0; k < 3; k++) {
        const a = triangle[k], b = triangle[(k + 1) % 3];
        const wa = glue[a] || held.has(a) ? 0 : 1, wb = glue[b] || held.has(b) ? 0 : 1;
        if (!wa && !wb) continue;
        const now = this.distance(a, b) || 1e-6, length = this.lengths[t][k];
        // Paper hardly stretches, but it crumples easily.
        const push = ((now - length) / now) * (now < length ? 0.25 : 0.9) / (wa + wb);
        for (let axis = 0; axis < 3; axis++) {
          const d = (p[b * 3 + axis] - p[a * 3 + axis]) * push;
          p[a * 3 + axis] += d * wa;
          p[b * 3 + axis] -= d * wb;
        }
      }
    }
  }

  give() {
    for (let t = 0; t < this.triangles.length; t++) {
      const triangle = this.triangles[t];
      if (this.glue[triangle[0]] && this.glue[triangle[1]] && this.glue[triangle[2]]) continue;
      for (let k = 0; k < 3; k++) {
        const a = this.triangles[t][k], b = this.triangles[t][(k + 1) % 3];
        const stretch = this.distance(a, b) / this.lengths[t][k] - 1;
        if (stretch < 0.03) continue;
        // A rip that has started goes on more easily.
        const hold = Math.min(this.strength[a] * (this.torn[a] ? 0.6 : 1), this.strength[b] * (this.torn[b] ? 0.6 : 1));
        const stuck = this.glue[a] && this.glue[b] ? 0 : this.glue[a] || this.glue[b];
        if (stuck && stretch > stuck && stuck < hold) this.loosen(this.glue[a] ? a : b);
        else if (stretch > hold && !this.split(a, b) && !this.split(b, a) && stuck) this.loosen(this.glue[a] ? a : b);
      }
    }
  }

  /** Rips the paper at `i`, across the line that goes to `to`. */
  split(i, to) {
    const { rest } = this;
    const x = rest[i * 2], y = rest[i * 2 + 1], dx = rest[to * 2] - x, dy = rest[to * 2 + 1] - y;
    const away = [], stay = [];
    for (const t of this.around[i]) {
      let cx = 0, cy = 0;
      for (const j of this.triangles[t]) { cx += rest[j * 2] / 3; cy += rest[j * 2 + 1] / 3; }
      ((cx - x) * dx + (cy - y) * dy > 0 ? away : stay).push(t);
    }
    if (!away.length || !stay.length) return false;
    this.part(i, stay, away);
    this.rips++;
    return true;
  }

  /** Gives the triangles in `away` their own copy of point `i`. */
  part(i, stay, away) {
    const { rest } = this, copy = this.count++;
    for (let axis = 0; axis < 3; axis++) {
      this.position[copy * 3 + axis] = this.position[i * 3 + axis];
      this.before[copy * 3 + axis] = this.before[i * 3 + axis];
    }
    rest[copy * 2] = rest[i * 2];
    rest[copy * 2 + 1] = rest[i * 2 + 1];
    this.strength[copy] = this.strength[i];
    this.torn[i] = this.torn[copy] = 1;
    this.around[i] = stay;
    this.around[copy] = away;
    for (const t of away) this.triangles[t][this.triangles[t].indexOf(i)] = copy;
    this.changed = true;
  }

  /** Triangles around `i` that hold on to each other by more than that point. */
  fan(i) {
    const all = this.around[i], fan = [all[0]];
    for (let n = 0; n < fan.length; n++) {
      const [a, b, c] = this.triangles[fan[n]];
      for (const t of all) {
        if (fan.includes(t)) continue;
        if (this.triangles[t].some((j) => j !== i && (j === a || j === b || j === c))) fan.push(t);
      }
    }
    return fan;
  }

  /** Finds the pieces nothing holds any more, and drops the crumbs. */
  sort() {
    // Copies made on the way are checked in turn.
    for (let i = 0; i < this.count; i++) {
      if (!this.torn[i] && this.around[i].length < 2) continue;
      const fan = this.fan(i);
      if (fan.length < this.around[i].length) this.part(i, fan, this.around[i].filter((t) => !fan.includes(t)));
    }
    this.changed = false;
    const parent = Int32Array.from({ length: this.count }, (_, i) => i);
    const root = (i) => { while (parent[i] !== i) i = parent[i] = parent[parent[i]]; return i; };
    for (const [a, b, c] of this.triangles) { parent[root(b)] = root(a); parent[root(c)] = root(a); }
    const size = new Uint16Array(this.count), holds = new Uint8Array(this.count);
    for (const [a] of this.triangles) size[root(a)]++;
    for (let i = 0; i < this.count; i++) if (this.glue[i] && size[root(i)] <= 6) this.loosen(i);
    for (let i = 0; i < this.count; i++) if (this.glue[i] || this.held.has(i)) holds[root(i)] = 1;
    for (let i = 0; i < this.count; i++) this.free[i] = holds[root(i)] ? 0 : 1;
  }
}
