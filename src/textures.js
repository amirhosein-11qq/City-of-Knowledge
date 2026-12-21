/* بافت‌های تاریخی — همه به‌صورت رویه‌ای (procedural) روی canvas ساخته می‌شوند */
import * as THREE from "../vendor/three.module.js";

let seed = 20241;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const R = (a, b) => a + rnd() * (b - a);

function cv(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h || w;
  return c;
}

function done(c, rx = 1, ry = 1) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/* ---------- سازنده‌ها ---------- */

function brick() {
  const S = 256, c = cv(S), g = c.getContext("2d");
  g.fillStyle = "#8d6a4d";
  g.fillRect(0, 0, S, S);
  const rows = 8, bh = S / rows, cols = 4, bw = S / cols;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (bw / 2);
    for (let i = -1; i <= cols; i++) {
      const x = i * bw + off, y = r * bh;
      const k = 0.74 + rnd() * 0.4;
      g.fillStyle = `rgb(${(186 * k) | 0},${(118 * k) | 0},${(78 * k) | 0})`;
      g.fillRect(x + 2, y + 2, bw - 4, bh - 4);
      g.fillStyle = `rgba(255,235,200,${0.05 + rnd() * 0.05})`;
      g.fillRect(x + 3, y + 3, bw - 6, 1.5);
    }
  }
  return c;
}

function tile() {
  const S = 256, c = cv(S), g = c.getContext("2d");
  g.fillStyle = "#0e4a55";
  g.fillRect(0, 0, S, S);
  const cell = S / 4;
  const star = (cx, cy, r1, r2, col) => {
    g.beginPath();
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 - Math.PI / 2;
      const rr = i % 2 ? r2 : r1;
      const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
      i ? g.lineTo(x, y) : g.moveTo(x, y);
    }
    g.closePath();
    g.fillStyle = col;
    g.fill();
  };
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 4; j++) {
      const cx = i * cell + cell / 2, cy = j * cell + cell / 2;
      g.fillStyle = (i + j) % 2 ? "#125863" : "#0b4650";
      g.fillRect(i * cell, j * cell, cell, cell);
      star(cx, cy, cell * 0.42, cell * 0.2, "#dfe6d2");
      star(cx, cy, cell * 0.3, cell * 0.14, "#1f8fa0");
      g.fillStyle = "#8fd3cf";
      g.fillRect(i * cell + 2, j * cell + 2, 4, 4);
      g.fillRect(i * cell + cell - 6, j * cell + cell - 6, 4, 4);
    }
  }
  return c;
}

function plaster() {
  const S = 256, c = cv(S), g = c.getContext("2d");
  g.fillStyle = "#efe2c8";
  g.fillRect(0, 0, S, S);
  for (let i = 0; i < 2600; i++) {
    const a = rnd() * 0.1;
    g.fillStyle = rnd() > 0.5 ? `rgba(120,95,60,${a})` : `rgba(255,255,235,${a})`;
    g.fillRect(R(0, S), R(0, S), R(1, 3), R(1, 3));
  }
  g.strokeStyle = "rgba(150,125,90,.18)";
  g.lineWidth = 1;
  for (let i = 0; i < 6; i++) {
    g.beginPath();
    let x = R(0, S), y = R(0, S);
    g.moveTo(x, y);
    for (let k = 0; k < 4; k++) {
      x += R(-26, 26);
      y += R(6, 30);
      g.lineTo(x, y);
    }
    g.stroke();
  }
  return c;
}

function stone() {
  const S = 256, c = cv(S), g = c.getContext("2d");
  g.fillStyle = "#6f6553";
  g.fillRect(0, 0, S, S);
  const n = 4, s = S / n;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const k = 0.86 + rnd() * 0.28;
      g.fillStyle = `rgb(${(168 * k) | 0},${(158 * k) | 0},${(138 * k) | 0})`;
      g.fillRect(i * s + 2, j * s + 2, s - 4, s - 4);
      g.fillStyle = `rgba(90,80,60,${0.05 + rnd() * 0.08})`;
      for (let k2 = 0; k2 < 12; k2++) g.fillRect(i * s + R(4, s - 8), j * s + R(4, s - 8), R(1, 5), R(1, 4));
    }
  }
  return c;
}

function sand() {
  const S = 256, c = cv(S), g = c.getContext("2d");
  g.fillStyle = "#d6c09a";
  g.fillRect(0, 0, S, S);
  for (let i = 0; i < 5000; i++) {
    const a = 0.05 + rnd() * 0.12;
    g.fillStyle = rnd() > 0.45 ? `rgba(150,125,85,${a})` : `rgba(255,246,220,${a})`;
    g.fillRect(R(0, S), R(0, S), R(1, 2.5), R(1, 2.5));
  }
  return c;
}

function carpet() {
  const S = 256, c = cv(S), g = c.getContext("2d");
  g.fillStyle = "#6f1c2c";
  g.fillRect(0, 0, S, S);
  const band = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  band(0, 0, S, 18, "#1d3557");
  band(0, S - 18, S, 18, "#1d3557");
  band(0, 0, 18, S, "#1d3557");
  band(S - 18, 0, 18, S, "#1d3557");
  g.strokeStyle = "#d8c188";
  g.lineWidth = 2;
  g.strokeRect(9, 9, S - 18, S - 18);
  g.strokeRect(22, 22, S - 44, S - 44);
  // مدالیون مرکزی
  g.beginPath();
  g.moveTo(S / 2, 54);
  g.lineTo(S - 54, S / 2);
  g.lineTo(S / 2, S - 54);
  g.lineTo(54, S / 2);
  g.closePath();
  g.fillStyle = "#1f5f6b";
  g.fill();
  g.beginPath();
  g.moveTo(S / 2, 74);
  g.lineTo(S - 74, S / 2);
  g.lineTo(S / 2, S - 74);
  g.lineTo(74, S / 2);
  g.closePath();
  g.fillStyle = "#e0cd94";
  g.fill();
  for (let i = 0; i < 40; i++) {
    g.fillStyle = rnd() > 0.5 ? "rgba(224,205,148,.55)" : "rgba(31,95,107,.55)";
    const x = R(26, S - 26), y = R(26, S - 26);
    g.fillRect(x, y, 6, 3);
    g.fillRect(x + 1, y - 2, 4, 7);
  }
  return c;
}

function wood() {
  const S = 128, c = cv(S), g = c.getContext("2d");
  g.fillStyle = "#6b4a2b";
  g.fillRect(0, 0, S, S);
  for (let i = 0; i < 70; i++) {
    g.strokeStyle = `rgba(${R(40, 90) | 0},${R(26, 60) | 0},${R(12, 34) | 0},${R(0.06, 0.24)})`;
    g.lineWidth = R(0.6, 2.4);
    g.beginPath();
    const y = R(0, S);
    g.moveTo(0, y);
    g.bezierCurveTo(S * 0.3, y + R(-5, 5), S * 0.6, y + R(-5, 5), S, y + R(-4, 4));
    g.stroke();
  }
  return c;
}

function water() {
  const S = 256, c = cv(S), g = c.getContext("2d");
  const grd = g.createLinearGradient(0, 0, 0, S);
  grd.addColorStop(0, "#1e7a86");
  grd.addColorStop(1, "#12545f");
  g.fillStyle = grd;
  g.fillRect(0, 0, S, S);
  for (let i = 0; i < 90; i++) {
    g.strokeStyle = `rgba(190,235,235,${R(0.05, 0.22)})`;
    g.lineWidth = R(0.8, 2.6);
    g.beginPath();
    const y = R(0, S), x = R(-20, S);
    g.moveTo(x, y);
    g.bezierCurveTo(x + 20, y - 4, x + 40, y + 4, x + R(40, 90), y);
    g.stroke();
  }
  return c;
}

function stars() {
  const S = 256, c = cv(S), g = c.getContext("2d");
  g.fillStyle = "#0b1b30";
  g.fillRect(0, 0, S, S);
  const pts = [];
  for (let i = 0; i < 120; i++) {
    const x = R(6, S - 6), y = R(6, S - 6), r = R(0.6, 1.7);
    pts.push([x, y]);
    g.fillStyle = `rgba(255,238,190,${R(0.55, 1)})`;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  g.strokeStyle = "rgba(217,178,95,.42)";
  g.lineWidth = 1;
  for (let i = 0; i < 9; i++) {
    g.beginPath();
    const a = pts[(rnd() * pts.length) | 0];
    g.moveTo(a[0], a[1]);
    for (let k = 0; k < 3; k++) {
      const b = pts[(rnd() * pts.length) | 0];
      g.lineTo(b[0], b[1]);
    }
    g.stroke();
  }
  return c;
}

function paper() {
  const S = 256, c = cv(S), g = c.getContext("2d");
  g.fillStyle = "#f2e4c2";
  g.fillRect(0, 0, S, S);
  for (let i = 0; i < 1600; i++) {
    g.fillStyle = `rgba(160,130,90,${R(0.02, 0.07)})`;
    g.fillRect(R(0, S), R(0, S), R(1, 3), R(1, 2));
  }
  g.fillStyle = "rgba(70,50,30,.42)";
  for (let y = 28; y < S - 16; y += 14) {
    let x = 20;
    while (x < S - 24) {
      const w = R(8, 46);
      g.fillRect(x, y, w, 2);
      x += w + R(5, 12);
    }
  }
  return c;
}

function books() {
  const S = 256, c = cv(S), g = c.getContext("2d");
  g.fillStyle = "#2b1a10";
  g.fillRect(0, 0, S, S);
  const cols = ["#8c2f27", "#1f4e5f", "#7a5a1e", "#3d5a35", "#5b2f4f", "#a9711f", "#26384f"];
  let x = 2;
  while (x < S) {
    const w = R(7, 16), h = R(S * 0.55, S * 0.95);
    g.fillStyle = cols[(rnd() * cols.length) | 0];
    g.fillRect(x, S - h, w, h);
    g.fillStyle = "rgba(240,220,170,.5)";
    g.fillRect(x + 1, S - h + 6, w - 2, 1.5);
    g.fillRect(x + 1, S - 12, w - 2, 1.5);
    x += w + 1.5;
  }
  return c;
}

function cloth() {
  const S = 128, c = cv(S), g = c.getContext("2d");
  for (let i = 0; i < 8; i++) {
    g.fillStyle = i % 2 ? "#c2543f" : "#efdfba";
    g.fillRect(i * (S / 8), 0, S / 8, S);
  }
  g.fillStyle = "rgba(0,0,0,.08)";
  for (let i = 0; i < 8; i++) g.fillRect(i * (S / 8) + S / 16, 0, 1, S);
  return c;
}

const builders = { brick, tile, plaster, stone, sand, carpet, wood, water, stars, paper, books, cloth };
const cache = {};
const clones = {};

/** بافت پایه (کش‌شده) با تکرار دلخواه */
export function tex(name, rx = 1, ry = 1) {
  if (!cache[name]) cache[name] = done(builders[name]());
  if (rx === 1 && ry === 1) return cache[name];
  const key = name + rx + "x" + ry;
  if (!clones[key]) {
    const t = cache[name].clone();
    t.needsUpdate = true;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.colorSpace = THREE.SRGBColorSpace;
    clones[key] = t;
  }
  return clones[key];
}
