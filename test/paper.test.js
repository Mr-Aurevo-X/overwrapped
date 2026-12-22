import test from "node:test";
import assert from "node:assert/strict";
import { Paper, randomizer } from "../js/paper.js";

const make = (tape = () => false, seed = 7) => new Paper({ random: randomizer(seed), tape });
const run = (paper, seconds) => { for (let i = 0; i < seconds * 120; i++) paper.step(); };
function stroke(paper, from, to, seconds = 0.5) {
  paper.grab(...from);
  const steps = seconds * 120;
  for (let i = 1; i <= steps; i++) {
    paper.move(from[0] + ((to[0] - from[0]) * i) / steps, from[1] + ((to[1] - from[1]) * i) / steps);
    paper.step();
  }
  paper.release();
}
const finite = (paper) => paper.position.subarray(0, paper.count * 3).every(Number.isFinite);

test("untouched paper stays put", () => {
  const paper = make();
  run(paper, 2);
  assert.equal(paper.left, 1);
  assert.equal(paper.rips, 0);
});

test("one pull rips some of the paper, never all of it", () => {
  for (let seed = 1; seed <= 8; seed++) {
    const paper = make(undefined, seed);
    stroke(paper, [0, 0], [1.4, 0.3]);
    run(paper, 0.5);
    assert.ok(paper.rips > 5, `seed ${seed}: ${paper.rips} rips`);
    assert.ok(paper.left < 0.97 && paper.left > 0.3, `seed ${seed}: left ${paper.left}`);
  }
});

test("a layer takes several pulls but not an eternity", () => {
  for (let seed = 1; seed <= 8; seed++) {
    const paper = make(undefined, seed), random = randomizer(seed + 100);
    let pulls = 0;
    while (!paper.done && pulls < 60) {
      const angle = random() * 6.28, spot = [random() * 1.8 - 0.9, random() * 1.8 - 0.9];
      stroke(paper, spot, [spot[0] + Math.cos(angle) * 1.5, spot[1] + Math.sin(angle) * 1.5], 0.35);
      pulls++;
    }
    assert.ok(paper.done && pulls >= 3 && pulls <= 30, `seed ${seed}: ${pulls} pulls, left ${paper.left}`);
  }
});

test("tape holds better than paper", () => {
  let plain = 0, taped = 0;
  for (let seed = 1; seed <= 6; seed++) {
    for (const [tape, add] of [[() => false, (x) => (plain += x)], [() => true, (x) => (taped += x)]]) {
      const paper = make(tape, seed);
      stroke(paper, [0, 0], [0.8, 0.8]);
      add(paper.left);
    }
  }
  assert.ok(taped > plain, `${taped} vs ${plain}`);
});

test("wild gestures never break the numbers", () => {
  const paper = make();
  for (let i = 0; i < 40; i++) stroke(paper, [Math.sin(i), Math.cos(i * 2)], [Math.cos(i * 3) * 50, Math.sin(i * 5) * 50], 0.05);
  assert.ok(finite(paper));
});

test("once opened, everything falls away", () => {
  const paper = make();
  paper.open();
  run(paper, 3);
  assert.ok(paper.done && finite(paper));
  for (let i = 0; i < paper.count; i++) assert.ok(paper.position[i * 3 + 1] < -2, `point ${i}`);
});

test("no piece hangs by a single point", () => {
  const paper = make();
  for (let i = 0; i < 5; i++) stroke(paper, [Math.sin(i * 2) * 0.6, Math.cos(i * 3) * 0.6], [Math.cos(i) * 1.5, Math.sin(i) * 1.5]);
  paper.sort();
  for (let i = 0; i < paper.count; i++) {
    const waiting = new Set(paper.around[i]), [first] = waiting, queue = [first];
    waiting.delete(first);
    while (queue.length) {
      const corners = paper.triangles[queue.pop()];
      for (const t of waiting) if (paper.triangles[t].filter((j) => corners.includes(j)).length > 1) { waiting.delete(t); queue.push(t); }
    }
    assert.equal(waiting.size, 0, `point ${i}`);
  }
});
