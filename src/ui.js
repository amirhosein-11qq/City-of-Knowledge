/* ============================================================
   رابط کاربری: پنل‌ها، مأموریت‌ها، برچسب‌های شناور، نقشه
   ============================================================ */
import * as THREE from "../vendor/three.module.js";
import { OBJECTS, ZONES } from "./content.js";

export const fa = (n) => String(n).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[d]);

const $ = (id) => document.getElementById(id);

export class UI {
  constructor(opts = {}) {
    this.world = opts.world;
    this.onFocus = opts.onFocus || (() => {});
    this.onLabelPick = opts.onLabelPick || (() => {});

    this.el = {
      hint: $("hint"),
      missionPanel: $("missionPanel"),
      missionList: $("missionList"),
      centerList: $("centerList"),
      badgeRow: $("badgeRow"),
      badgeText: $("badgeText"),
      infoPanel: $("infoPanel"),
      infoTag: $("infoTag"),
      infoTitle: $("infoTitle"),
      infoDesc: $("infoDesc"),
      infoUse: $("infoUse"),
      infoAnim: $("infoAnim"),
      dialogue: $("dialogue"),
      dialogueText: $("dialogueText"),
      dialogueGo: $("dialogueGo"),
      dialogueClose: $("dialogueClose"),
      toast: $("toast"),
      modal: $("modal"),
      modalBody: $("modalBody"),
      labels: $("labels"),
      map: $("mapCanvas")
    };

    this._labels = [];
    this._buildLabels();
    this._toastTimer = 0;
    this._mapTick = 0;

    this.el.infoPanel.querySelector("#infoClose").onclick = () => this.hideInfo();
    $("missionClose").onclick = () => this.el.missionPanel.classList.add("hidden");
    $("btnMissions").onclick = () => this.el.missionPanel.classList.toggle("hidden");
    $("modalClose").onclick = () => this.hideModal();
    this.el.modal.addEventListener("click", (e) => { if (e.target === this.el.modal) this.hideModal(); });

    this.mapCtx = this.el.map.getContext("2d");
  }

  /* ---------- برچسب‌های شناور ---------- */
  _buildLabels() {
    for (const L of this.world.labels) {
      const d = document.createElement("div");
      d.className = "label " + (L.kind || "zone");
      d.textContent = L.text;
      d.onclick = (e) => {
        e.stopPropagation();
        this.onFocus(L);
      };
      this.el.labels.appendChild(d);
      this._labels.push({ el: d, data: L, v: new THREE.Vector3(L.x, L.y, L.z) });
    }
    // برچسب راهنما
    if (this.world.guide) {
      const d = document.createElement("div");
      d.className = "label guide";
      d.textContent = "حکیم دانا — با من حرف بزن";
      d.onclick = (e) => {
        e.stopPropagation();
        this.onLabelPick("guide");
      };
      this.el.labels.appendChild(d);
      this._labels.push({ el: d, data: { y: 2.6 }, v: this.world.guide.pos.clone() });
    }
  }

  updateLabels(camera, playerPos) {
    const w = window.innerWidth, h = window.innerHeight;
    for (const L of this._labels) {
      const v = L.v.clone();
      v.y = L.data.y;
      const dist = playerPos.distanceTo(v);
      const maxD = L.data.kind === "building" ? 120 : 95;
      if (dist > maxD) { L.el.style.display = "none"; continue; }
      const p = v.clone().project(camera);
      if (p.z > 1 || p.z < -1) { L.el.style.display = "none"; continue; }
      const x = (p.x * 0.5 + 0.5) * w;
      const y = (-p.y * 0.5 + 0.5) * h;
      if (x < -80 || x > w + 80 || y < -40 || y > h + 40) { L.el.style.display = "none"; continue; }
      L.el.style.display = "block";
      L.el.style.left = x + "px";
      L.el.style.top = y + "px";
      const fade = THREE.MathUtils.clamp((maxD - dist) / 26, 0, 1);
      L.el.style.opacity = String(fade);
      const s = THREE.MathUtils.clamp(1.12 - dist / 220, 0.78, 1.05);
      L.el.style.transform = `translate(-50%,-50%) scale(${s.toFixed(2)})`;
    }
  }

  /* ---------- نشان‌ها و مأموریت‌ها ---------- */
  setBadges(count, total) {
    this.el.badgeText.textContent = `${fa(count)} از ${fa(total)} نشان`;
    if (this.el.badgeRow.children.length !== total) {
      this.el.badgeRow.innerHTML = "";
      for (let i = 0; i < total; i++) {
        const d = document.createElement("div");
        d.className = "badge-pip";
        this.el.badgeRow.appendChild(d);
      }
    }
    [...this.el.badgeRow.children].forEach((c, i) => c.classList.toggle("on", i < count));
  }

  renderMissions(missions, centers) {
    const ul = this.el.missionList;
    ul.innerHTML = "";
    for (const m of missions) {
      const done = m.found.size >= m.objects.length;
      const li = document.createElement("li");
      li.className = "mission" + (done ? " done" : "");
      const items = m.objects.map((id) => {
        const o = OBJECTS[id];
        return `<li class="${m.found.has(id) ? "done" : ""}">${o ? o.title : id}</li>`;
      }).join("");
      li.innerHTML = `
        <div class="m-top">
          <span class="m-title">${m.title}</span>
        </div>
        <div class="m-zone">${done ? "✔ کامل شد" : m.task}</div>
        <div class="m-bar"><i style="width:${(m.found.size / m.objects.length) * 100}%"></i></div>
        <ul class="m-items">${items}</ul>`;
      ul.appendChild(li);
    }
    const cl = this.el.centerList;
    cl.innerHTML = "";
    for (const c of centers.list) {
      const d = document.createElement("div");
      d.className = "center-chip" + (centers.visited.has(c.id) ? " on" : "");
      d.textContent = c.title;
      cl.appendChild(d);
    }
  }

  /* ---------- پنجره اطلاعات ---------- */
  showInfo(id, canAnimate) {
    const o = OBJECTS[id];
    if (!o) return;
    this.el.infoTag.textContent = o.tag || ZONES[o.zone]?.title || "";
    this.el.infoTitle.textContent = o.title;
    this.el.infoDesc.textContent = o.desc;
    this.el.infoUse.textContent = o.use;
    if (canAnimate !== undefined) {
      this.el.infoAnim.style.display = canAnimate ? "block" : "none";
    }
    this.el.infoPanel.classList.add("open");
  }

  hideInfo() {
    this.el.infoPanel.classList.remove("open");
  }

  /* ---------- گفت‌وگو ---------- */
  showDialogue(text, onGo) {
    this.el.dialogueText.textContent = text;
    this.el.dialogue.classList.add("open");
    this.el.dialogueGo.onclick = () => {
      this.hideDialogue();
      onGo && onGo();
    };
    this.el.dialogueClose.onclick = () => this.hideDialogue();
  }

  hideDialogue() {
    this.el.dialogue.classList.remove("open");
  }

  /* ---------- پیام کوتاه ---------- */
  toast(title, text = "", ms = 2600) {
    this.el.toast.innerHTML = `<b>${title}</b>${text ? `<span>${text}</span>` : ""}`;
    this.el.toast.classList.add("show");
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => this.el.toast.classList.remove("show"), ms);
  }

  hint(text, ms = 5000) {
    this.el.hint.textContent = text;
    this.el.hint.classList.add("show");
    clearTimeout(this._hintTimer);
    this._hintTimer = setTimeout(() => this.el.hint.classList.remove("show"), ms);
  }

  /* ---------- پنجره بزرگ ---------- */
  showModal(html) {
    this.el.modalBody.innerHTML = html;
    this.el.modal.classList.add("show");
    return this.el.modalBody;
  }

  hideModal() {
    this.el.modal.classList.remove("show");
  }

  /* ---------- نقشه ---------- */
  drawMap(player, yaw, time) {
    if (time - this._mapTick < 0.09) return;
    this._mapTick = time;
    const c = this.mapCtx;
    const S = this.el.map.width;
    const ext = 78;                    // نیم‌عرض نقشه
    const k = S / (ext * 2);
    const X = (x) => (x + ext) * k;
    const Z = (z) => (z + ext) * k;

    c.clearRect(0, 0, S, S);
    c.fillStyle = "#241a12";
    c.fillRect(0, 0, S, S);

    // دریا
    c.fillStyle = "#1b5560";
    c.fillRect(X(70), 0, S - X(70), S);

    // خیابان‌ها
    c.fillStyle = "rgba(220,200,160,.13)";
    c.fillRect(X(-7.5), 0, 15 * k, S);
    c.fillRect(X(-6), Z(-4), 80 * k, 12 * k);
    c.beginPath();
    c.arc(X(0), Z(0), 17 * k, 0, Math.PI * 2);
    c.fill();

    // ساختمان‌ها
    for (const L of this.world.labels) {
      if (!L.w || !L.d) continue;
      const x1 = X(L.x - L.w / 2), z1 = Z(L.z - L.d / 2);
      c.fillStyle = L.kind === "observatory" ? "rgba(217,178,95,.55)" : "rgba(217,178,95,.34)";
      c.fillRect(x1, z1, L.w * k, L.d * k);
      c.strokeStyle = "rgba(255,235,190,.45)";
      c.lineWidth = 1;
      c.strokeRect(x1, z1, L.w * k, L.d * k);
    }

    // دیوار شهر
    c.strokeStyle = "rgba(180,120,80,.75)";
    c.lineWidth = 2;
    c.strokeRect(X(-68), Z(-68), 136 * k, 136 * k);

    // بازیکن
    const px = X(player.x), pz = Z(player.z);
    c.save();
    c.translate(px, pz);
    c.rotate(-yaw);
    c.fillStyle = "#7ef0e2";
    c.beginPath();
    c.moveTo(0, -7);
    c.lineTo(5, 6);
    c.lineTo(0, 3);
    c.lineTo(-5, 6);
    c.closePath();
    c.fill();
    c.restore();

    c.beginPath();
    c.arc(px, pz, 3.2, 0, Math.PI * 2);
    c.fillStyle = "#eafffb";
    c.fill();
  }
}
