import { pack, unpack, LEVELS, MESSAGE, NAME } from "./gift.js";
import { words, language, duration } from "./words.js";
import { Sound } from "./sound.js";
import { Parcel } from "./unwrap.js";

const $ = (id) => document.getElementById(id);
const sound = new Sound();
let parcel = null, away = 0, hiddenAt = 0, link = "", timeText = "";

document.documentElement.lang = language;
for (const node of document.querySelectorAll("[data-word]")) node.textContent = words[node.dataset.word];
for (const node of document.querySelectorAll("[data-hint]")) node.placeholder = words[node.dataset.hint];
document.querySelectorAll("[data-sheets]").forEach((node, i) => { node.textContent = words.sheets(LEVELS[i]); });
$("link").ariaLabel = words.link;
$("message").maxLength = MESSAGE;
$("from").maxLength = NAME;
$("send").hidden = !navigator.share;
$("tell").hidden = !navigator.share;

function show(name) {
  for (const part of ["make", "sent", "play", "card"]) $(part).hidden = part !== name && !(name === "card" && part === "play");
  document.body.classList.toggle("playing", name === "play" || name === "card");
  // Screen readers and keyboards follow the page.
  $(name).querySelector("h1")?.focus();
}

function make() {
  parcel?.close();
  parcel = null;
  show("make");
}

function play(gift) {
  parcel?.close();
  show("play");
  $("who").textContent = words.gift(gift.from);
  $("count").textContent = words.left(gift.layers);
  $("quip").textContent = words.start;
  $("give").hidden = false;
  // A fresh canvas each time: a lost one never comes back.
  const canvas = $("parcel").cloneNode();
  canvas.ariaLabel = words.start;
  $("parcel").replaceWith(canvas);
  const quips = [...words.quips].sort(() => Math.random() - 0.5);
  let began = 0;
  const open = (skipped = false) => {
    sound.tada();
    timeText = skipped ? "" : duration(performance.now() - began - away);
    $("quip").textContent = $("count").textContent = "";
    $("give").hidden = true;
    $("text").textContent = gift.message;
    $("signed").textContent = gift.from ? `— ${gift.from}` : "";
    $("time").textContent = skipped ? words.skipped : words.time(timeText);
    $("tell").hidden = skipped || !navigator.share;
    show("card");
    $("card").focus();
  };
  $("again").onclick = () => play(gift);
  try {
    parcel = new Parcel(canvas, {
      layers: gift.layers, seed: gift.seed, fragile: words.fragile, sound,
      onTouch: () => { if (!began) { began = performance.now(); away = 0; } sound.start(); },
      onLayer: (left) => { $("count").textContent = words.left(left); $("quip").textContent = quips.pop() ?? ""; },
      onOpen: open,
    });
    $("give").onclick = () => { sound.start(); parcel.skip(); };
  } catch (error) {
    // Without WebGL there is no paper to tear, but the message still arrives.
    console.warn(error);
    parcel = null;
    open(true);
  }
}

function route() {
  const code = location.hash.slice(1);
  const gift = code && unpack(code);
  $("broken").hidden = !code || Boolean(gift);
  if (gift) play(gift); else make();
}

$("form").addEventListener("submit", (event) => {
  event.preventDefault();
  const message = $("message").value.trim();
  if (!message) { $("message").focus(); return; }
  const layers = Number(new FormData(event.target).get("layers"));
  const seed = crypto.getRandomValues(new Uint32Array(1))[0];
  link = `${location.origin}${location.pathname}#${pack({ message, from: $("from").value.trim(), layers, seed })}`;
  $("link").value = link;
  $("copy").textContent = words.copy;
  show("sent");
});
$("copy").onclick = async () => {
  let copied = true;
  try { await navigator.clipboard.writeText(link); } catch {
    $("link").focus();
    $("link").setSelectionRange(0, link.length);
    copied = document.execCommand("copy");
  }
  $("copy").textContent = copied ? words.copied : words.byHand;
};
const share = (data) => navigator.share(data).catch(() => { /* closed without choosing */ });
$("send").onclick = () => share({ text: words.invite, url: link });
$("tell").onclick = () => share({ text: words.brag(timeText) });
$("try").onclick = () => { location.hash = link.split("#")[1]; };
const fresh = () => { $("form").reset(); if (location.hash) location.hash = ""; else make(); };
$("another").onclick = fresh;
$("revenge").onclick = fresh;
// The clock stops while the page is out of sight.
document.addEventListener("visibilitychange", () => {
  if (document.hidden) hiddenAt = performance.now();
  else if (hiddenAt) away += performance.now() - hiddenAt;
});
addEventListener("hashchange", route);
route();
