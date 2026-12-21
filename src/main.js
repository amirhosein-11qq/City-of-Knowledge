/* ============================================================
   سفر به شهر دانش — هسته‌ی برنامه
   ============================================================ */
import * as THREE from "../vendor/three.module.js";
import { buildWorld } from "./world.js";
import { Player } from "./player.js";
import { UI, fa } from "./ui.js";
import { Ambience } from "./audio.js";
import { OBJECTS, MISSIONS, CENTERS, QUIZ, GUIDE_LINES, ZONES } from "./content.js";

const isTouch = matchMedia("(pointer: coarse)").matches;
const canvas = document.getElementById("scene");

/* ---------- رندرر ---------- */
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: !isTouch,
  powerPreference: "high-performance"
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isTouch ? 1.6 : 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
canvas.oncontextmenu = (e) => e.preventDefault();

/* ---------- صحنه ---------- */
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xe8d4ae, 130, 340);

const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 900);
camera.position.set(0, 8, 34);

// آسمان گرادیانی
const sky = new THREE.Mesh(
  new THREE.SphereGeometry(460, 24, 14),
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      top: { value: new THREE.Color(0x2c6b9e) },
      bottom: { value: new THREE.Color(0xf2d9ac) }
    },
    vertexShader: "varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `
      uniform vec3 top; uniform vec3 bottom; varying vec3 vP;
      void main(){
        float h = normalize(vP).y;
        float t = clamp((h + 0.06) / 0.62, 0.0, 1.0);
        vec3 c = mix(bottom, top, pow(t, 0.85));
        gl_FragColor = vec4(c, 1.0);
      }`
  })
);
sky.frustumCulled = false;
scene.add(sky);

/* ---------- نور ---------- */
const hemi = new THREE.HemisphereLight(0xcfe6f5, 0xb08a5c, 0.85);
scene.add(hemi);

const sun = new THREE.DirectionalLight(0xfff2d4, 2.0);
sun.position.set(75, 110, 55);
sun.castShadow = true;
sun.shadow.mapSize.set(isTouch ? 1024 : 2048, isTouch ? 1024 : 2048);
sun.shadow.camera.left = -95;
sun.shadow.camera.right = 95;
sun.shadow.camera.top = 95;
sun.shadow.camera.bottom = -95;
sun.shadow.camera.near = 20;
sun.shadow.camera.far = 300;
sun.shadow.bias = -0.0007;
sun.shadow.normalBias = 0.03;
sun.shadow.camera.updateProjectionMatrix();
scene.add(sun);
scene.add(sun.target);

const fill = new THREE.DirectionalLight(0xa8c8e8, 0.35);
fill.position.set(-60, 50, -70);
scene.add(fill);

const ambient = new THREE.AmbientLight(0xffe6c4, 0.35);
scene.add(ambient);

/* ---------- جهان ---------- */
const world = buildWorld(scene, { low: isTouch });

// حکیم دانا هم قابل انتخاب باشد
if (world.guide) {
  world.guide.group.traverse((c) => { c.userData.infoId = "guide"; });
  world.pickables.push(world.guide.group);
}

/* ---------- بازیکن و رابط ---------- */
const player = new Player(camera, canvas, world);
const ui = new UI({ world });
const audio = new Ambience();

/* ---------- وضعیت بازی ---------- */
const missions = MISSIONS.map((m) => ({ ...m, found: new Set() }));
const centers = CENTERS.map((c) => ({ ...c, ...(world.centers[c.id] || { r: 14 }) }));
const visited = new Set();
let badges = 0;
let quizReady = false;
let passed = false;
let currentId = null;
const spins = [];
let centerTimer = 0;

ui.setBadges(0, missions.length);
ui.renderMissions(missions, { list: centers, visited });

/* ---------- انتخاب اشیا ---------- */
const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();

function pick(clientX, clientY) {
  const r = canvas.getBoundingClientRect();
  ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);
  raycaster.far = 160;
  const hits = raycaster.intersectObjects(world.pickables, true);
  for (const h of hits) {
    let o = h.object;
    while (o && !o.userData.infoId) o = o.parent;
    if (o && o.userData.infoId) return { id: o.userData.infoId, point: h.point };
  }
  return null;
}

function hasSpin(obj) {
  let found = false;
  obj.traverse((c) => { if (typeof c.userData.spin === "function") found = true; });
  return found;
}

function select(id) {
  if (id === "guide") {
    guideTalk();
    return;
  }
  const info = world.interactiveMap[id];
  if (!info) return;
  currentId = id;

  const box = new THREE.Box3();
  let counted = 0;
  for (const c of info.obj.children) {
    if (c === info.marker) continue;
    if (!c.geometry && c.children.length === 0) continue;
    box.expandByObject(c);
    counted++;
  }
  if (!counted || box.isEmpty()) box.setFromObject(info.obj);
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3()).length();
  const dist = THREE.MathUtils.clamp(size * 0.85, 3.2, 9.5);

  if (center.distanceTo(player.pos) > 3.2) {
    player.focusOn(center, dist);
  }

  ui.showInfo(id);
  ui.el.infoAnim.style.display =
    (hasSpin(info.obj) || id === "paperVat" || id === "paperPress") ? "block" : "none";
  audio.chime(880 + Math.random() * 120, 0.18, 0.06);
  markFound(id);
}

player.onTap = (e) => {
  const hit = pick(e.clientX, e.clientY);
  if (!hit) {
    ui.hideInfo();
    player.releaseFocus();
    return;
  }
  select(hit.id);
};

/* ---------- مأموریت‌ها ---------- */
function renderProgress() {
  ui.setBadges(badges, missions.length);
  ui.renderMissions(missions, { list: centers, visited });
}

function markFound(id) {
  let changed = false;
  for (const m of missions) {
    if (m.objects.includes(id) && !m.found.has(id)) {
      m.found.add(id);
      changed = true;
      if (m.found.size === m.objects.length) {
        badges++;
        audio.badge();
        ui.toast("نشان گرفتی!", `${m.reward} — ${m.title}`);
        setTimeout(() => checkReady(), 2600);
      }
    }
  }
  if (changed) renderProgress();
}

function checkReady() {
  const allBadges = missions.every((m) => m.found.size >= m.objects.length);
  const allCenters = visited.size >= centers.length;
  if (allBadges && allCenters && !quizReady && !passed) {
    quizReady = true;
    ui.toast("همه نشان‌ها جمع شد", "برای آزمون پایانی، با حکیم دانا حرف بزن.", 3400);
    setTimeout(() => ui.showDialogue(GUIDE_LINES.quiz, openQuiz), 3600);
  }
}

/* ---------- گفت‌وگو با راهنما ---------- */
function guideTalk() {
  if (passed) {
    ui.showDialogue(GUIDE_LINES.done, () => ui.toast("شهروند افتخاری شهر دانش", "سفر تو کامل شد."));
    return;
  }
  if (quizReady) {
    ui.showDialogue(GUIDE_LINES.quiz, openQuiz);
    return;
  }
  const next = missions.find((m) => m.found.size < m.objects.length);
  if (!next) {
    ui.showDialogue(GUIDE_LINES.almost, focusNextCenter);
    return;
  }
  const missing = next.objects.find((o) => !next.found.has(o)) || next.objects[0];
  const title = OBJECTS[missing]?.title || "";
  ui.showDialogue(
    `مأموریت «${next.title}»: ${next.task}\nنشانه‌ای که هنوز ندیده‌ای: ${title}. روی آن درخشان کلیک کن.`,
    () => flyToObject(missing)
  );
}

function focusNextCenter() {
  const c = centers.find((x) => !visited.has(x.id));
  if (c) goToPlace(c.x + 6, c.z + 12, c.x, c.z);
}

function flyToObject(id) {
  const info = world.interactiveMap[id];
  if (!info) return;
  const p = new THREE.Vector3();
  info.root.getWorldPosition(p);
  goToPlace(p.x + 6, p.z + 6, p.x, p.z);
  ui.hint(`به سمت «${OBJECTS[id]?.title}» رفتیم`, 3200);
}

/* ---------- جابه‌جایی سریع ---------- */
function goToPlace(x, z, lookX, lookZ) {
  let px = x, pz = z;
  if (!player.free(px, pz)) {
    let ok = false;
    for (let r = 2; r <= 26 && !ok; r += 2) {
      for (let a = 0; a < 12 && !ok; a++) {
        const ang = (a / 12) * Math.PI * 2;
        const tx = x + Math.cos(ang) * r, tz = z + Math.sin(ang) * r;
        if (player.free(tx, tz)) { px = tx; pz = tz; ok = true; }
      }
    }
  }
  player.pos.set(px, 0, pz);
  player.vel.set(0, 0);
  player.releaseFocus();
  player.distTarget = 9;
  if (lookX !== undefined) {
    player.yaw = Math.atan2(-(lookX - px), -(lookZ - pz));
  }
  player.target.set(px, 1.5, pz);
  player.camPos.set(
    px + Math.sin(player.yaw) * 9,
    4,
    pz + Math.cos(player.yaw) * 9
  );
  ui.hint("رسیدی!", 1400);
}

ui.onFocus = (L) => {
  const entry = L.entry || { x: L.x, z: L.z + 10 };
  goToPlace(entry.x, entry.z, L.x, L.z);
};
ui.onLabelPick = (what) => { if (what === "guide") guideTalk(); };

/* ---------- انیمیشن اشیا ---------- */
function playAnim(id) {
  const info = world.interactiveMap[id];
  if (!info) return;
  let fn = null;
  info.obj.traverse((c) => { if (typeof c.userData.spin === "function") fn = c.userData.spin; });
  if (fn) spins.push({ fn, t: 0, dur: 4.2 });
  if (id === "paperVat" || id === "paperPress") {
    world.paperBoost = 7;
    ui.hint("چرخ و پرس کاغذ به کار افتاد", 2600);
  }
  audio.chime(520, 0.3, 0.05);
}

ui.el.infoAnim.onclick = () => { if (currentId) playAnim(currentId); };

/* ---------- آزمون پایانی ---------- */
function openQuiz() {
  const body = ui.showModal(`
    <h2>آزمون پایانی</h2>
    <p>${QUIZ.question}</p>
    <div class="quiz" id="quizOpts">
      ${QUIZ.options.map((o, i) => `
        <label data-i="${i}"><input type="checkbox" value="${i}"><span>${o.text}</span></label>`).join("")}
    </div>
    <button class="cta" id="quizSubmit">ثبت پاسخ</button>
  `);

  body.querySelectorAll("#quizOpts label").forEach((l) => {
    const cb = l.querySelector("input");
    cb.addEventListener("change", () => l.classList.toggle("checked", cb.checked));
  });

  body.querySelector("#quizSubmit").onclick = () => {
    const chosen = [...body.querySelectorAll("#quizOpts input")].map((c) => c.checked);
    let ok = true;
    QUIZ.options.forEach((o, i) => {
      const label = body.querySelector(`label[data-i="${i}"]`);
      label.classList.remove("checked");
      if (o.correct === chosen[i]) {
        if (o.correct) label.classList.add("right");
      } else {
        label.classList.add("wrong");
        ok = false;
      }
    });
    if (ok) {
      passed = true;
      audio.badge();
      setTimeout(win, 620);
    } else {
      ui.toast("دوباره تلاش کن", "شش عامل گسترش علوم را با دقت انتخاب کن.", 2200);
    }
  };
}

function win() {
  ui.showModal(`
    <h2>سفر تو کامل شد!</h2>
    <p>پژوهشگر جوان، تو همه‌ی نشان‌های دانش را گرفتی و از مسجد جامع، دارالترجمه، کاخ، بازار، کارگاه کاغذ و رصدخانه دیدن کردی.</p>
    <h3>شش عامل گسترش علوم و فنون</h3>
    <ul>
      <li>آموزه‌های دین اسلام و دعوت به اندیشه و علم‌آموزی</li>
      <li>نیازهای تازه‌ی جوامع مسلمان (قبله‌یابی، تقویم، دریانوردی)</li>
      <li>ترجمه‌ی آثار یونانی، پهلوی و هندی در مراکز ترجمه</li>
      <li>حمایت فرمانروایان از دانشمندان و ساختن مدرسه و کتابخانه</li>
      <li>تجارت زمینی و دریایی و انتقال دانش همراه کالا</li>
      <li>کاغذسازی، ارزان شدن کتابت و رونق کتابفروشی‌ها</li>
    </ul>
    <p class="lead">مراکزی که دیدی: جندی‌شاپور، نظامیه، رصدخانه و بیمارستان.</p>
    <button class="cta" id="winClose">بازگشت به شهر</button>
  `);
  document.getElementById("winClose").onclick = () => ui.hideModal();
}

/* ---------- بررسی ورود به مراکز علمی ---------- */
function checkCenters(dt) {
  centerTimer += dt;
  if (centerTimer < 0.35) return;
  centerTimer = 0;
  for (const c of centers) {
    if (visited.has(c.id)) continue;
    const dx = player.pos.x - c.x, dz = player.pos.z - c.z;
    if (dx * dx + dz * dz < (c.r || 14) ** 2) {
      visited.add(c.id);
      audio.chime(620, 0.25, 0.05);
      ui.toast("بازدید ثبت شد", `مرکز علمی: ${c.title}`);
      renderProgress();
      checkReady();
    }
  }
}

/* ---------- سقف‌ها ---------- */
function updateRoofs() {
  for (const r of world.roofs) {
    const inside = player.pos.x > r.x1 - 1.2 && player.pos.x < r.x2 + 1.2 &&
      player.pos.z > r.z1 - 1.2 && player.pos.z < r.z2 + 1.2;
    if (r.mesh.visible === inside) r.mesh.visible = !inside;
  }
}

/* ---------- جوی‌استیک لمسی ---------- */
const joyEl = document.getElementById("joystick");
const stick = document.getElementById("stick");
if (isTouch) joyEl.classList.add("on");

let joyId = null;
function joyMove(e) {
  const r = joyEl.getBoundingClientRect();
  let dx = e.clientX - (r.left + r.width / 2);
  let dy = e.clientY - (r.top + r.height / 2);
  const max = r.width * 0.37;
  const d = Math.hypot(dx, dy) || 1;
  const k = Math.min(1, max / d);
  dx *= k;
  dy *= k;
  stick.style.transform = `translate(${dx}px, ${dy}px)`;
  player.joy.x = dx / max;
  player.joy.y = -dy / max;
  player.joy.active = true;
}
joyEl.addEventListener("pointerdown", (e) => {
  joyId = e.pointerId;
  joyEl.setPointerCapture?.(e.pointerId);
  joyMove(e);
});
joyEl.addEventListener("pointermove", (e) => { if (e.pointerId === joyId) joyMove(e); });
const joyEnd = (e) => {
  if (e.pointerId !== joyId) return;
  joyId = null;
  player.joy.active = false;
  player.joy.x = 0;
  player.joy.y = 0;
  stick.style.transform = "";
};
joyEl.addEventListener("pointerup", joyEnd);
joyEl.addEventListener("pointercancel", joyEnd);

/* ---------- دکمه‌ها ---------- */
document.getElementById("btnHelp").onclick = () => {
  ui.showModal(`
    <h2>راهنمای سفر</h2>
    <ul>
      <li><b>حرکت:</b> <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> یا کلیدهای جهت‌نما — با <kbd>Shift</kbd> سریع‌تر.</li>
      <li><b>چرخش ۳۶۰ درجه:</b> کشیدن با ماوس یا انگشت روی صفحه.</li>
      <li><b>زوم:</b> چرخ ماوس یا دو انگشت روی صفحه.</li>
      <li><b>بررسی اشیا:</b> روی هر شیء درخشان کلیک کن تا دوربین نزدیک شود و اطلاعات فارسی باز شود.</li>
      <li><b>رفتن سریع:</b> روی نام ساختمان‌ها در بالای شهر بزن تا به آنجا بروی.</li>
      <li><b>مأموریت‌ها:</b> با دکمه‌ی «مأموریت‌ها» پیشرفت خود را ببین.</li>
      <li><b>حکیم دانا:</b> روی او یا برچسبش بزن تا راهنمایی بگیرد.</li>
    </ul>
    <p>هدف: شش نشان دانش بگیر و از چهار مرکز علمی بازدید کن.</p>
  `);
};

const btnSound = document.getElementById("btnSound");
btnSound.onclick = () => {
  const on = audio.toggle();
  btnSound.setAttribute("aria-pressed", String(on));
};

document.getElementById("btnStart").onclick = () => {
  document.getElementById("loading").classList.remove("show");
  audio.start();
  player.enabled = true;
  setTimeout(() => {
    ui.showDialogue(GUIDE_LINES.start, guideTalk);
  }, 900);
  setTimeout(() => ui.hint(isTouch ? "اهرم پایین-چپ برای حرکت، کشیدن انگشت برای چرخش" : "برای حرکت W A S D — برای چرخش، ماوس را بکش", 6000), 1600);
};

document.getElementById("loadNote").textContent = "شهر آماده است — دکمه‌ی شروع را بزن.";

/* ---------- اندازه‌ی صفحه ---------- */
window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

/* ---------- حلقه‌ی اصلی ---------- */
const clock = new THREE.Clock();
let time = 0;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, clock.getDelta());
  time += dt;

  player.update(dt);

  for (let i = world.animated.length - 1; i >= 0; i--) {
    const a = world.animated[i];
    if (a && a.userData && typeof a.userData.tick === "function") a.userData.tick(time, dt);
  }

  for (let i = spins.length - 1; i >= 0; i--) {
    const s = spins[i];
    s.t += dt;
    s.fn(dt);
    if (s.t > s.dur) spins.splice(i, 1);
  }

  if (world.paperBoost > 0) {
    world.paperBoost -= dt;
    if (world.paperBoost < 0) world.paperBoost = 0;
  }

  updateRoofs();
  checkCenters(dt);
  ui.updateLabels(camera, player.pos);
  ui.drawMap(player.pos, player.yaw, time);

  // خورشید همراه ناحیه‌ی بازیکن تا سایه‌ها همیشه دقیق باشند
  sun.position.set(player.pos.x + 70, 105, player.pos.z + 55);
  sun.target.position.set(player.pos.x, 0, player.pos.z);
  sun.target.updateMatrixWorld();

  renderer.render(scene, camera);
}

animate();
