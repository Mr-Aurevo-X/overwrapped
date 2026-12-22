// Draws the wrapping papers. Every picture is made here, there is nothing to download.
const SIZE = 512;

function sheet(draw) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  draw(canvas.getContext("2d"));
  return canvas;
}

const fill = (g, color) => { g.fillStyle = color; g.fillRect(0, 0, SIZE, SIZE); };
const spread = (random, count, draw) => {
  for (let i = 0; i < count; i++) {
    const row = Math.floor(i / 5), column = i % 5;
    draw((column + (row % 2) * 0.5) * 114 + random() * 14, row * 100 + 40 + random() * 14, random());
  }
};
function star(g, x, y, big, points = 5) {
  g.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 ? big * 0.42 : big, a = (i * Math.PI) / points - Math.PI / 2;
    g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  g.fill();
}

const stripes = (one, two, thin) => (g) => {
  fill(g, one);
  g.rotate(-Math.PI / 4);
  for (let x = -SIZE; x < SIZE * 2; x += 72) {
    g.fillStyle = two; g.fillRect(x, 0, 34, SIZE * 2);
    g.fillStyle = thin; g.fillRect(x + 48, 0, 6, SIZE * 2);
  }
  g.resetTransform();
};
const stars = (g, random) => { fill(g, "#1d3461"); g.fillStyle = "#ffd166"; spread(random, 30, (x, y, r) => star(g, x, y, 14 + r * 14)); };
const trees = (g, random) => {
  fill(g, "#f4efe1");
  spread(random, 30, (x, y) => {
    g.fillStyle = "#8a5a34"; g.fillRect(x - 5, y + 24, 10, 14);
    g.fillStyle = "#2a7f5b";
    for (const [top, wide] of [[-34, 18], [-16, 25], [4, 32]]) { g.beginPath(); g.moveTo(x, y + top); g.lineTo(x + wide, y + top + 26); g.lineTo(x - wide, y + top + 26); g.fill(); }
    g.fillStyle = "#e5383b"; star(g, x, y - 36, 9);
  });
};
const dots = (g, random) => { fill(g, "#ef6f8f"); spread(random, 30, (x, y, r) => { g.fillStyle = r < 0.3 ? "#ffd9e2" : "#fff"; g.beginPath(); g.arc(x, y, 20, 0, 7); g.fill(); }); };
const flakes = (g, random) => {
  fill(g, "#3fa7c4"); g.strokeStyle = "#fff"; g.lineWidth = 4; g.lineCap = "round";
  spread(random, 30, (x, y, r) => {
    for (let i = 0; i < 6; i++) {
      g.save(); g.translate(x, y); g.rotate((i * Math.PI) / 3 + r);
      g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -28); g.moveTo(-8, -26); g.lineTo(0, -17); g.lineTo(8, -26); g.stroke(); g.restore();
    }
  });
};
const kraft = (words) => (g, random) => {
  fill(g, "#c89b6a");
  for (let i = 0; i < 1500; i++) { g.fillStyle = random() < 0.5 ? "#0000000d" : "#ffffff14"; g.fillRect(random() * SIZE, random() * SIZE, 2 + random() * 16, 1.5); }
  g.save(); g.translate(SIZE / 2, SIZE / 2); g.rotate(-0.16);
  g.strokeStyle = g.fillStyle = "#a12a23"; g.lineWidth = 8;
  g.font = "900 62px Impact, 'Arial Black', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  const wide = Math.min(400, g.measureText(words).width);
  g.strokeRect(-wide / 2 - 26, -54, wide + 52, 108); g.fillText(words, 0, 5, 400); g.restore();
};
const news = (g, random) => {
  fill(g, "#e9e6dc"); g.fillStyle = "#2b2b2b"; g.font = "900 60px Georgia, serif"; g.textAlign = "center";
  g.fillText("THE DAILY WRAP", SIZE / 2, 74, 470); g.fillRect(20, 92, 472, 4);
  for (let column = 0; column < 3; column++) {
    const x = 20 + column * 162;
    g.fillStyle = "#4a4a4a"; g.fillRect(x, 112, 148, 20);
    if (column === 1) { g.fillStyle = "#a5a29a"; g.fillRect(x, 146, 148, 120); }
    g.fillStyle = "#8f8c84";
    for (let y = column === 1 ? 280 : 146; y < 500; y += 12) g.fillRect(x, y, 148 - (random() < 0.2 ? random() * 90 : 0), 5);
  }
};

/** Papers from the outside in, a different order for each gift. */
export function papers(count, random, fragile) {
  const all = [stripes("#d62839", "#fff", "#2a9d5c"), stars, trees, kraft(fragile), dots, flakes, news, stripes("#5a2a83", "#f7c948", "#fff")];
  const order = all.map((draw) => [random(), draw]).sort((a, b) => a[0] - b[0]).map(([, draw]) => draw);
  // The prettiest one is always on the outside.
  const first = order.indexOf(all[0]);
  [order[0], order[first]] = [order[first], order[0]];
  return Array.from({ length: count }, (_, i) => wrap(order[i % order.length], random, i));
}

function wrap(draw, random, index) {
  const strips = Array.from({ length: Math.min(2 + index, 5) }, () => ({
    x: random() * 1.3 - 0.65, y: random() * 1.3 - 0.65, angle: random() * Math.PI, long: 0.35 + random() * 0.3, wide: 0.075,
  }));
  const local = (strip, u, v) => {
    const c = Math.cos(strip.angle), s = Math.sin(strip.angle), x = u - strip.x, y = v - strip.y;
    return Math.abs(x * c + y * s) < strip.long && Math.abs(y * c - x * s) < strip.wide;
  };
  const picture = sheet((g) => {
    draw(g, random);
    // Folds of a wrapped box.
    const fold = g.createLinearGradient(0, 0, SIZE, 0);
    for (const [at, color] of [[0, "#0004"], [0.04, "#0000"], [0.62, "#0000"], [0.635, "#0003"], [0.64, "#fff4"], [0.66, "#fff0"], [0.96, "#0000"], [1, "#0004"]]) fold.addColorStop(at, color);
    fill(g, fold);
    for (const strip of strips) {
      g.save();
      g.translate(((strip.x + 1) / 2) * SIZE, ((1 - strip.y) / 2) * SIZE); g.rotate(-strip.angle);
      const long = (strip.long * SIZE) / 2, wide = (strip.wide * SIZE) / 2;
      g.fillStyle = "#d9b77ecc"; g.strokeStyle = "#7a5a2a66"; g.lineWidth = 2;
      g.beginPath(); g.moveTo(-long, -wide);
      for (let x = -long; x <= long; x += 8) g.lineTo(x, -wide);
      for (let y = -wide; y <= wide; y += 6) g.lineTo(long + (Math.round(y / 6) % 2) * 4, y);
      for (let y = wide; y >= -wide; y -= 6) g.lineTo(-long + (Math.round(y / 6) % 2) * 4, y);
      g.closePath(); g.fill(); g.stroke();
      g.fillStyle = "#fff5"; g.fillRect(-long + 4, -wide + 4, long * 2 - 8, 5);
      g.restore();
    }
  });
  return { picture, tape: (u, v) => strips.some((strip) => local(strip, u, v)) };
}

export function box() {
  return sheet((g) => {
    fill(g, "#b98a5a"); g.fillStyle = "#a87a4c";
    for (let y = 0; y < SIZE; y += 14) g.fillRect(0, y, SIZE, 5);
    g.fillStyle = "#d9b77e"; g.fillRect(0, SIZE / 2 - 30, SIZE, 60);
  });
}
