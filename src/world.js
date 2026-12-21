/* ============================================================
   ساخت جهان سه‌بعدی شهر تاریخی
   x: شرق، z: جنوب، y: بالا
   ============================================================ */
import * as THREE from "../vendor/three.module.js";
import { MAT, box, cyl, sph, at } from "./props.js";
import * as P from "./props.js";

const T = 0.7;          // ضخامت دیوار
const WALL_H = 5.4;     // ارتفاع دیوار
const DOOR_H = 3.1;     // ارتفاع دهانه در

export function buildWorld(scene, opts = {}) {
  const low = !!opts.low; // حالت کم‌مصرف برای موبایل

  const W = {
    colliders: [],
    pickables: [],
    interactiveMap: {},
    roofs: [],
    labels: [],
    centers: {},
    platforms: [],
    animated: [],
    spawn: new THREE.Vector3(0, 0, 28),
    guide: null
  };

  const col = (x1, x2, z1, z2) => W.colliders.push({
    x1: Math.min(x1, x2), x2: Math.max(x1, x2),
    z1: Math.min(z1, z2), z2: Math.max(z1, z2)
  });

  const put = (parent, obj, x, y, z, ry = 0) => {
    obj.position.set(x, y, z);
    if (ry) obj.rotation.y = ry;
    parent.add(obj);
    return obj;
  };

  const tick = (obj) => {
    obj && obj.traverse && obj.traverse((c) => {
      if (c.userData && typeof c.userData.tick === "function") W.animated.push(c);
    });
    return obj;
  };

  /* ---------- ثبت شیء تعاملی ---------- */
  function interactive(id, obj, markerY = 2.2, extra = {}) {
    let mk = null;
    if (markerY !== null) {
      mk = P.marker();
      mk.position.y = markerY;
      obj.add(mk);
      tick(mk);
    }
    obj.traverse((c) => { c.userData.infoId = id; });
    W.pickables.push(obj);
    W.interactiveMap[id] = Object.assign({ id, root: obj, obj, marker: mk }, extra);
    return obj;
  }

  /* ---------- دیوارها ---------- */
  function wallX(parent, x1, x2, z, h = WALL_H, mat = MAT.plaster, gap = null, t = T) {
    const segs = gap ? [[x1, gap[0]], [gap[1], x2]] : [[x1, x2]];
    for (const [a, b] of segs) {
      if (b - a < 0.12) continue;
      const m = box(b - a, h, t, mat);
      m.position.set((a + b) / 2, h / 2, z);
      parent.add(m);
      col(a, b, z - t / 2, z + t / 2);
    }
  }

  function wallZ(parent, z1, z2, x, h = WALL_H, mat = MAT.plaster, gap = null, t = T) {
    const segs = gap ? [[z1, gap[0]], [gap[1], z2]] : [[z1, z2]];
    for (const [a, b] of segs) {
      if (b - a < 0.12) continue;
      const m = box(t, h, b - a, mat);
      m.position.set(x, h / 2, (a + b) / 2);
      parent.add(m);
      col(x - t / 2, x + t / 2, a, b);
    }
  }

  function doorway(parent, along, x, z, gap, h) {
    const Wd = gap + 3.4;
    const panel = P.archTop(Wd, DOOR_H, 1.15, h + 0.5, gap, T * 1.3, MAT.tileFine);
    if (along === "z") {
      panel.rotation.y = Math.PI / 2;
      panel.position.set(x, 0, z);
    } else {
      panel.position.set(x, 0, z);
    }
    parent.add(panel);

    // ستون‌های تزئینی دو طرف دهانه
    for (const s of [-1, 1]) {
      const p = box(0.55, DOOR_H, T * 1.25, MAT.tile);
      if (along === "z") {
        p.rotation.y = Math.PI / 2;
        p.position.set(x, DOOR_H / 2, z + s * (gap / 2 + 0.27));
      } else {
        p.position.set(x + s * (gap / 2 + 0.27), DOOR_H / 2, z);
      }
      parent.add(p);
    }
  }

  /* ---------- ساختمان مستطیلی با حیاط ---------- */
  function yard(cfg) {
    const {
      x, z, w, d, h = WALL_H, mat = MAT.plaster, door = null, gap = 5.0,
      floorMat = MAT.stoneFloor, name, kind = "building", roof = null, arcade = null
    } = cfg;
    const g = new THREE.Group();
    const x1 = x - w / 2, x2 = x + w / 2, z1 = z - d / 2, z2 = z + d / 2;

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(w - T * 0.4, d - T * 0.4), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(x, 0.035, z);
    floor.receiveShadow = true;
    g.add(floor);

    const dSide = door ? door.side : null;
    const gapC = door ? (door.at ?? 0) : 0;

    // شمال و جنوب (دیوار در راستای x)
    for (const [side, zz] of [["N", z1], ["S", z2]]) {
      let gp = null;
      if (dSide === side) gp = [x + gapC - gap / 2, x + gapC + gap / 2];
      wallX(g, x1, x2, zz, h, mat, gp);
      if (gp) doorway(g, "x", x + gapC, zz, gap, h);
    }
    // غرب و شرق (دیوار در راستای z)
    for (const [side, xx] of [["W", x1], ["E", x2]]) {
      let gp = null;
      if (dSide === side) gp = [z + gapC - gap / 2, z + gapC + gap / 2];
      wallZ(g, z1, z2, xx, h, mat, gp);
      if (gp) doorway(g, "z", xx, z + gapC, gap, h);
    }

    // طاق‌های تزئینی داخل حیاط
    if (arcade === "ns") {
      for (let i = 1; i <= 3; i++) {
        const zz = z1 + (d / 4) * i;
        for (const s of [-1, 1]) {
          const a = P.archTop(w * 0.34, 2.6, 1.1, h - 0.2, w * 0.26, 0.35, MAT.plaster2);
          a.position.set(x + s * (w * 0.22), 0, zz);
          g.add(a);
        }
      }
    }

    if (roof) {
      const slab = box(roof.w, 0.35, roof.d, MAT.plaster2);
      slab.position.set(roof.x, h + 0.17, roof.z);
      g.add(slab);
      W.roofs.push({ mesh: slab, x1: roof.x - roof.w / 2, x2: roof.x + roof.w / 2, z1: roof.z - roof.d / 2, z2: roof.z + roof.d / 2 });
      const par = box(roof.w + 0.3, 0.5, 0.18, MAT.tile);
      par.position.set(roof.x, h + 0.5, roof.z - roof.d / 2);
      g.add(par);
      const par2 = par.clone();
      par2.position.z = roof.z + roof.d / 2;
      g.add(par2);
    }

    scene.add(g);

    let entry = { x, z: z2 + 6 };
    if (dSide === "E") entry = { x: x2 + 6, z: z + gapC };
    else if (dSide === "W") entry = { x: x1 - 6, z: z + gapC };
    else if (dSide === "N") entry = { x: x + gapC, z: z1 - 6 };
    else if (dSide === "S") entry = { x: x + gapC, z: z2 + 6 };

    W.labels.push({
      text: name, kind, x, z, y: h + 3.2, w, d, entry,
      focus: new THREE.Vector3(x, 0, z), radius: Math.max(w, d) * 0.6
    });
    return { group: g, x1, x2, z1, z2, x, z, w, d, h };
  }

  const label = (text, x, z, y, kind = "zone") => W.labels.push({ text, kind, x, z, y });

  /* ============================================================
     زمین، خیابان، آب، دیوار شهر
     ============================================================ */

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(360, 360), MAT.ground);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // خیابان اصلی شمال-جنوب
  const avenue = new THREE.Mesh(new THREE.PlaneGeometry(15, 150), MAT.street);
  avenue.rotation.x = -Math.PI / 2;
  avenue.position.set(0, 0.02, 0);
  avenue.receiveShadow = true;
  scene.add(avenue);

  // خیابان شرقی-غربی (به سوی بندر)
  const cross = new THREE.Mesh(new THREE.PlaneGeometry(80, 12), MAT.street);
  cross.rotation.x = -Math.PI / 2;
  cross.position.set(34, 0.021, 2);
  cross.receiveShadow = true;
  scene.add(cross);

  // میدان مرکزی
  const plaza = new THREE.Mesh(new THREE.CircleGeometry(17, 40), MAT.street);
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.y = 0.024;
  plaza.receiveShadow = true;
  scene.add(plaza);

  const plazaRing = new THREE.Mesh(new THREE.RingGeometry(17, 18.4, 48), MAT.stone);
  plazaRing.rotation.x = -Math.PI / 2;
  plazaRing.position.y = 0.026;
  plazaRing.receiveShadow = true;
  scene.add(plazaRing);

  // دریا در شرق
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(150, 320), MAT.water);
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(145, 0.07, 0);
  sea.receiveShadow = true;
  scene.add(sea);
  W.animated.push({ userData: { tick: (t) => { MAT.water.map.offset.x = t * 0.012; MAT.water.map.offset.y = t * 0.006; } } });

  // ساحل شنی
  const beach = new THREE.Mesh(new THREE.PlaneGeometry(10, 60), MAT.ground);
  beach.rotation.x = -Math.PI / 2;
  beach.position.set(71, 0.05, 2);
  beach.receiveShadow = true;
  scene.add(beach);

  // دیوار شهر
  const cityWall = new THREE.Group();
  const CW = 68, CH = 5.2, CG = 9;
  wallX(cityWall, -CW, -CG / 2, -CW, CH, MAT.brick, null, 1.4);
  wallX(cityWall, CG / 2, CW, -CW, CH, MAT.brick, null, 1.4);
  wallX(cityWall, -CW, -CG / 2, CW, CH, MAT.brick, null, 1.4);
  wallX(cityWall, CG / 2, CW, CW, CH, MAT.brick, null, 1.4);
  wallZ(cityWall, -CW, -CG / 2, -CW, CH, MAT.brick, null, 1.4);
  wallZ(cityWall, CG / 2, CW, -CW, CH, MAT.brick, null, 1.4);
  // سمت شرق: بندرگاه، دیوار فقط در دو انتها
  wallZ(cityWall, -CW, -30, CW, CH, MAT.brick, null, 1.4);
  wallZ(cityWall, 30, CW, CW, CH, MAT.brick, null, 1.4);
  // برج‌های گوشه
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const tower = cyl(3.4, 3.9, 8.6, 14, MAT.brick);
      tower.position.set(sx * CW, 4.3, sz * CW);
      cityWall.add(tower);
      col(sx * CW - 3.6, sx * CW + 3.6, sz * CW - 3.6, sz * CW + 3.6);
    }
  }
  // سردر دروازه‌ها
  for (const [x, z, along] of [[0, -CW, "x"], [0, CW, "x"], [-CW, 0, "z"], [CW, 0, "z"]]) {
    doorway(cityWall, along, x, z, CG, CH + 1.6);
  }
  scene.add(cityWall);
  label("دروازه شمالی", 0, -CW, 10, "zone");
  label("دروازه جنوبی", 0, CW, 10, "zone");
  label("دروازه غربی", -CW, 0, 10, "zone");

  /* ============================================================
     میدان مرکزی: فواره، غرفه‌ها، حکیم دانا
     ============================================================ */

  const fountain = new THREE.Group();
  const basin = cyl(3.3, 3.5, 0.7, 24, MAT.stone);
  basin.position.y = 0.35;
  fountain.add(basin);
  const fw = new THREE.Mesh(new THREE.CircleGeometry(3.1, 24), MAT.water);
  fw.rotation.x = -Math.PI / 2;
  fw.position.y = 0.62;
  fountain.add(fw);
  const pillar = cyl(0.3, 0.42, 1.9, 10, MAT.tile);
  pillar.position.y = 1.6;
  fountain.add(pillar);
  const bowl = cyl(0.95, 0.7, 0.3, 14, MAT.tile);
  bowl.position.y = 2.6;
  fountain.add(bowl);
  const jet = cyl(0.05, 0.09, 0.8, 6, MAT.water);
  jet.position.y = 3.1;
  fountain.add(jet);
  at(fountain, 0, 0, 8);
  scene.add(fountain);
  col(-3.6, 3.6, 4.4, 11.6);

  // غرفه‌های میدان
  const stalls = [
    { x: -10, z: 2, c: MAT.cloth },
    { x: 10, z: -3, c: MAT.clothBlue },
    { x: -9, z: -9, c: MAT.clothCream }
  ];
  for (const s of stalls) {
    const st = P.stall(3.2, 2.4, s.c);
    at(st, s.x, 0, s.z, (s.x > 0 ? -0.4 : 0.5));
    scene.add(st);
    const goods = P.crate(0.6);
    put(st, goods, -0.8, 0.86, 0.2);
    const j = P.jar(0.6);
    put(st, j, 0.5, 0.86, 0.1);
  }

  // حکیم دانا
  const guide = P.person({ robe: 0x2f6d63, coat: 0x1f3f4a, turban: 0xfff4dc, beard: true });
  at(guide, 5.5, 0, 14.5, -2.4);
  scene.add(guide);
  tick(guide);
  W.guide = { group: guide, pos: new THREE.Vector3(5.5, 2.4, 14.5) };
  const guideGlow = P.marker();
  guideGlow.position.set(5.5, 2.2, 14.5);
  scene.add(guideGlow);
  tick(guideGlow);

  // درختان میدان
  for (const [x, z] of [[-13, 12], [13, 13], [-14, -4], [15, -12]]) {
    const pl = P.palm(5.5);
    at(pl, x, 0, z);
    scene.add(pl);
    tick(pl);
  }

  /* ============================================================
     ۱. مسجد جامع — آموزه‌های دین اسلام
     ============================================================ */

  const mosque = yard({
    x: -38, z: -44, w: 26, d: 22, h: 6.6,
    door: { side: "E", at: 0 }, gap: 5.2,
    name: "مسجد جامع", kind: "mosque",
    floorMat: MAT.stoneFloor,
    roof: { x: -47, z: -44, w: 8.4, d: 21.4 }
  });
  {
    const g = mosque.group;
    // رواق شمالی و جنوبی
    for (let i = 0; i < 4; i++) {
      for (const s of [-1, 1]) {
        const a = P.archTop(2.6, 2.4, 1.0, 4.6, 2.0, 0.4, MAT.plaster2);
        a.position.set(-44 + i * 4.6, 0, -44 + s * 9.6);
        g.add(a);
      }
    }
    for (let i = 0; i < 5; i++) {
      for (const s of [-1, 1]) {
        const p = cyl(0.24, 0.3, 4.6, 8, MAT.plaster);
        p.position.set(-44 + i * 4.6, 2.3, -44 + s * 10.8);
        g.add(p);
      }
    }

    // محراب روی دیوار غربی
    const mihrab = new THREE.Group();
    const back = cyl(1.6, 1.6, 0.3, 18, MAT.tileFine);
    back.rotation.z = Math.PI / 2;
    back.position.set(-0.1, 2.2, 0);
    mihrab.add(back);
    const fr = P.archTop(4.4, 2.0, 1.5, 4.4, 2.6, 0.45, MAT.tileFine);
    fr.rotation.y = Math.PI / 2;
    fr.position.set(0.1, 0, 0);
    mihrab.add(fr);
    at(mihrab, -50, 0, -44);
    g.add(mihrab);
    interactive("mihrab", mihrab, 5.2);

    // منبر
    const minbar = new THREE.Group();
    for (let i = 0; i < 4; i++) {
      const st = box(1.4, 0.35, 0.8, MAT.wood);
      st.position.set(-49 + i * 0.8, 0.3 + i * 0.35, 1.5);
      minbar.add(st);
    }
    at(minbar, 0, 0, -41);
    g.add(minbar);

    // حلقه درس
    const circle = new THREE.Group();
    const rugM = P.rug(8.4, 6.4, MAT.carpet);
    rugM.position.set(0, 0.045, 0);
    circle.add(rugM);
    const teacher = P.person({ robe: 0x6b3f2a, coat: 0x3a2a1c, turban: 0xf6ead2, seated: true });
    teacher.position.set(0, 0.05, -1.1);
    teacher.rotation.y = Math.PI;
    circle.add(teacher);
    tick(teacher);
    for (let i = 0; i < 7; i++) {
      const a = -0.5 + (i / 6) * 3.1;
      const s = P.person({
        robe: [0x3f6b8a, 0x7a4a3a, 0x4a6b4a, 0x5b4f7a][i % 4],
        coat: 0x2e2a33, turban: 0xece0c8, seated: true
      });
      s.position.set(Math.sin(a) * 2.7, 0.05, Math.cos(a) * 2.4 + 0.6);
      s.rotation.y = Math.PI - a;
      circle.add(s);
      tick(s);
    }
    at(circle, -35, 0, -40);
    g.add(circle);
    interactive("studyCircle", circle, 4.2);

    // میز قرآن
    const quran = new THREE.Group();
    const stand = box(0.9, 0.1, 0.6, MAT.wood);
    stand.position.y = 0.75;
    quran.add(stand);
    for (const s of [-1, 1]) {
      const leg = box(0.1, 0.75, 0.1, MAT.wood);
      leg.position.set(s * 0.35, 0.37, 0);
      quran.add(leg);
    }
    const rehal = box(0.75, 0.16, 0.5, MAT.woodDark);
    rehal.position.y = 0.84;
    quran.add(rehal);
    const book = P.openBook(0.7);
    book.position.y = 0.93;
    book.rotation.x = -0.12;
    quran.add(book);
    at(quran, -30.5, 0, -48);
    quran.rotation.y = 0.5;
    g.add(quran);
    interactive("quranDesk", quran, 2.1);

    // قفسه کتاب مسجد
    const shelf = P.bookshelf(3.2, 2.4, 0.5, 3);
    put(g, shelf, -34, 0, -54.2, 0);

    // قندیل‌ها
    for (const [x, z] of [[-47, -50], [-47, -38], [-34, -44]]) {
      const l = P.lamp(4.6);
      put(g, l, x, 0, z);
    }
    const pal = P.palm(4.4);
    put(g, pal, -27.5, 0, -53.5);
    tick(pal);
  }
  // مناره بیرون مسجد
  {
    const mn = P.minaret(15);
    at(mn, -52.5, 0, -56.5);
    scene.add(mn);
    col(-54, -51, -58, -55);
    const d = P.dome(4.6, MAT.tile);
    d.position.set(-47, 6.75, -44);
    scene.add(d);
    W.roofs.push({ mesh: d, x1: mosque.x1, x2: mosque.x2, z1: mosque.z1, z2: mosque.z2 });
  }

  /* ============================================================
     ۲. کتابخانه بزرگ
     ============================================================ */

  const library = yard({
    x: 0, z: -54, w: 26, d: 15, h: 7,
    door: { side: "S", at: 0 }, gap: 5.4,
    name: "کتابخانه بزرگ", kind: "library",
    roof: { x: 0, z: -54, w: 25.4, d: 14.4 }
  });
  {
    const g = library.group;
    for (const z of [-58.6, -54, -49.4]) {
      for (let i = 0; i < 4; i++) {
        const sh = P.bookshelf(2.6, 2.6, 0.55, 3);
        put(g, sh, -8.4 + i * 5.2, 0, z, z < -55 ? 0 : Math.PI);
      }
    }
    for (const [x, z] of [[-6, -56.4], [1, -56.4], [7, -56.4], [-6, -51.6], [1, -51.6], [7, -51.6]]) {
      const d = P.desk(2.2, 0.9, 0.75);
      put(g, d, x, 0, z);
      const b = P.openBook(0.6);
      b.position.set(x + 0.2, 0.81, z);
      b.rotation.y = Math.random() * 0.6;
      g.add(b);
      const r = P.person({ robe: 0x4a5a6a, coat: 0x2a2a30, turban: 0xe8dcc4, seated: true });
      r.position.set(x, 0.02, z + 0.95);
      r.rotation.y = Math.PI;
      g.add(r);
      tick(r);
    }
    interactive("libraryShelf", (() => {
      const s = P.bookshelf(3.4, 3.0, 0.6, 4);
      put(g, s, -3, 0, -59.2);
      return s;
    })(), 3.6);

    const ms = new THREE.Group();
    const t = P.desk(2.4, 1.1, 0.72);
    ms.add(t);
    const bk = P.openBook(0.9);
    bk.position.y = 0.78;
    ms.add(bk);
    const ink = cyl(0.06, 0.06, 0.12, 8, MAT.darkMetal);
    ink.position.set(0.7, 0.85, 0.1);
    ms.add(ink);
    const pen = box(0.02, 0.02, 0.4, MAT.wood);
    pen.position.set(0.5, 0.83, 0.25);
    pen.rotation.y = 0.5;
    ms.add(pen);
    put(g, ms, 3.5, 0, -50.6, 0.3);
    interactive("manuscript", ms, 1.9);

    const lib = P.person({ robe: 0x7a5a2a, coat: 0x3b2b1a, turban: 0xf4e7cc });
    put(g, lib, -11, 0, -46.6, 0.4);
    tick(lib);
    for (const [x, z] of [[-10, -52], [10, -52]]) {
      const l = P.lamp(5.4);
      put(g, l, x, 0, z);
    }
  }
  {
    for (const s of [-1, 1]) {
      const dm = P.dome(3.4, MAT.tile);
      dm.position.set(s * 6.5, 7.2, -54);
      scene.add(dm);
      W.roofs.push({ mesh: dm, x1: library.x1, x2: library.x2, z1: library.z1, z2: library.z2 });
    }
  }

  /* ============================================================
     ۳. دارالترجمه
     ============================================================ */

  const tarjome = yard({
    x: 38, z: -44, w: 26, d: 19, h: 6.2,
    door: { side: "W", at: 0 }, gap: 5.2,
    name: "دارالترجمه", kind: "tarjome",
    roof: { x: 38, z: -44, w: 25.4, d: 18.4 }
  });
  {
    const g = tarjome.group;
    // میز بزرگ مترجمان
    const big = new THREE.Group();
    const top = box(7.2, 0.14, 2.0, MAT.woodLight);
    top.position.y = 0.8;
    big.add(top);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const leg = box(0.14, 0.8, 0.14, MAT.wood);
      leg.position.set(sx * 3.3, 0.4, sz * 0.8);
      big.add(leg);
    }
    for (let i = 0; i < 4; i++) {
      const bk = P.openBook(0.62);
      bk.position.set(-2.6 + i * 1.7, 0.9, 0.2);
      bk.rotation.y = (i % 2) * 0.2;
      big.add(bk);
    }
    for (let i = 0; i < 3; i++) {
      const tr = P.person({ robe: [0x5a4a7a, 0x3a5a6a, 0x6a4a3a][i], coat: 0x2b2530, turban: 0xefe2c8, seated: true });
      tr.position.set(-2.4 + i * 2.4, 0.02, 1.5);
      tr.rotation.y = Math.PI;
      big.add(tr);
      tick(tr);
    }
    put(g, big, 38, 0, -44, 0);
    interactive("translationDesk", big, 2.3);

    // کتاب یونانی
    const greek = new THREE.Group();
    const ped = box(0.9, 1.1, 0.9, MAT.stone);
    ped.position.y = 0.55;
    greek.add(ped);
    const cap = box(1.1, 0.1, 1.1, MAT.plaster);
    cap.position.y = 1.15;
    greek.add(cap);
    const gb = P.openBook(0.86);
    gb.position.y = 1.22;
    gb.rotation.x = -0.35;
    greek.add(gb);
    at(greek, 31, 0, -50.5);
    greek.rotation.y = 0.4;
    g.add(greek);
    interactive("greekBook", greek, 2.4);

    // کتاب پهلوی
    const pahlavi = new THREE.Group();
    const ped2 = ped.clone();
    pahlavi.add(ped2);
    const cap2 = cap.clone();
    cap2.position.y = 1.15;
    pahlavi.add(cap2);
    const pb = P.openBook(0.86);
    pb.position.y = 1.22;
    pb.rotation.x = -0.35;
    pahlavi.add(pb);
    const stack = P.stackOfBooks(3);
    stack.position.set(0.85, 1.2, 0);
    pahlavi.add(stack);
    at(pahlavi, 45, 0, -50.5);
    pahlavi.rotation.y = -0.4;
    g.add(pahlavi);
    interactive("pahlaviBook", pahlavi, 2.4);

    // قفسه مترجمان
    const shelf = P.bookshelf(4.4, 2.8, 0.6, 4);
    put(g, shelf, 34, 0, -53.2, 0);
    const shelf2 = P.bookshelf(4.4, 2.8, 0.6, 4);
    put(g, shelf2, 43, 0, -53.2, 0);
    interactive("translatorShelf", shelf2, 3.6);

    for (const [x, z] of [[33, -47], [43, -47]]) {
      const l = P.lamp(5.0);
      put(g, l, x, 0, z);
    }
    const r = P.rug(9, 6, MAT.carpet2);
    put(g, r, 38, 0.05, -45);
  }

  /* ============================================================
     ۴. کاخ — حمایت فرمانروایان
     ============================================================ */

  const palace = yard({
    x: -40, z: -8, w: 28, d: 24, h: 7.2,
    door: { side: "E", at: 0 }, gap: 5.6,
    name: "کاخ فرمانروا", kind: "palace",
    roof: { x: -49, z: -8, w: 10, d: 23.4 }
  });
  {
    const g = palace.group;
    // ستون‌های تالار
    for (let i = 0; i < 3; i++) {
      for (const s of [-1, 1]) {
        const c = cyl(0.45, 0.5, 7.0, 12, MAT.plaster);
        c.position.set(-46 + i * 3.4, 3.5, -8 + s * 6.5);
        g.add(c);
        const base = cyl(0.6, 0.65, 0.4, 12, MAT.tile);
        base.position.set(-46 + i * 3.4, 0.2, -8 + s * 6.5);
        g.add(base);
      }
    }
    // تخت
    const throne = new THREE.Group();
    for (let i = 0; i < 3; i++) {
      const st = box(4.6 - i * 0.9, 0.34, 3.6 - i * 0.7, i === 2 ? MAT.carpet : MAT.stone);
      st.position.y = 0.17 + i * 0.34;
      throne.add(st);
    }
    const seat = box(2.2, 0.5, 1.5, MAT.woodDark);
    seat.position.y = 1.45;
    throne.add(seat);
    const backSeat = box(2.2, 1.8, 0.22, MAT.gold);
    backSeat.position.set(0, 2.3, -0.7);
    throne.add(backSeat);
    const finial = sph(0.16, MAT.gold, 8, 6);
    finial.position.set(0, 3.3, -0.7);
    throne.add(finial);
    at(throne, -51, 0, -8);
    g.add(throne);
    interactive("throne", throne, 4.2);

    // حوض حیاط
    const pool = new THREE.Group();
    const pb = box(7, 0.6, 8, MAT.stone);
    pb.position.y = 0.3;
    pool.add(pb);
    const pw = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 7.4), MAT.water);
    pw.rotation.x = -Math.PI / 2;
    pw.position.y = 0.56;
    pool.add(pw);
    put(g, pool, -33, 0, -8, 0);
    col(-36.6, -29.4, -12.1, -3.9);

    // دانشمندان در تالار
    const hall = new THREE.Group();
    const patron = P.person({ robe: 0x8a6a1f, coat: 0x6b4a12, turban: 0xfff2d0 });
    patron.position.set(0, 0, 0);
    hall.add(patron);
    tick(patron);
    for (let i = 0; i < 3; i++) {
      const s = P.person({ robe: [0x2f5d6b, 0x5a3a6a, 0x3a5a3a][i], turban: 0xeee2c6 });
      s.position.set(-1.4 + i * 1.5, 0, 1.5 + (i % 2) * 0.7);
      s.rotation.y = Math.PI + i * 0.5;
      hall.add(s);
      tick(s);
    }
    at(hall, -43, 0, -2.5);
    g.add(hall);
    interactive("patronHall", hall, 2.6);

    // کتابخانه کاخ
    const shelf = P.bookshelf(4.6, 2.8, 0.6, 4);
    put(g, shelf, -36, 0, -19.2, 0);
    const shelf2 = P.bookshelf(3.2, 2.8, 0.6, 4);
    put(g, shelf2, -41, 0, -19.2, 0);
    interactive("palaceLibrary", shelf2, 3.6);

    // فرش و قندیل
    put(g, P.rug(12, 9, MAT.carpet), -44, 0.05, -8);
    for (const [x, z] of [[-46, -14], [-46, -2], [-43, -8]]) {
      const l = P.lamp(6.4);
      put(g, l, x, 0, z);
    }
    for (const [x, z] of [[-28, -18], [-28, 2]]) {
      const pl = P.palm(4.6);
      put(g, pl, x, 0, z);
      tick(pl);
      const pot = cyl(0.6, 0.45, 0.7, 10, MAT.tile);
      put(g, pot, x, 0.35, z);
    }
  }
  {
    const dm = P.dome(3.6, MAT.tile);
    dm.position.set(-49, 7.4, -8);
    scene.add(dm);
    W.roofs.push({ mesh: dm, x1: palace.x1, x2: palace.x2, z1: palace.z1, z2: palace.z2 });
  }

  /* ============================================================
     ۵. بازار
     ============================================================ */

  {
    const bx = 32, bz1 = -20, bz2 = 20;
    const g = new THREE.Group();
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(16, 40), MAT.stoneFloor);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(bx, 0.035, 0);
    floor.receiveShadow = true;
    g.add(floor);

    wallZ(g, bz1, bz2, 24, 4.9, MAT.brick, [-1.5, 5.5]);
    doorway(g, "z", 24, 2, 6.5, 4.9);
    wallZ(g, bz1, bz2, 40, 4.9, MAT.brick, [-1.5, 5.5]);
    doorway(g, "z", 40, 2, 6.5, 4.9);

    // قوس‌های عرضی سقف
    for (let i = 0; i < 7; i++) {
      const z = bz1 + 3.4 + i * 5.4;
      const a = P.archTop(16, 3.4, 2.0, 5.2, 11, 1.1, MAT.brickSoft);
      a.position.set(bx, 0, z);
      g.add(a);
    }
    // غرفه‌ها
    for (let i = 0; i < 4; i++) {
      const z = bz1 + 5 + i * 9.6;
      const s1 = P.stall(3.4, 3.2, i % 2 ? MAT.clothBlue : MAT.cloth);
      put(g, s1, 26.4, 0, z, Math.PI / 2);
      const s2 = P.stall(3.4, 3.2, i % 2 ? MAT.clothCream : MAT.cloth);
      put(g, s2, 37.6, 0, z + 4.4, -Math.PI / 2);
      put(g, P.crate(0.7), 26.8, 0.82, z + 1.4);
      put(g, P.jar(0.7), 37.2, 0.82, z + 3.0);
    }
    // ترازو
    const sc = P.scales();
    at(sc, 27.2, 0.86, -14);
    g.add(sc);
    interactive("scales", sc, 1.9);

    // کتاب‌فروشی
    const stallBook = new THREE.Group();
    const st = P.stall(3.6, 2.6, MAT.clothCream);
    stallBook.add(st);
    for (let i = 0; i < 3; i++) {
      const stack = P.stackOfBooks(3);
      stack.position.set(-1 + i * 1.0, 0.86, 0.1);
      stallBook.add(stack);
    }
    for (let i = 0; i < 4; i++) {
      const b = P.openBook(0.4);
      b.position.set(-1.2 + i * 0.8, 0.88, -0.5);
      b.rotation.y = 0.2 * i;
      stallBook.add(b);
    }
    at(stallBook, 36.4, 0, 12.5, -Math.PI / 2);
    g.add(stallBook);
    interactive("bookstall", stallBook, 3.0);

    // آدم‌های بازار
    const traders = [
      [29, -16, 0x5a4a3a], [28, -2, 0x3a5a6a], [36, -8, 0x6a3a4a],
      [30, 6, 0x4a6a4a], [35, 14, 0x7a6a3a], [27, 16, 0x3a4a6a]
    ];
    for (const [x, z, c] of traders) {
      const p = P.person({ robe: c, coat: 0x2b2620, turban: 0xd9cbb0 });
      at(p, x, 0, z, Math.random() * 6.28);
      g.add(p);
      tick(p);
    }
    // پارچه‌های آویزان
    for (let i = 0; i < 5; i++) {
      const c = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.6), i % 2 ? MAT.clothBlue : MAT.clothRed);
      c.position.set(24.7, 3.4, -16 + i * 7);
      c.rotation.y = Math.PI / 2;
      g.add(c);
    }
    scene.add(g);
    label("بازار بزرگ", 32, 0, 8.6);
    label("راه کاروان", 32, -22, 7, "zone");

    // کاروان شتر بیرون بازار
    const caravan = new THREE.Group();
    for (let i = 0; i < 3; i++) {
      const c = P.camel();
      c.position.set(i * 2.6, 0, 0);
      c.rotation.y = -0.3;
      caravan.add(c);
      tick(c);
    }
    const driver = P.person({ robe: 0x6a4a2a, coat: 0x3a2a1a });
    driver.position.set(-2.2, 0, 1.2);
    caravan.add(driver);
    tick(driver);
    at(caravan, 30, 0, -26);
    scene.add(caravan);
    interactive("camelCaravan", caravan, 3.2);
  }

  /* ============================================================
     ۶. کارگاه کاغذسازی
     ============================================================ */

  const paper = yard({
    x: 36, z: 34, w: 24, d: 20, h: 5.4,
    door: { side: "W", at: 0 }, gap: 5.0,
    name: "کارگاه کاغذسازی", kind: "paper",
    roof: { x: 43, z: 34, w: 9, d: 19.4 }
  });
  {
    const g = paper.group;
    // جوی آب
    const ch = box(3.2, 0.5, 18, MAT.stone);
    ch.position.set(44.4, 0.25, 34);
    g.add(ch);
    const cw = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 17), MAT.water);
    cw.rotation.x = -Math.PI / 2;
    cw.position.set(44.4, 0.52, 34);
    g.add(cw);
    col(42.8, 46, 25, 43);

    // چرخ آب
    const mount = new THREE.Group();
    const wheel = new THREE.Group();
    const r = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.14, 8, 22), MAT.wood);
    wheel.add(r);
    for (let i = 0; i < 8; i++) {
      const sp = box(0.12, 4.0, 0.12, MAT.wood);
      sp.rotation.z = (i / 8) * Math.PI;
      wheel.add(sp);
    }
    const hub = cyl(0.3, 0.3, 0.7, 10, MAT.woodDark);
    hub.rotation.z = Math.PI / 2;
    wheel.add(hub);
    mount.add(wheel);
    mount.position.set(44.4, 2.4, 30);
    mount.rotation.y = Math.PI / 2;
    g.add(mount);

    // خم‌ها
    const vat = new THREE.Group();
    for (let i = 0; i < 3; i++) {
      const v = cyl(1.0, 0.8, 1.1, 14, MAT.brickSoft);
      v.position.set(i * 2.4, 0.55, 0);
      vat.add(v);
      const inner = cyl(0.86, 0.86, 0.06, 14, MAT.paper);
      inner.position.set(i * 2.4, 1.02, 0);
      vat.add(inner);
    }
    at(vat, 33, 0, 37.5);
    g.add(vat);
    interactive("paperVat", vat, 2.6);

    // پرس و کاغذهای آویزان
    const press = new THREE.Group();
    const frameL = box(0.25, 2.2, 0.25, MAT.woodDark);
    frameL.position.set(-1.2, 1.1, 0);
    const frameR = frameL.clone();
    frameR.position.x = 1.2;
    press.add(frameL, frameR);
    const beam = box(2.7, 0.25, 0.4, MAT.woodDark);
    beam.position.y = 2.1;
    press.add(beam);
    const plate = box(1.8, 0.22, 1.4, MAT.wood);
    plate.position.y = 1.15;
    press.add(plate);
    const screw = cyl(0.1, 0.1, 0.9, 8, MAT.darkMetal);
    screw.position.y = 1.75;
    press.add(screw);
    const pile = box(1.4, 0.3, 1.1, MAT.paper);
    pile.position.y = 0.75;
    press.add(pile);
    at(press, 33, 0, 30);
    g.add(press);

    // بند و کاغذهای آویزان
    const line = box(6, 0.04, 0.04, MAT.woodDark);
    line.position.set(32, 3.0, 26);
    g.add(line);
    const sheets = [];
    for (let i = 0; i < 6; i++) {
      const s = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.2), MAT.paper);
      s.position.set(29.5 + i * 1.05, 2.4, 26);
      s.rotation.y = 0.1 * i;
      g.add(s);
      sheets.push(s);
    }
    interactive("paperPress", press, 2.8);

    // استادکار و شاگردان
    const master = P.person({ robe: 0x7a5a3a, coat: 0x4a3220, turban: 0xf2e4c8 });
    put(g, master, 31, 0, 33.4, 2.2);
    tick(master);
    for (const [x, z, c] of [[36, 31.5, 0x3f6b8a], [37.6, 37, 0x6a3a4a]]) {
      const w = P.person({ robe: c, coat: 0x2b2620 });
      put(g, w, x, 0, z, Math.random() * 6);
      tick(w);
    }
    for (let i = 0; i < 3; i++) {
      const cr = P.crate(0.7);
      put(g, cr, 27.4, 0, 40 - i * 1.2);
    }
    put(g, P.rug(6, 4, MAT.carpet2), 29, 0.05, 38);

    // انیمیشن دستی برای کاغذسازی
    W.paperAnim = { wheel, sheets, press: pile };
    W.animated.push({
      userData: {
        tick: (t) => {
          const speed = W.paperBoost ? 3.2 : 0.7;
          wheel.rotation.z += 0.016 * speed;
          sheets.forEach((s, i) => { s.rotation.y = 0.1 * i + Math.sin(t * 1.4 + i) * 0.14 * (W.paperBoost ? 2.4 : 1); });
        }
      }
    });
  }

  /* ============================================================
     ۷. رصدخانه
     ============================================================ */

  {
    const g = new THREE.Group();
    const cx = -18, cz = 30, R = 8.4;

    const base = cyl(R + 0.8, R + 1.6, 0.7, 28, MAT.stone);
    base.position.set(cx, 0.35, cz);
    g.add(base);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(R, 30), MAT.stoneFloor);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(cx, 0.72, cz);
    floor.receiveShadow = true;
    g.add(floor);
    W.platforms.push({ x1: cx - R, x2: cx + R, z1: cz - R, z2: cz + R, y: 0.72 });

    // ستون‌های هشت‌گانه
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const px = cx + Math.cos(a) * (R - 0.9), pz = cz + Math.sin(a) * (R - 0.9);
      const c = cyl(0.42, 0.48, 6.2, 10, MAT.plaster);
      c.position.set(px, 3.8, pz);
      g.add(c);
      col(px - 0.5, px + 0.5, pz - 0.5, pz + 0.5);
      const cap = box(1.1, 0.3, 1.1, MAT.tile);
      cap.position.set(px, 7.05, pz);
      g.add(cap);
    }
    // حلقه بالای ستون‌ها
    const ring = new THREE.Mesh(new THREE.TorusGeometry(R - 0.9, 0.22, 8, 32), MAT.brickSoft);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(cx, 7.2, cz);
    g.add(ring);

    // گنبد رصد (قابل کنار رفتن)
    const domeG = new THREE.Group();
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(R - 0.5, 26, 12, 0, Math.PI * 2, 0, Math.PI / 2), MAT.tile
    );
    cap.position.set(cx, 7.3, cz);
    cap.castShadow = true;
    domeG.add(cap);
    const collar = new THREE.Mesh(new THREE.TorusGeometry(R - 0.5, 0.22, 8, 30), MAT.brickSoft);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(cx, 7.3, cz);
    domeG.add(collar);
    scene.add(domeG);
    W.roofs.push({ mesh: domeG, x1: cx - R, x2: cx + R, z1: cz - R, z2: cz + R });

    // اسطرلاب
    const ast = P.astrolabe();
    at(ast, cx + 2.4, 0.72, cz + 2.2);
    g.add(ast);
    interactive("astrolabe", ast, 3.1);

    // کره آسمانی
    const glb = P.celestialGlobe();
    at(glb, cx - 3.2, 0.72, cz + 1.4);
    g.add(glb);
    interactive("celestialGlobe", glb, 2.7);

    // ربع مجیب روی ستون شمالی
    const qd = P.quadrant(4.2);
    qd.position.set(cx - 1.4, 0.72, cz - R + 1.2);
    g.add(qd);
    interactive("quadrant", qd, 4.6);

    // میز زیج
    const zj = new THREE.Group();
    const t = P.desk(1.9, 1.0, 0.75);
    zj.add(t);
    const chart = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.9), MAT.stars);
    chart.rotation.x = -Math.PI / 2;
    chart.position.set(0, 0.81, 0);
    zj.add(chart);
    const st = P.person({ robe: 0x2f4a6b, coat: 0x232a35, turban: 0xe8dcc4, seated: true });
    st.position.set(0.2, 0.02, 1.1);
    st.rotation.y = Math.PI;
    zj.add(st);
    tick(st);
    at(zj, cx + 1.6, 0.72, cz - 3.4);
    g.add(zj);
    interactive("starTable", zj, 2.2);

    // ساعت آفتابی در صحن بیرونی
    const sd = P.sundial();
    at(sd, cx - 0.4, 0.72, cz + 6.0);
    g.add(sd);
    interactive("sundial", sd, 1.6);

    // تلسکوپ/لوله رصد
    const tube = cyl(0.14, 0.2, 4.4, 10, MAT.bronze);
    tube.position.set(cx + 4.2, 2.4, cz - 4.2);
    tube.rotation.z = -0.7;
    tube.rotation.x = 0.5;
    g.add(tube);
    const tripod = cyl(0.1, 0.1, 2.2, 6, MAT.woodDark);
    tripod.position.set(cx + 4.2, 1.4, cz - 4.2);
    g.add(tripod);
    scene.add(g);
    label("رصدخانه", cx, cz, 13);
    W.centers.observatory = { x: cx, z: cz, r: 10, title: "رصدخانه" };
  }

  /* ============================================================
     ۸. مدرسه نظامیه
     ============================================================ */

  const niz = yard({
    x: -40, z: 22, w: 24, d: 20, h: 5.6,
    door: { side: "E", at: 0 }, gap: 5.0,
    name: "مدرسه نظامیه", kind: "nizamiyya",
    roof: { x: -40, z: 16, w: 23.4, d: 8.4 }
  });
  {
    const g = niz.group;
    // کلاس درس
    const cls = new THREE.Group();
    put(cls, P.rug(9, 6, MAT.carpet), 0, 0.05, 0);
    const teacher = P.person({ robe: 0x5a3a2a, coat: 0x3a2a1a, turban: 0xf6ead2, seated: true });
    teacher.position.set(0, 0.05, -1.4);
    cls.add(teacher);
    tick(teacher);
    for (let i = 0; i < 6; i++) {
      const a = -0.6 + (i / 5) * 3.2;
      const s = P.person({ robe: [0x3f6b8a, 0x6a4a3a, 0x4a6b4a][i % 3], turban: 0xe8dcc4, seated: true });
      s.position.set(Math.sin(a) * 2.6, 0.05, Math.cos(a) * 2.2 + 0.8);
      s.rotation.y = Math.PI - a;
      cls.add(s);
      tick(s);
    }
    put(g, cls, -40, 0, 18);
    interactive("nizamiyyaClass", cls, 4.0);

    // حجره‌ها
    const cell = new THREE.Group();
    const doorM = box(1.2, 2.4, 0.16, MAT.woodDark);
    doorM.position.y = 1.2;
    cell.add(doorM);
    const frameM = P.archTop(2.4, 2.2, 0.6, 3.2, 1.2, 0.25, MAT.tileFine);
    cell.add(frameM);
    at(cell, -51.2, 0, 26);
    cell.rotation.y = Math.PI / 2;
    g.add(cell);
    interactive("nizamiyyaCell", cell, 3.0);

    // قفسه و میز مطالعه
    const sh = P.bookshelf(3.6, 2.6, 0.55, 3);
    put(g, sh, -44, 0, 30.6, 0);
    const d = P.desk(1.8, 0.9, 0.75);
    put(g, d, -35, 0, 27);
    const ob = P.openBook(0.6);
    ob.position.set(-35, 0.81, 27);
    g.add(ob);
    for (const [x, z] of [[-33, 18], [-46, 18], [-40, 28]]) {
      const l = P.lamp(4.8);
      put(g, l, x, 0, z);
    }
    const pl = P.palm(4.2);
    put(g, pl, -30, 0, 30);
    tick(pl);
  }
  {
    const dm = P.dome(3.0, MAT.tile);
    dm.position.set(-46, 5.8, 16);
    scene.add(dm);
    W.roofs.push({ mesh: dm, x1: niz.x1, x2: niz.x2, z1: niz.z1, z2: niz.z2 });
  }

  /* ============================================================
     ۹. دانشگاه جندی‌شاپور
     ============================================================ */

  const uni = yard({
    x: 22, z: 56, w: 26, d: 18, h: 6.0,
    door: { side: "W", at: 0 }, gap: 5.2,
    name: "دانشگاه جندی‌شاپور", kind: "university",
    roof: { x: 31, z: 56, w: 7.4, d: 17.4 }
  });
  {
    const g = uni.group;
    // ایوان تدریس
    const iwan = new THREE.Group();
    const portal = P.archTop(9, 3.4, 2.4, 6.4, 6.4, 0.6, MAT.tileFine);
    iwan.add(portal);
    for (const s of [-1, 1]) {
      const p = box(1.3, 3.4, 1.0, MAT.brickSoft);
      p.position.set(s * 3.9, 1.7, 0);
      iwan.add(p);
    }
    at(iwan, 31, 0, 47.4);
    g.add(iwan);

    const hall = new THREE.Group();
    put(hall, P.rug(8, 5.5, MAT.carpet), 0, 0.05, 0);
    const prof = P.person({ robe: 0x2f5d6b, coat: 0x203a45, turban: 0xf4e7cc });
    prof.position.set(-2.2, 0.05, -0.6);
    hall.add(prof);
    tick(prof);
    const board = box(3.4, 2.0, 0.12, MAT.woodDark);
    board.position.set(2.4, 1.6, -0.4);
    board.rotation.y = -0.5;
    hall.add(board);
    for (let i = 0; i < 5; i++) {
      const s = P.person({ robe: [0x4a5a7a, 0x6a4a3a, 0x3a5a4a][i % 3], turban: 0xe8dcc4, seated: true });
      s.position.set(-1.6 + i * 1.2, 0.05, 1.3 + (i % 2) * 0.6);
      s.rotation.y = Math.PI + 0.3;
      hall.add(s);
      tick(s);
    }
    put(g, hall, 30, 0, 51);
    interactive("uniLecture", hall, 3.6);

    // کتابخانه کوچک
    for (let i = 0; i < 2; i++) {
      const sh = P.bookshelf(3.0, 2.6, 0.55, 3);
      put(g, sh, 20 + i * 3.4, 0, 61.6, 0);
    }
    // باغچه
    for (const [x, z] of [[12, 50], [16, 62], [12, 60]]) {
      const pl = P.palm(5.0);
      put(g, pl, x, 0, z);
      tick(pl);
    }
    const pool = box(6, 0.5, 5, MAT.stone);
    pool.position.set(15, 0.25, 56);
    g.add(pool);
    const pw = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 4.4), MAT.water);
    pw.rotation.x = -Math.PI / 2;
    pw.position.set(15, 0.52, 56);
    g.add(pw);
    col(12, 18, 53.5, 58.5);
    for (const [x, z] of [[24, 50], [26, 62]]) {
      const l = P.lamp(5.0);
      put(g, l, x, 0, z);
    }
  }
  {
    const dm = P.dome(3.2, MAT.tile);
    dm.position.set(31, 6.2, 56);
    scene.add(dm);
    W.roofs.push({ mesh: dm, x1: uni.x1, x2: uni.x2, z1: uni.z1, z2: uni.z2 });
  }

  /* ============================================================
     ۱۰. بیمارستان
     ============================================================ */

  const hospital = yard({
    x: -24, z: 58, w: 24, d: 18, h: 5.6,
    door: { side: "E", at: 0 }, gap: 5.2,
    name: "بیمارستان", kind: "hospital",
    roof: { x: -30, z: 58, w: 9.4, d: 17.4 }
  });
  {
    const g = hospital.group;
    // تخت‌ها
    for (let i = 0; i < 3; i++) {
      const b = P.bed();
      put(g, b, -30 + i * 0.2, 0, 51 + i * 6.4, Math.PI / 2);
      const pt = P.person({ robe: 0x8a7a6a, coat: 0x6a5a4a, turban: 0xe8dcc4, seated: true });
      put(g, pt, -27.6, 0, 51 + i * 6.4, -Math.PI / 2);
      tick(pt);
    }
    const bedOne = P.bed();
    put(g, bedOne, -30, 0, 55.4, Math.PI / 2);
    interactive("hospitalBed", bedOne, 2.0);

    // داروخانه
    const ph = new THREE.Group();
    const sh = P.bookshelf(3.6, 2.4, 0.5, 3);
    sh.rotation.y = 0;
    ph.add(sh);
    for (let i = 0; i < 6; i++) {
      const j = P.jar(0.5);
      j.position.set(-1.4 + i * 0.55, 2.0, 0.3);
      ph.add(j);
    }
    at(ph, -20, 0, 64.6);
    g.add(ph);
    interactive("pharmacy", ph, 3.2);

    // اتاق پزشک و آموزش
    const md = new THREE.Group();
    const d = P.desk(2.2, 1.0, 0.75);
    md.add(d);
    const kit = P.medicalKit();
    kit.position.y = 0.79;
    md.add(kit);
    const book = P.openBook(0.6);
    book.position.set(-0.6, 0.81, 0.1);
    md.add(book);
    const doctor = P.person({ robe: 0x2f4a5a, coat: 0x1f3038, turban: 0xf0e4cc });
    doctor.position.set(0, 0, 1.1);
    doctor.rotation.y = Math.PI;
    md.add(doctor);
    tick(doctor);
    const st1 = P.person({ robe: 0x4a6a4a, turban: 0xe8dcc4 });
    st1.position.set(-1.4, 0, 1.5);
    st1.rotation.y = Math.PI - 0.5;
    md.add(st1);
    tick(st1);
    const st2 = P.person({ robe: 0x6a4a5a, turban: 0xe8dcc4 });
    st2.position.set(1.4, 0, 1.5);
    st2.rotation.y = Math.PI + 0.5;
    md.add(st2);
    tick(st2);
    at(md, -20, 0, 53);
    md.rotation.y = -0.4;
    g.add(md);
    interactive("medTeaching", md, 2.6);

    for (const [x, z] of [[-17, 58], [-31, 58]]) {
      const l = P.lamp(4.8);
      put(g, l, x, 0, z);
    }
    put(g, P.rug(7, 5, MAT.carpet2), -22, 0.05, 58);
  }

  /* ============================================================
     ۱۱. بندر
     ============================================================ */

  {
    const g = new THREE.Group();
    // اسکله
    const quay = box(16, 0.24, 48, MAT.stone);
    quay.position.set(60, 0.12, 2);
    quay.receiveShadow = true;
    g.add(quay);
    W.platforms.push({ x1: 52, x2: 68, z1: -22, z2: 26, y: 0.24 });

    const edge = box(1.2, 0.55, 50, MAT.stone);
    edge.position.set(68.4, 0.27, 2);
    g.add(edge);
    col(68, 69.2, -23, 27);

    // کشتی‌ها
    const s1 = P.ship(9, MAT.wood);
    at(s1, 76, 0, -8, -0.15);
    scene.add(s1);
    tick(s1);
    interactive("ship", s1, 6.2);

    const s2 = P.ship(7.5, MAT.wood);
    at(s2, 77, 0, 12, 0.12);
    scene.add(s2);
    tick(s2);

    // بار و بشکه
    for (let i = 0; i < 8; i++) {
      const cr = P.crate(0.8);
      put(g, cr, 55 + (i % 3) * 1.3, 0.24, -14 + Math.floor(i / 3) * 1.6);
    }
    for (let i = 0; i < 4; i++) {
      const bar = cyl(0.42, 0.46, 0.9, 12, MAT.woodLight);
      put(g, bar, 56 + i * 0.9, 0.69, 14);
    }
    // جرثقیل چوبی
    const crane = new THREE.Group();
    const mast = cyl(0.2, 0.26, 7, 8, MAT.wood);
    mast.position.y = 3.5;
    crane.add(mast);
    const boom = box(0.2, 0.2, 6, MAT.wood);
    boom.position.set(0, 6.6, -2.6);
    boom.rotation.x = 0.35;
    crane.add(boom);
    const rope = cyl(0.03, 0.03, 3.4, 4, MAT.darkMetal);
    rope.position.set(0, 4.8, -5);
    crane.add(rope);
    at(crane, 55, 0.24, 8);
    g.add(crane);

    const dockMaster = P.person({ robe: 0x3a5a6a, coat: 0x2a3038, turban: 0xd9cbb0 });
    put(g, dockMaster, 57, 0.24, -2, 1.6);
    tick(dockMaster);
    const dk2 = P.person({ robe: 0x6a4a3a, coat: 0x3a2a1a });
    put(g, dk2, 59, 0.24, 6, -2.2);
    tick(dk2);

    const dockMark = new THREE.Group();
    at(dockMark, 57, 0.24, -2);
    g.add(dockMark);
    interactive("dock", dockMark, 3.0);

    scene.add(g);
    label("بندر و اسکله", 60, 2, 9);
  }

  /* ============================================================
     سبزه‌ها و درختان پراکنده
     ============================================================ */

  const treeSpots = [
    [-14, -20], [14, -22], [-16, 8], [16, 26], [-14, 34], [-30, -26],
    [-46, 8], [-28, 8], [18, 44], [-8, 46], [8, -30], [-8, -30],
    [-56, -20], [56, 40], [56, -30], [-56, 44], [20, 20], [-20, -12]
  ];
  for (const [x, z] of treeSpots) {
    const pl = P.palm(4.5 + Math.random() * 2.5);
    at(pl, x, 0, z, Math.random() * 6.28);
    scene.add(pl);
    tick(pl);
  }
  for (const [x, z] of [[-22, -30], [22, -30], [-22, 30], [48, 20], [-48, -30], [48, -18]]) {
    const cy = P.cypress(6 + Math.random() * 2);
    at(cy, x, 0, z);
    scene.add(cy);
  }

  // چراغ‌های خیابان
  for (let i = 0; i < 8; i++) {
    const z = -40 + i * 11;
    for (const s of [-1, 1]) {
      const g = new THREE.Group();
      const post = cyl(0.1, 0.16, 2.6, 6, MAT.darkMetal);
      post.position.y = 1.3;
      g.add(post);
      const basket = cyl(0.22, 0.16, 0.3, 8, MAT.bronze);
      basket.position.y = 2.7;
      g.add(basket);
      const fire = sph(0.14, MAT.flame, 8, 6);
      fire.position.y = 2.85;
      g.add(fire);
      at(g, s * 8.4, 0, z);
      scene.add(g);
    }
  }

  // مأموریت‌ها: مراکز
  W.centers.mosque = { x: -38, z: -44, r: 16, title: "مسجد جامع" };
  W.centers.library = { x: 0, z: -54, r: 15, title: "کتابخانه" };
  W.centers.tarjome = { x: 38, z: -44, r: 15, title: "دارالترجمه" };
  W.centers.palace = { x: -40, z: -8, r: 16, title: "کاخ" };
  W.centers.paper = { x: 36, z: 34, r: 14, title: "کارگاه کاغذ" };
  W.centers.nizamiyya = { x: -40, z: 22, r: 15, title: "نظامیه" };
  W.centers.university = { x: 22, z: 56, r: 15, title: "جندی‌شاپور" };
  W.centers.hospital = { x: -24, z: 58, r: 14, title: "بیمارستان" };

  void low;
  return W;
}
