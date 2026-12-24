// Alle geluid wordt live opgewekt (geen audiobestanden) en blijft bewust zacht.
export class Geluid {
  constructor() { this.on = true; }
  init() {
    if (this.ctx) { this.ctx.resume?.().catch?.(() => {}); return; }
    try {
      const c = this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.master = c.createGain(); this.master.gain.value = this.on ? 1 : 0; this.master.connect(c.destination);
      const len = c.sampleRate * 6, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
      let b = 0; for (let i = 0; i < len; i++) { b = (b + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = b * 3.2; }
      const f = 9000; for (let i = 0; i < f; i++) d[i] = d[i] * (i / f) + d[len - f + i] * (1 - i / f);
      const s = c.createBufferSource(); s.buffer = buf; s.loop = true; s.loopEnd = (len - f) / c.sampleRate;
      const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = this.toon || 520; bp.Q.value = .5; this.bp = bp;
      this.river = c.createGain(); this.river.gain.value = 0; s.connect(bp).connect(this.river).connect(this.master); s.start();
    } catch { this.ctx = null; }
  }
  set(on) { this.on = on; if (this.ctx) this.master.gain.setTargetAtTime(on ? 1 : 0, this.ctx.currentTime, .15); }
  sfeer(hz) { this.toon = hz; if (this.ctx) this.bp.frequency.setTargetAtTime(hz, this.ctx.currentTime, .5); }
  flow(on) { if (this.ctx) this.river.gain.setTargetAtTime(on ? .1 : 0, this.ctx.currentTime, 1.2); }
  tone(f0, f1, dur, vol, at = 0, type = 'sine') {
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime + at, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur * .5);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g).connect(this.master); o.start(t); o.stop(t + dur + .05);
  }
  plop() { this.tone(260, 620, .22, .1); this.tone(420, 900, .16, .04, .07); }
  bijna() { [523, 659].forEach((f, i) => this.tone(f, f, 1.4, .06, i * .3)); }
  klaar() { [392, 523, 659, 784, 659, 784, 1046].forEach((f, i) => { this.tone(f, f, 1.8, .08, i * .26); this.tone(f * 2, f * 2, .9, .02, i * .26); }); }
}
