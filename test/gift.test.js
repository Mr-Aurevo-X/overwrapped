import test from "node:test";
import assert from "node:assert/strict";
import { pack, unpack, LEVELS } from "../js/gift.js";

const gift = { message: "Joyeux Noël 🎁\nà toi", from: "Zoé", layers: LEVELS[1], seed: 42 };

test("a gift survives the trip through a link", () => {
  assert.deepEqual(unpack(pack(gift)), gift);
});

test("the link is safe to paste and does not show the message", () => {
  const code = pack({ ...gift, message: "secret" });
  assert.match(code, /^[\w-]+$/);
  assert.ok(!code.includes("secret"));
});

test("long texts are cut without breaking an emoji", () => {
  const got = unpack(pack({ ...gift, message: "🎁".repeat(400), from: "x".repeat(90) }));
  assert.equal([...got.message].length, 280);
  assert.equal(got.message, "🎁".repeat(280));
  assert.equal(got.from.length, 40);
});

test("a damaged link gives nothing instead of an error", () => {
  const code = pack(gift);
  for (const bad of ["", "%%%", "abc", code.slice(0, -5), btoa("null"), btoa("[1,2]"), btoa("{}")]) assert.equal(unpack(bad), null, bad);
});

test("a tampered number of layers falls back to a known level", () => {
  assert.ok(LEVELS.includes(unpack(pack({ ...gift, layers: 1e9 })).layers));
});

test("hidden characters cannot disguise a text, joined emojis stay whole", () => {
  const got = unpack(pack({ ...gift, from: "Zo\u202Eé\n\u2066x\u0007", message: "a\u202Eb\n👨‍👩‍👧" }));
  assert.equal(got.from, "Zoé x");
  assert.equal(got.message, "ab\n👨‍👩‍👧");
});
