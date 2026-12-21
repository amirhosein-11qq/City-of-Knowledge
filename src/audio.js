/* ============================================================
   صداهای محیطی — همه با Web Audio ساخته می‌شوند (بدون فایل صوتی)
   ============================================================ */
export class Ambience {
  constructor() {
    this.ctx = null;
    this.on = true;
    this.master = null;
    this.started = false;
  }

  start() {
    if (this.started) {
      this.ctx && this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.on ? 0.5 : 0;
      this.master.connect(this.ctx.destination);
      this.started = true;
      this._build();
      this._birds();
    } catch (e) {
      this.ctx = null;
    }
  }

  _noise(seconds = 4) {
    const ctx = this.ctx;
    const n = ctx.sampleRate * seconds;
    const buf = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < n; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      d[i] = last * 3.2;
    }
    return buf;
  }

  _build() {
    const ctx = this.ctx;

    // باد / همهمه‌ی شهر
    const wind = ctx.createBufferSource();
    wind.buffer = this._noise(6);
    wind.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 620;
    const wg = ctx.createGain();
    wg.gain.value = 0.055;
    wind.connect(lp).connect(wg).connect(this.master);
    wind.start();

    // لایه‌ی همهمه‌ی بازار
    const murmur = ctx.createBufferSource();
    murmur.buffer = this._noise(5);
    murmur.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 480;
    bp.Q.value = 0.9;
    const mg = ctx.createGain();
    mg.gain.value = 0.03;
    murmur.connect(bp).connect(mg).connect(this.master);
    murmur.start();

    // موج دریا در شرق
    const sea = ctx.createBufferSource();
    sea.buffer = this._noise(7);
    sea.loop = true;
    const slp = ctx.createBiquadFilter();
    slp.type = "lowpass";
    slp.frequency.value = 340;
    const sg = ctx.createGain();
    sg.gain.value = 0.02;
    sea.connect(slp).connect(sg).connect(this.master);
    sea.start();

    // تنفس آرام صدا
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.018;
    lfo.connect(lfoGain).connect(sg.gain);
    lfo.start();
  }

  _chirp() {
    if (!this.ctx || !this.on) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    const f = 1500 + Math.random() * 1400;
    osc.frequency.setValueAtTime(f, t);
    osc.frequency.exponentialRampToValueAtTime(f * 1.55, t + 0.06);
    osc.frequency.exponentialRampToValueAtTime(f * 0.85, t + 0.14);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.035, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
    osc.connect(g).connect(this.master);
    osc.start(t);
    osc.stop(t + 0.22);
  }

  _birds() {
    const loop = () => {
      if (this.on) {
        this._chirp();
        if (Math.random() > 0.6) setTimeout(() => this._chirp(), 130);
      }
      setTimeout(loop, 2600 + Math.random() * 5200);
    };
    setTimeout(loop, 1500);
  }

  chime(freq = 780, dur = 0.25, vol = 0.08) {
    if (!this.ctx || !this.on) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "triangle";
    o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.master);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  badge() {
    if (!this.ctx || !this.on) return;
    [660, 880, 1180].forEach((f, i) => setTimeout(() => this.chime(f, 0.4, 0.1), i * 110));
  }

  toggle() {
    this.on = !this.on;
    if (this.master) {
      this.master.gain.linearRampToValueAtTime(this.on ? 0.5 : 0, this.ctx.currentTime + 0.2);
    }
    return this.on;
  }
}
