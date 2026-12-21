/* ============================================================
   کنترل بازیکن: حرکت آزاد، چرخش ۳۶۰ درجه، زوم نرم، برخورد با دیوار
   ============================================================ */
import * as THREE from "../vendor/three.module.js";

const WALK = 6.2;
const RUN = 10.5;
const RADIUS = 0.48;

export class Player {
  constructor(camera, dom, world) {
    this.camera = camera;
    this.dom = dom;
    this.world = world;

    this.pos = world.spawn.clone();
    this.vel = new THREE.Vector2();
    this.yaw = 0;
    this.pitch = 0.24;
    this.dist = 8.5;
    this.distTarget = 8.5;

    this.target = new THREE.Vector3(this.pos.x, 1.55, this.pos.z);
    this.camPos = new THREE.Vector3();
    this.focus = null;

    this.keys = new Set();
    this.joy = { x: 0, y: 0, active: false };
    this.touch = !matchMedia("(pointer: coarse)").matches ? false : true;

    this.pointers = new Map();
    this.dragging = false;
    this.pinchStart = 0;
    this.pinchDist = 0;
    this.moved = 0;
    this.baseY = 0;
    this.bob = 0;
    this.enabled = true;
    this.onTap = null;

    this._bind();
  }

  /* ---------- ورودی ---------- */
  _bind() {
    const d = this.dom;

    this._pd = (e) => {
      if (!this.enabled) return;
      d.setPointerCapture?.(e.pointerId);
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      this.moved = 0;
      if (this.pointers.size === 2) {
        const [a, b] = [...this.pointers.values()];
        this.pinchStart = Math.hypot(a.x - b.x, a.y - b.y);
        this.pinchDist = this.distTarget;
      }
    };

    this._pm = (e) => {
      if (!this.enabled) return;
      const p = this.pointers.get(e.pointerId);
      if (!p) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y;
      p.x = e.clientX; p.y = e.clientY;
      this.moved += Math.abs(dx) + Math.abs(dy);

      if (this.pointers.size === 2) {
        const [a, b] = [...this.pointers.values()];
        const d2 = Math.hypot(a.x - b.x, a.y - b.y);
        if (this.pinchStart > 0) {
          this.distTarget = THREE.MathUtils.clamp(this.pinchDist * (this.pinchStart / Math.max(1, d2)), 1.8, 46);
        }
        return;
      }

      this.yaw -= dx * 0.0052;
      this.pitch = THREE.MathUtils.clamp(this.pitch + dy * 0.004, -0.32, 1.32);
      if (this.focus) this._releaseFocus();
    };

    this._pu = (e) => {
      const wasTap = this.moved < 8 && this.pointers.size === 1;
      this.pointers.delete(e.pointerId);
      if (this.pointers.size < 2) this.pinchStart = 0;
      if (wasTap && this.onTap) this.onTap(e);
    };

    d.addEventListener("pointerdown", this._pd);
    d.addEventListener("pointermove", this._pm);
    d.addEventListener("pointerup", this._pu);
    d.addEventListener("pointercancel", this._pu);

    this._wheel = (e) => {
      if (!this.enabled) return;
      e.preventDefault();
      const k = Math.exp(e.deltaY * 0.0014);
      this.distTarget = THREE.MathUtils.clamp(this.distTarget * k, 1.8, 46);
    };
    d.addEventListener("wheel", this._wheel, { passive: false });

    this._kd = (e) => {
      const k = e.key.toLowerCase();
      if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright", "shift", " "].includes(k)) {
        e.preventDefault();
        this.keys.add(k);
      }
    };
    this._ku = (e) => this.keys.delete(e.key.toLowerCase());
    window.addEventListener("keydown", this._kd);
    window.addEventListener("keyup", this._ku);
  }

  dispose() {
    const d = this.dom;
    d.removeEventListener("pointerdown", this._pd);
    d.removeEventListener("pointermove", this._pm);
    d.removeEventListener("pointerup", this._pu);
    d.removeEventListener("pointercancel", this._pu);
    d.removeEventListener("wheel", this._wheel);
    window.removeEventListener("keydown", this._kd);
    window.removeEventListener("keyup", this._ku);
  }

  /* ---------- موانع ---------- */
  free(x, z) {
    const r = RADIUS;
    for (const c of this.world.colliders) {
      if (x > c.x1 - r && x < c.x2 + r && z > c.z1 - r && z < c.z2 + r) return false;
    }
    return true;
  }

  _rayWall(ox, oz, dx, dz, maxT) {
    let best = maxT;
    for (const c of this.world.colliders) {
      let tmin = 0, tmax = maxT;
      if (Math.abs(dx) < 1e-6) {
        if (ox < c.x1 || ox > c.x2) continue;
      } else {
        let t1 = (c.x1 - ox) / dx, t2 = (c.x2 - ox) / dx;
        if (t1 > t2) [t1, t2] = [t2, t1];
        tmin = Math.max(tmin, t1);
        tmax = Math.min(tmax, t2);
        if (tmin > tmax) continue;
      }
      if (Math.abs(dz) < 1e-6) {
        if (oz < c.z1 || oz > c.z2) continue;
      } else {
        let t1 = (c.z1 - oz) / dz, t2 = (c.z2 - oz) / dz;
        if (t1 > t2) [t1, t2] = [t2, t1];
        tmin = Math.max(tmin, t1);
        tmax = Math.min(tmax, t2);
        if (tmin > tmax) continue;
      }
      if (tmin >= 0 && tmin < best) best = tmin;
    }
    return best;
  }

  /* ---------- تمرکز روی یک شیء ---------- */
  focusOn(point, distance = 4.6) {
    this.focus = { pos: point.clone(), dist: distance };
    this.distTarget = distance;
  }

  _releaseFocus() {
    this.focus = null;
    this.distTarget = Math.max(6, this.dist);
  }

  releaseFocus() {
    if (this.focus) this._releaseFocus();
  }

  /* ---------- به‌روزرسانی ---------- */
  update(dt) {
    const keys = this.keys;
    let mx = 0, mz = 0;
    if (this.enabled) {
      if (keys.has("w") || keys.has("arrowup")) mz += 1;
      if (keys.has("s") || keys.has("arrowdown")) mz -= 1;
      if (keys.has("d") || keys.has("arrowright")) mx += 1;
      if (keys.has("a") || keys.has("arrowleft")) mx -= 1;
      if (this.joy.active) { mx += this.joy.x; mz += this.joy.y; }
    }

    const speed = (keys.has("shift") ? RUN : WALK);
    const mag = Math.hypot(mx, mz);
    if (mag > 1) { mx /= mag; mz /= mag; }

    if (mag > 0.02 && this.focus) this._releaseFocus();

    // جهت‌ها بر اساس چرخش دوربین
    const fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw);
    const rx = Math.cos(this.yaw), rz = -Math.sin(this.yaw);
    const vx = (fx * mz + rx * mx) * speed;
    const vz = (fz * mz + rz * mx) * speed;

    this.vel.x += (vx - this.vel.x) * Math.min(1, dt * 12);
    this.vel.y += (vz - this.vel.y) * Math.min(1, dt * 12);

    const nx = this.pos.x + this.vel.x * dt;
    const nz = this.pos.z + this.vel.y * dt;

    if (this.free(nx, this.pos.z)) this.pos.x = nx; else this.vel.x *= 0.2;
    if (this.free(this.pos.x, nz)) this.pos.z = nz; else this.vel.y *= 0.2;

    // محدوده شهر
    this.pos.x = THREE.MathUtils.clamp(this.pos.x, -74, 84);
    this.pos.z = THREE.MathUtils.clamp(this.pos.z, -74, 74);

    // ارتفاع سکوها
    let py = 0;
    for (const p of this.world.platforms) {
      if (this.pos.x > p.x1 && this.pos.x < p.x2 && this.pos.z > p.z1 && this.pos.z < p.z2) {
        py = Math.max(py, p.y);
      }
    }
    this.baseY += (py - this.baseY) * Math.min(1, dt * 8);

    // سرعت نرم
    const sp = Math.hypot(this.vel.x, this.vel.y);
    this.bob += dt * sp * 1.6;

    // نقطه هدف دوربین
    const wantX = this.focus ? this.focus.pos.x : this.pos.x;
    const wantY = this.focus ? this.focus.pos.y : this.baseY + 1.5 + Math.sin(this.bob) * 0.035;
    const wantZ = this.focus ? this.focus.pos.z : this.pos.z;
    const k = Math.min(1, dt * 7);
    this.target.x += (wantX - this.target.x) * k;
    this.target.y += (wantY - this.target.y) * k;
    this.target.z += (wantZ - this.target.z) * k;

    // زوم نرم
    this.dist += (this.distTarget - this.dist) * Math.min(1, dt * 6);

    // دوربین
    const cp = Math.cos(this.pitch), sp2 = Math.sin(this.pitch);
    let dist = this.dist;

    // مانع دیوار
    if (sp2 < 0.72) {
      const hl = dist * cp;
      const dirx = Math.sin(this.yaw), dirz = Math.cos(this.yaw);
      const hit = this._rayWall(this.target.x, this.target.z, dirx, dirz, hl + 0.4);
      if (hit < hl) dist = Math.max(1.1, (hit - 0.25) / Math.max(0.25, cp));
    }

    const desired = new THREE.Vector3(
      this.target.x + Math.sin(this.yaw) * cp * dist,
      this.target.y + sp2 * dist,
      this.target.z + Math.cos(this.yaw) * cp * dist
    );
    desired.y = Math.max(desired.y, this.baseY + 0.45);

    if (this.camPos.lengthSq() === 0) this.camPos.copy(desired);
    this.camPos.lerp(desired, Math.min(1, dt * 14));

    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.target);
  }

  /** جهت نگاه برای پرتاب پرتو */
  get forward() {
    return new THREE.Vector3(
      -Math.sin(this.yaw) * Math.cos(this.pitch),
      -Math.sin(this.pitch),
      -Math.cos(this.yaw) * Math.cos(this.pitch)
    ).normalize();
  }
}
