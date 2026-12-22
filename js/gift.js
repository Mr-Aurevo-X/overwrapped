// A gift lives entirely in its link: nothing is stored on a server.
export const LEVELS = [3, 7, 12];
export const MESSAGE = 280;
export const NAME = 40;

// Characters that reverse or hide text could disguise who is writing.
const HIDDEN = /[\u202A-\u202E\u2066-\u2069\u200E\u200F]|(?!\n)\p{Cc}/gu;
const cut = (text, most) => [...String(text).replace(HIDDEN, "")].slice(0, most).join("");
const line = (text) => cut(String(text).replace(/\s+/g, " "), NAME);

export function pack({ message, from, layers, seed }) {
  const text = JSON.stringify([1, layers, seed >>> 0, line(from), cut(message, MESSAGE)]);
  const bytes = new TextEncoder().encode(text);
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function unpack(code) {
  try {
    const bytes = Uint8Array.from(atob(code.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
    const [version, layers, seed, from, message] = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
    if (version !== 1 || typeof message !== "string" || typeof from !== "string") return null;
    return {
      message: cut(message, MESSAGE),
      from: line(from),
      layers: LEVELS.includes(layers) ? layers : LEVELS[1],
      seed: seed >>> 0,
    };
  } catch {
    return null;
  }
}
