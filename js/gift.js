// A gift lives entirely in its link: nothing is stored on a server.
export const LEVELS = [3, 7, 12];
export const MESSAGE = 280;
export const NAME = 40;

const cut = (text, most) => [...String(text)].slice(0, most).join("");

export function pack({ message, from, layers, seed }) {
  const text = JSON.stringify([1, layers, seed >>> 0, cut(from, NAME), cut(message, MESSAGE)]);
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
      from: cut(from, NAME),
      layers: LEVELS.includes(layers) ? layers : LEVELS[1],
      seed: seed >>> 0,
    };
  } catch {
    return null;
  }
}
