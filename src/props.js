/* ============================================================
   قطعات سه‌بعدی: معماری، ابزارها، انسان‌ها و جانوران
   همه با هندسه‌ی ساده ساخته می‌شوند (بدون فایل مدل خارجی)
   ============================================================ */
import * as THREE from "../vendor/three.module.js";
import { tex } from "./textures.js";

/* ---------- مواد ---------- */

function std(p) { return new THREE.MeshStandardMaterial(p); }

export const MAT = {
  plaster:   std({ color: 0xf3e7cd, map: tex("plaster", 3, 2), roughness: 0.96 }),
  plaster2:  std({ color: 0xe8d8b8, map: tex("plaster", 3, 2), roughness: 0.96 }),
  brick:     std({ color: 0xffffff, map: tex("brick", 3, 2), roughness: 0.92 }),
  brickSoft: std({ color: 0xe8c4a4, map: tex("brick", 4, 2), roughness: 0.92 }),
  tile:      std({ map: tex("tile", 2, 2), roughness: 0.38, metalness: 0.06 }),
  tileFine:  std({ map: tex("tile", 1, 1), roughness: 0.35, metalness: 0.06 }),
  stone:     std({ map: tex("stone", 4, 4), roughness: 0.95 }),
  stoneFloor:std({ color: 0xcfc2a8, map: tex("stone", 8, 8), roughness: 0.95 }),
  ground:    std({ map: tex("sand", 60, 60), roughness: 1 }),
  street:    std({ color: 0xd8cdb6, map: tex("stone", 16, 16), roughness: 0.98 }),
  carpet:    std({ map: tex("carpet"), roughness: 0.94 }),
  carpet2:   std({ map: tex("carpet"), roughness: 0.94, color: 0xc8d8c8 }),
  wood:      std({ map: tex("wood", 1, 1), roughness: 0.82 }),
  woodDark:  std({ color: 0x4b3320, roughness: 0.85 }),
  woodLight: std({ color: 0xa8794a, map: tex("wood", 1, 1), roughness: 0.8 }),
  water:     std({ map: tex("water", 4, 4), color: 0x9fe4e8, roughness: 0.16, metalness: 0.35, transparent: true, opacity: 0.93 }),
  stars:     std({ map: tex("stars"), roughness: 0.6, metalness: 0.15, emissive: 0x0b1c33, emissiveIntensity: 0.5 }),
  paper:     std({ map: tex("paper"), roughness: 0.88, color: 0xfff6dd }),
  books:     std({ map: tex("books", 1, 1), roughness: 0.8 }),
  cloth:     std({ map: tex("cloth", 2, 1), roughness: 0.92, side: THREE.DoubleSide }),
  canvasWeave: std({ color: 0xf0e3c6, roughness: 0.95, side: THREE.DoubleSide }),
  gold:      std({ color: 0xd9b25f, metalness: 0.92, roughness: 0.3 }),
  bronze:    std({ color: 0xa9772f, metalness: 0.86, roughness: 0.38 }),
  darkMetal: std({ color: 0x55504a, metalness: 0.75, roughness: 0.45 }),
  green:     std({ color: 0x3f6b3a, roughness: 0.92 }),
  greenDark: std({ color: 0x2c5230, roughness: 0.94 }),
  trunk:     std({ color: 0x6d5236, roughness: 0.95 }),
  clothRed:  std({ color: 0x8c2f27, roughness: 0.9, side: THREE.DoubleSide }),
  clothBlue: std({ color: 0x1f4e5f, roughness: 0.9, side: THREE.DoubleSide }),
  clothCream:std({ color: 0xe9dcc0, roughness: 0.92, side: THREE.DoubleSide }),
  glowWarm:  std({ color: 0xffd79a, emissive: 0xffa94d, emissiveIntensity: 1.6, roughness: 0.5 }),
  glowTurq:  std({ color: 0x8ff0e6, emissive: 0x2fb6ac, emissiveIntensity: 0.9, roughness: 0.5 }),
  flame:     new THREE.MeshBasicMaterial({ color: 0xffcf7a }),
  shadowLine:new THREE.MeshBasicMaterial({ color: 0x2a1c12, transparent: true, opacity: 0.55 })
};

const colorCache = new Map();
function matOf(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  if (!colorCache.has(key)) {
    colorCache.set(key, std({ color, roughness: 0.9, metalness: 0.02, ...opts }));
  }
  return colorCache.get(key);
}

/* ---------- کمکی‌ها ---------- */

export function box(w, h, d, mat) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

export function cyl(rt, rb, h, seg, mat, open = false) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg, 1, open), mat);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

export function sph(r, mat, ws = 14, hs = 10) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, ws, hs), mat);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

export function at(obj, x, y, z, ry = 0) {
  obj.position.set(x, y, z);
  if (ry) obj.rotation.y = ry;
  return obj;
}

/* ---------- معماری ---------- */

/**
 * سرپوش قوسی (طاق) با قوس جناغی
 * @param W عرض کل، springH ارتفاع پای قوس، ah بلندی قوس، topY بالای دیوار، aw پهنای دهانه
 */
export function archTop(W, springH, ah, topY, aw, depth, mat) {
  const s = new THREE.Shape();
  const apexY = springH + ah;
  s.moveTo(-W / 2, springH);
  s.lineTo(-aw / 2, springH);
  s.bezierCurveTo(-aw / 2, springH + ah * 0.8, -aw * 0.1, springH + ah * 0.4, 0, apexY);
  s.bezierCurveTo(aw * 0.1, springH + ah * 0.4, aw / 2, springH + ah * 0.8, aw / 2, springH);
  s.lineTo(W / 2, springH);
  s.lineTo(W / 2, topY);
  s.lineTo(-W / 2, topY);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 10 });
  g.translate(0, 0, -depth / 2);
  const m = new THREE.Mesh(g, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

/** یک دهانه‌ی قوسی کامل: دو پایه + طاق */
export function archway(W, springH, ah, band, depth, archMat, baseMat) {
  const g = new THREE.Group();
  const pw = Math.max(0.3, (W - (W * 0.5)) / 2);
  const aw = W * 0.5;
  const side = (W - aw) / 2;
  const topY = springH + ah + band;

  if (baseMat) {
    const l = box(side, springH, depth, baseMat);
    l.position.set(-(aw / 2 + side / 2), springH / 2, 0);
    const r = l.clone();
    r.position.x = aw / 2 + side / 2;
    g.add(l, r);
  }
  const top = archTop(W, springH, ah, topY, aw, depth, archMat);
  g.add(top);
  g.userData.springH = springH;
  g.userData.topY = topY;
  g.userData.opening = aw;
  void pw;
  return g;
}

/** گنبد دوپوسته‌ی ساده با ساقه و نوک */
export function dome(r, mat, drumH = 1.1) {
  const g = new THREE.Group();
  if (drumH > 0) {
    const drum = cyl(r * 0.98, r * 1.02, drumH, 24, MAT.plaster2);
    drum.position.y = drumH / 2;
    g.add(drum);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 1.0, 0.09, 8, 26), mat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = drumH;
    g.add(ring);
  }
  const shell = new THREE.Mesh(
    new THREE.SphereGeometry(r, 26, 14, 0, Math.PI * 2, 0, Math.PI / 2), mat
  );
  shell.scale.y = 1.22;
  shell.position.y = drumH;
  shell.castShadow = true;
  shell.receiveShadow = true;
  g.add(shell);

  const finial = cyl(0.02, 0.09, 0.6, 6, MAT.gold);
  finial.position.y = drumH + r * 1.22 + 0.3;
  g.add(finial);
  const ball = sph(0.11, MAT.gold, 8, 6);
  ball.position.y = drumH + r * 1.22 + 0.68;
  g.add(ball);
  return g;
}

/** مناره */
export function minaret(h = 16) {
  const g = new THREE.Group();
  const base = box(2.2, 1.2, 2.2, MAT.brick);
  base.position.y = 0.6;
  g.add(base);
  const shaft = cyl(0.62, 1.0, h, 16, MAT.brickSoft);
  shaft.position.y = 1.2 + h / 2;
  g.add(shaft);
  for (let i = 1; i <= 2; i++) {
    const y = 1.2 + (h * i) / 3;
    const b = new THREE.Mesh(new THREE.TorusGeometry(0.86 - i * 0.08, 0.12, 6, 18), MAT.tile);
    b.rotation.x = Math.PI / 2;
    b.position.y = y;
    g.add(b);
  }
  const cap = dome(0.78, MAT.tile, 0);
  cap.position.y = h + 1.2;
  g.add(cap);
  return g;
}

/** طاق‌بند تک‌دهانه برای بازار (سقف‌های چشمه‌ای) */
export function vaultArch(W, h, depth, mat) {
  return archTop(W, h * 0.55, h * 0.45, h, W * 0.62, depth, mat);
}

/* ---------- آدم‌ها ---------- */

export function person(o = {}) {
  const {
    robe = 0x3f6b8a, coat = 0x2e2a33, turban = 0xf2e8d0, skin = 0xc99a6f,
    seated = false, beard = true, scale = 1, phase = Math.random() * 6.28
  } = o;
  const g = new THREE.Group();
  const robeM = matOf(robe), coatM = matOf(coat), turM = matOf(turban), skinM = matOf(skin);

  const body = cyl(0.2, seated ? 0.42 : 0.36, seated ? 0.7 : 1.02, 10, robeM);
  body.position.y = seated ? 0.36 : 0.51;
  g.add(body);

  const torso = cyl(0.2, 0.21, 0.34, 10, coatM);
  torso.position.y = seated ? 0.78 : 1.14;
  g.add(torso);

  const head = sph(0.135, skinM, 12, 10);
  head.position.y = seated ? 1.02 : 1.44;
  g.add(head);

  const turbanRing = new THREE.Mesh(new THREE.TorusGeometry(0.132, 0.052, 7, 16), turM);
  turbanRing.rotation.x = Math.PI / 2;
  turbanRing.position.y = seated ? 1.09 : 1.51;
  g.add(turbanRing);
  const turbanTop = sph(0.105, turM, 10, 8);
  turbanTop.scale.y = 0.7;
  turbanTop.position.y = seated ? 1.14 : 1.56;
  g.add(turbanTop);

  if (beard) {
    const b = box(0.13, 0.13, 0.07, matOf(0x2b2420));
    b.position.set(0, seated ? 0.95 : 1.36, 0.11);
    g.add(b);
  }

  if (!seated) {
    const armL = cyl(0.05, 0.06, 0.52, 6, robeM);
    armL.position.set(-0.22, 1.0, 0.02);
    armL.rotation.z = 0.18;
    const armR = armL.clone();
    armR.position.x = 0.22;
    armR.rotation.z = -0.18;
    g.add(armL, armR);
  } else {
    const lap = box(0.42, 0.1, 0.34, robeM);
    lap.position.set(0, 0.44, 0.16);
    g.add(lap);
  }

  g.traverse((c) => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } });
  g.userData.tick = (t) => {
    g.rotation.z = Math.sin(t * 0.9 + phase) * 0.012;
    head.rotation.z = Math.sin(t * 0.6 + phase) * 0.06;
  };
  g.scale.setScalar(scale);
  return g;
}

/* ---------- جانوران و وسایل نقلیه ---------- */

export function camel(o = {}) {
  const { phase = Math.random() * 6.28, saddle = MAT.clothRed } = o;
  const g = new THREE.Group();
  const hide = matOf(0xb08a5c);

  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.95, 6, 10), hide);
  body.rotation.z = Math.PI / 2;
  body.position.y = 1.12;
  g.add(body);

  const hump = sph(0.32, hide, 10, 8);
  hump.scale.set(1, 0.85, 0.9);
  hump.position.set(0, 1.42, 0);
  g.add(hump);

  const neck = cyl(0.13, 0.17, 0.95, 8, hide);
  neck.position.set(0.62, 1.5, 0);
  neck.rotation.z = -0.55;
  g.add(neck);

  const head = box(0.5, 0.24, 0.22, hide);
  head.position.set(0.98, 1.86, 0);
  g.add(head);

  const earL = box(0.06, 0.12, 0.05, hide);
  earL.position.set(1.06, 2.0, 0.08);
  const earR = earL.clone();
  earR.position.z = -0.08;
  g.add(earL, earR);

  const legs = [];
  for (const [x, z] of [[0.46, 0.24], [0.46, -0.24], [-0.46, 0.24], [-0.46, -0.24]]) {
    const leg = cyl(0.07, 0.06, 1.0, 6, hide);
    leg.position.set(x, 0.54, z);
    g.add(leg);
    legs.push(leg);
  }

  const blanket = box(0.8, 0.06, 0.72, saddle);
  blanket.position.y = 1.36;
  g.add(blanket);
  const bag = box(0.28, 0.42, 0.26, MAT.clothCream);
  bag.position.set(-0.1, 1.2, 0.42);
  const bag2 = bag.clone();
  bag2.position.z = -0.42;
  g.add(bag, bag2);

  g.traverse((c) => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } });
  g.userData.tick = (t) => {
    legs.forEach((l, i) => { l.rotation.z = Math.sin(t * 2.6 + phase + i * 1.6) * 0.16; });
    g.rotation.z = Math.sin(t * 1.3 + phase) * 0.012;
  };
  return g;
}

export function ship(len = 8, mat = MAT.wood) {
  const g = new THREE.Group();
  const hull = new THREE.Mesh(
    new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat
  );
  hull.scale.set(len / 2, 1.35, len / 5.6);
  hull.position.y = 1.0;
  hull.castShadow = true;
  hull.receiveShadow = true;
  g.add(hull);

  const deck = new THREE.Mesh(new THREE.CircleGeometry(len / 2, 18), MAT.woodLight);
  deck.rotation.x = -Math.PI / 2;
  deck.scale.set(1, 0.36, 1);
  deck.position.y = 1.0;
  g.add(deck);

  const railGeo = new THREE.TorusGeometry(len / 2, 0.05, 4, 26);
  const rail = new THREE.Mesh(railGeo, MAT.woodDark);
  rail.rotation.x = Math.PI / 2;
  rail.scale.set(1, 0.36, 1);
  rail.position.y = 1.12;
  g.add(rail);

  const mast = cyl(0.08, 0.12, 5.2, 8, MAT.woodDark);
  mast.position.set(0.2, 3.4, 0);
  g.add(mast);

  const yard = box(3.6, 0.08, 0.08, MAT.woodDark);
  yard.position.set(0.2, 5.4, 0);
  g.add(yard);

  const sailGeo = new THREE.PlaneGeometry(3.5, 3.4, 10, 8);
  const pos = sailGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    pos.setZ(i, Math.cos((x / 3.5) * Math.PI * 0.5) * 0.5);
  }
  sailGeo.computeVertexNormals();
  const sail = new THREE.Mesh(sailGeo, MAT.canvasWeave);
  sail.position.set(0.2, 3.7, 0.05);
  sail.castShadow = true;
  g.add(sail);

  const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.6, 6, 2), MAT.clothRed);
  flag.position.set(0.2, 6.1, 0);
  g.add(flag);

  for (let i = 0; i < 3; i++) {
    const crate = box(0.6, 0.5, 0.5, MAT.woodLight);
    crate.position.set(-1.4 + i * 1.1, 1.3, -0.7 + (i % 2) * 0.5);
    g.add(crate);
  }
  const jar = cyl(0.22, 0.3, 0.5, 8, MAT.clothBlue);
  jar.position.set(1.6, 1.3, 0.6);
  g.add(jar);

  g.userData.tick = (t) => {
    g.rotation.z = Math.sin(t * 0.7) * 0.022;
    g.position.y = Math.sin(t * 0.9) * 0.05;
    sail.rotation.y = Math.sin(t * 0.8) * 0.06;
    flag.rotation.y = Math.sin(t * 2.2) * 0.16;
  };
  return g;
}

export function palm(h = 5) {
  const g = new THREE.Group();
  let x = 0, y = 0;
  for (let i = 0; i < 5; i++) {
    const seg = cyl(0.16 - i * 0.012, 0.19 - i * 0.012, h / 5, 8, MAT.trunk);
    seg.position.set(x, y + h / 10, 0);
    seg.rotation.z = i * 0.03;
    x += Math.sin(i * 0.05) * 0.12;
    y += h / 5;
    g.add(seg);
  }
  const crown = new THREE.Group();
  crown.position.set(x, y + 0.1, 0);
  for (let i = 0; i < 9; i++) {
    const frond = new THREE.Mesh(new THREE.ConeGeometry(0.24, 2.5, 4), MAT.green);
    frond.scale.set(1, 1, 0.22);
    frond.rotation.z = Math.PI / 2 - 0.55;
    frond.rotation.y = (i / 9) * Math.PI * 2;
    frond.position.set(Math.cos((i / 9) * Math.PI * 2) * 1.05, 0.25, Math.sin((i / 9) * Math.PI * 2) * 1.05);
    frond.castShadow = true;
    crown.add(frond);
  }
  g.add(crown);
  g.userData.tick = (t) => { crown.rotation.y = Math.sin(t * 0.35) * 0.06; };
  return g;
}

export function cypress(h = 6) {
  const g = new THREE.Group();
  const trunk = cyl(0.12, 0.18, 1.2, 6, MAT.trunk);
  trunk.position.y = 0.6;
  g.add(trunk);
  for (let i = 0; i < 3; i++) {
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.9 - i * 0.24, h * 0.55, 9), MAT.greenDark);
    c.position.y = 0.9 + i * h * 0.24;
    c.castShadow = true;
    g.add(c);
  }
  return g;
}

/* ---------- اشیای بازار و خانه ---------- */

export function jar(h = 0.7) {
  const pts = [];
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    pts.push(new THREE.Vector2(0.05 + Math.sin(t * Math.PI) * 0.22, t * h));
  }
  const g = new THREE.Group();
  const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 12), MAT.clothBlue);
  m.castShadow = true;
  g.add(m);
  return g;
}

export function crate(s = 0.7) {
  const g = new THREE.Group();
  const b = box(s, s * 0.8, s, MAT.woodLight);
  b.position.y = s * 0.4;
  g.add(b);
  const band = box(s * 1.02, s * 0.09, s * 1.02, MAT.woodDark);
  band.position.y = s * 0.55;
  g.add(band);
  return g;
}

export function rug(w, d, mat = MAT.carpet, y = 0.02) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
  m.rotation.x = -Math.PI / 2;
  m.position.y = y;
  m.receiveShadow = true;
  return m;
}

export function bookshelf(w = 2.2, h = 2.1, d = 0.5, rows = 3) {
  const g = new THREE.Group();
  const frame = box(w, h, d, MAT.woodDark);
  frame.position.y = h / 2;
  g.add(frame);
  const inner = box(w - 0.22, h - 0.2, d - 0.12, MAT.wood);
  inner.position.y = h / 2;
  g.add(inner);
  const rowH = (h - 0.2) / rows;
  for (let r = 0; r < rows; r++) {
    const books = box(w - 0.34, rowH - 0.14, 0.14, MAT.books);
    books.position.set(0, 0.14 + rowH * (r + 0.5), d / 2 - 0.1);
    g.add(books);
    const shelf = box(w - 0.26, 0.06, d - 0.1, MAT.woodDark);
    shelf.position.set(0, 0.12 + rowH * (r + 1) - 0.06, 0);
    g.add(shelf);
  }
  return g;
}

export function desk(w = 1.7, d = 0.85, h = 0.78) {
  const g = new THREE.Group();
  const top = box(w, 0.09, d, MAT.woodLight);
  top.position.y = h;
  g.add(top);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const leg = box(0.09, h, 0.09, MAT.wood);
      leg.position.set(sx * (w / 2 - 0.1), h / 2, sz * (d / 2 - 0.1));
      g.add(leg);
    }
  }
  const apron = box(w - 0.2, 0.12, d - 0.16, MAT.wood);
  apron.position.y = h - 0.1;
  g.add(apron);
  return g;
}

export function bed() {
  const g = new THREE.Group();
  const frame = box(1.0, 0.34, 2.0, MAT.wood);
  frame.position.y = 0.3;
  g.add(frame);
  const mattress = box(0.92, 0.16, 1.9, MAT.clothCream);
  mattress.position.y = 0.55;
  g.add(mattress);
  const pillow = box(0.6, 0.14, 0.34, MAT.clothCream);
  pillow.position.set(0, 0.66, -0.72);
  g.add(pillow);
  const blanket = box(0.94, 0.08, 1.0, MAT.clothRed);
  blanket.position.set(0, 0.64, 0.4);
  g.add(blanket);
  return g;
}

export function stall(w = 3, d = 2.2, awning = MAT.cloth) {
  const g = new THREE.Group();
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const post = box(0.1, 2.5, 0.1, MAT.woodDark);
      post.position.set(sx * (w / 2 - 0.12), 1.25, sz * (d / 2 - 0.12));
      g.add(post);
    }
  }
  const top = box(w + 0.4, 0.07, d + 0.4, awning);
  top.position.y = 2.5;
  g.add(top);
  const valance = box(w + 0.4, 0.34, 0.05, awning);
  valance.position.set(0, 2.3, (d + 0.4) / 2);
  g.add(valance);
  const table = box(w - 0.5, 0.08, d - 0.7, MAT.woodLight);
  table.position.y = 0.8;
  g.add(table);
  return g;
}

export function lamp(height = 3.6) {
  const g = new THREE.Group();
  const y = Math.max(2.0, height);
  const glass = sph(0.17, MAT.glowWarm, 10, 8);
  glass.scale.y = 1.25;
  glass.position.y = y;
  g.add(glass);
  const base = cyl(0.1, 0.13, 0.08, 8, MAT.gold);
  base.position.y = y - 0.22;
  g.add(base);
  const chain = cyl(0.012, 0.012, 1.5, 4, MAT.darkMetal);
  chain.position.y = y + 0.9;
  g.add(chain);
  return g;
}

export function brazier() {
  const g = new THREE.Group();
  const pot = cyl(0.32, 0.24, 0.34, 10, MAT.bronze);
  pot.position.y = 0.6;
  g.add(pot);
  const foot = cyl(0.1, 0.26, 0.45, 8, MAT.darkMetal);
  foot.position.y = 0.23;
  g.add(foot);
  const fire = sph(0.2, MAT.flame, 8, 6);
  fire.scale.y = 0.6;
  fire.position.y = 0.78;
  g.add(fire);
  g.userData.tick = (t) => { fire.scale.set(1 + Math.sin(t * 9) * 0.08, 0.6 + Math.sin(t * 7) * 0.09, 1); };
  return g;
}

/* ---------- ابزارهای علمی ---------- */

export function astrolabe() {
  const g = new THREE.Group();
  const base = cyl(0.42, 0.5, 0.16, 16, MAT.woodDark);
  base.position.y = 0.08;
  g.add(base);
  const post = cyl(0.07, 0.09, 1.5, 8, MAT.woodDark);
  post.position.y = 0.8;
  g.add(post);

  const plate = cyl(0.62, 0.62, 0.05, 40, MAT.bronze);
  plate.rotation.x = Math.PI / 2;
  plate.position.set(0, 1.85, 0);
  g.add(plate);

  const rete = new THREE.Group();
  rete.position.set(0, 1.85, 0.05);
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.022, 6, 40), MAT.gold);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.018, 6, 30), MAT.gold);
  const ring3 = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.016, 6, 20), MAT.gold);
  rete.add(ring1, ring2, ring3);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const arm = box(0.5, 0.028, 0.014, MAT.gold);
    arm.position.set(Math.cos(a) * 0.28, Math.sin(a) * 0.28, 0);
    arm.rotation.z = a;
    rete.add(arm);
  }
  const rule = box(1.24, 0.035, 0.02, MAT.gold);
  rete.add(rule);
  g.add(rete);

  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.02, 6, 12), MAT.gold);
  hook.position.set(0, 2.5, 0);
  g.add(hook);

  let astAng = 0;
  g.userData.tick = (t, dt) => {
    astAng += (dt || 0.016) * 0.3;
    rete.rotation.z = astAng;
  };
  g.userData.spin = (dt) => { astAng += dt * 2.8; };
  return g;
}

export function celestialGlobe() {
  const g = new THREE.Group();
  const base = cyl(0.55, 0.68, 0.16, 18, MAT.woodDark);
  base.position.y = 0.08;
  g.add(base);
  const post = cyl(0.09, 0.12, 0.5, 10, MAT.woodDark);
  post.position.y = 0.4;
  g.add(post);

  const globe = sph(0.66, MAT.stars, 24, 16);
  globe.position.y = 1.35;
  globe.rotation.z = 0.35;
  g.add(globe);

  const meridian = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.028, 8, 40), MAT.bronze);
  meridian.position.y = 1.35;
  meridian.rotation.y = Math.PI / 2;
  meridian.rotation.x = 0.1;
  g.add(meridian);

  const horizon = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.032, 8, 44), MAT.bronze);
  horizon.rotation.x = Math.PI / 2;
  horizon.position.y = 1.35;
  g.add(horizon);

  let globeAng = 0;
  g.userData.tick = (t, dt) => {
    globeAng += (dt || 0.016) * 0.3;
    globe.rotation.y = globeAng;
  };
  g.userData.spin = (dt) => { globeAng += dt * 2.2; };
  return g;
}

export function sundial() {
  const g = new THREE.Group();
  const base = cyl(1.0, 1.12, 0.18, 28, MAT.stone);
  base.position.y = 0.09;
  g.add(base);
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.95, 30), matOf(0xe6d9bc));
  face.rotation.x = -Math.PI / 2;
  face.position.y = 0.19;
  face.receiveShadow = true;
  g.add(face);

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const tick = box(0.03, 0.008, i % 3 === 0 ? 0.2 : 0.11, MAT.darkMetal);
    tick.position.set(Math.sin(a) * 0.72, 0.2, Math.cos(a) * 0.72);
    tick.rotation.y = a;
    g.add(tick);
  }

  const gnomonShape = new THREE.Shape();
  gnomonShape.moveTo(-0.06, 0);
  gnomonShape.lineTo(0.06, 0);
  gnomonShape.lineTo(0.06, 0.62);
  gnomonShape.closePath();
  const gn = new THREE.Mesh(
    new THREE.ExtrudeGeometry(gnomonShape, { depth: 0.05, bevelEnabled: false }),
    MAT.darkMetal
  );
  gn.position.set(0, 0.19, 0);
  g.add(gn);

  const shadow = box(0.06, 0.004, 0.7, MAT.shadowLine);
  shadow.position.set(0, 0.2, 0.35);
  g.add(shadow);

  let sunAng = 0.4, sunSpeed = 0.1;
  g.userData.tick = (t, dt) => {
    sunAng += (dt || 0.016) * sunSpeed;
    shadow.rotation.y = sunAng;
    shadow.position.set(Math.sin(sunAng) * 0.35, 0.2, Math.cos(sunAng) * 0.35);
  };
  g.userData.spin = (dt) => {
    sunAng += dt * 2.4;
    shadow.rotation.y = sunAng;
    shadow.position.set(Math.sin(sunAng) * 0.35, 0.2, Math.cos(sunAng) * 0.35);
  };
  return g;
}

export function quadrant(h = 4) {
  const g = new THREE.Group();
  const disc = new THREE.Mesh(
    new THREE.RingGeometry(h * 0.42, h * 0.6, 24, 1, 0, Math.PI / 2), MAT.plaster2
  );
  disc.position.y = h * 0.42;
  g.add(disc);

  for (let i = 0; i <= 18; i++) {
    const a = (i / 18) * (Math.PI / 2);
    const t = box(0.03, 0.02, 0.16, MAT.darkMetal);
    t.position.set(Math.cos(a) * h * 0.5, h * 0.42 + Math.sin(a) * h * 0.5, 0.03);
    t.rotation.z = a - Math.PI / 2;
    g.add(t);
  }
  const pin = cyl(0.03, 0.03, 0.5, 6, MAT.gold);
  pin.position.set(0, h * 0.42, 0.24);
  pin.rotation.x = Math.PI / 2;
  g.add(pin);
  return g;
}

export function scales() {
  const g = new THREE.Group();
  const base = box(0.8, 0.12, 0.8, MAT.woodDark);
  base.position.y = 0.06;
  g.add(base);
  const post = cyl(0.045, 0.06, 1.3, 8, MAT.bronze);
  post.position.y = 0.7;
  g.add(post);
  const beam = box(1.3, 0.05, 0.05, MAT.bronze);
  beam.position.y = 1.35;
  g.add(beam);
  for (const s of [-1, 1]) {
    const wire = cyl(0.006, 0.006, 0.42, 4, MAT.darkMetal);
    wire.position.set(s * 0.6, 1.14, 0);
    g.add(wire);
    const pan = cyl(0.22, 0.18, 0.07, 14, MAT.bronze);
    pan.position.set(s * 0.6, 0.92, 0);
    g.add(pan);
    const goods = sph(0.12, MAT.green, 8, 6);
    goods.scale.y = 0.7;
    if (s > 0) goods.position.set(s * 0.6, 1.0, 0);
    else goods.visible = false;
    g.add(goods);
  }
  g.userData.tick = (t) => { beam.rotation.z = Math.sin(t * 1.7) * 0.13; };
  return g;
}

export function openBook(w = 0.7, mat = MAT.paper) {
  const g = new THREE.Group();
  for (const s of [-1, 1]) {
    const page = box(w / 2, 0.012, w * 0.72, mat);
    page.position.set(s * w / 4, 0, 0);
    page.rotation.z = s * 0.12;
    g.add(page);
  }
  const spine = box(0.05, 0.05, w * 0.72, MAT.woodDark);
  spine.position.y = -0.02;
  g.add(spine);
  return g;
}

export function stackOfBooks(n = 4) {
  const g = new THREE.Group();
  const cols = [0x8c2f27, 0x1f4e5f, 0x7a5a1e, 0x3d5a35, 0x5b2f4f];
  for (let i = 0; i < n; i++) {
    const b = box(0.46 - i * 0.02, 0.07, 0.34 - i * 0.01, matOf(cols[i % cols.length]));
    b.position.set((i % 2) * 0.02, 0.035 + i * 0.072, 0);
    b.rotation.y = (i % 2) * 0.14;
    g.add(b);
  }
  return g;
}

export function medicalKit() {
  const g = new THREE.Group();
  const boxBody = box(0.5, 0.22, 0.34, MAT.woodDark);
  boxBody.position.y = 0.11;
  g.add(boxBody);
  for (let i = 0; i < 3; i++) {
    const bottle = cyl(0.05, 0.055, 0.18, 8, matOf([0x7fb0a8, 0xc7a15a, 0x9a6b8c][i]));
    bottle.position.set(-0.15 + i * 0.15, 0.3, 0);
    g.add(bottle);
  }
  const knife = box(0.24, 0.02, 0.05, MAT.darkMetal);
  knife.position.set(0.05, 0.24, 0.1);
  knife.rotation.y = 0.4;
  g.add(knife);
  return g;
}

/** نشانگر شناور روی اشیای تعاملی */
export function marker() {
  const g = new THREE.Group();
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), MAT.glowWarm);
  const halo = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.26, 0),
    new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.16, depthWrite: false })
  );
  g.add(core, halo);
  g.userData.tick = (t) => {
    core.rotation.y = t * 1.3;
    core.position.y = Math.sin(t * 2) * 0.08;
    halo.position.y = core.position.y;
    halo.rotation.y = -t * 0.6;
    const s = 1 + Math.sin(t * 2) * 0.08;
    halo.scale.setScalar(s);
  };
  return g;
}

export { matOf };
