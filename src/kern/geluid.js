// Rustige achtergrondmuziek, live opgewekt: trage warme akkoorden en af en toe een zachte toon.
// Geen ruis en geen effecten die de aandacht trekken. Staat standaard uit.
const hz = n => 440 * 2 ** ((n - 69) / 12);

// akkoorden en tonen als midi-noten; elke = gemiddelde seconden tussen twee losse tonen
export const SFEER = {
  weide: { akkoorden: [[48, 55, 64, 67], [45, 52, 60, 64], [41, 53, 60, 69], [43, 55, 62, 67]], tonen: [72, 74, 76, 79, 81, 84], duur: 14, elke: 5, helder: 900, toon: .05 },
  ballon: { akkoorden: [[50, 57, 66, 69], [47, 54, 62, 69], [43, 55, 62, 71], [45, 57, 64, 69]], tonen: [69, 71, 74, 76, 78, 81], duur: 16, elke: 7, helder: 750, toon: .042 },
  zonnebloem: { akkoorden: [[48, 55, 64, 67], [45, 52, 60, 67], [41, 53, 60, 65], [43, 50, 59, 67]], tonen: [71, 72, 76, 79, 83], duur: 15, elke: 6, helder: 850, toon: .046 },
  duikboot: { akkoorden: [[40, 52, 59, 66], [45, 52, 61, 64], [38, 50, 57, 66], [42, 54, 57, 64]], tonen: [66, 69, 71, 73, 76], duur: 19, elke: 9, helder: 540, toon: .036 },
  boomhut: { akkoorden: [[43, 55, 62, 66], [40, 52, 59, 67], [48, 55, 64, 66], [50, 57, 62, 69]], tonen: [71, 74, 76, 78, 81, 83], duur: 15, elke: 6, helder: 820, toon: .044 },
  ruimte: { akkoorden: [[38, 50, 57, 64], [41, 48, 57, 64], [36, 48, 55, 62], [43, 50, 57, 65]], tonen: [69, 72, 74, 76, 81], duur: 20, elke: 11, helder: 520, toon: .032 },
};

export class Geluid {
  constructor() { this.on = false; this.speelt = false; this.sfeerNaam = 'weide'; }

  // Alleen aanroepen vanuit een klik of toets: browsers laten anders geen geluid toe.
  init(ctx) {
    if (this.ctx) { this.ctx.resume?.().catch?.(() => {}); return; }
    try {
      const c = this.ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      this.master = c.createGain(); this.master.gain.value = this.on ? 1 : 0; this.master.connect(c.destination);
      this.galm = c.createConvolver(); this.galm.buffer = this.zaal(c);
      const g = c.createGain(); g.gain.value = .55; this.galm.connect(g).connect(this.master);
      this.muziek = c.createGain(); this.muziek.gain.value = this.speelt ? 1 : 0; this.muziek.connect(this.master); this.muziek.connect(this.galm);
    } catch { this.ctx = null; }
  }

  // Zachte nagalm van een kleine houten zaal.
  zaal(c) {
    const n = c.sampleRate * 3.2 | 0, b = c.createBuffer(2, n, c.sampleRate);
    for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); let l = 0; for (let i = 0; i < n; i++) { const t = i / n; l += (Math.random() * 2 - 1 - l) * (.32 * (1 - t) + .04); d[i] = l * (1 - t) ** 3 * Math.min(1, i / 600); } }
    return b;
  }

  set(on) {
    this.on = on;
    if (!this.ctx) return;
    this.master.gain.setTargetAtTime(on ? 1 : 0, this.ctx.currentTime, .25);
    on && this.speelt ? this.plan() : clearTimeout(this.klok);
  }

  sfeer(naam) { this.sfeerNaam = naam; this.stap = 0; }

  flow(aan) {
    this.speelt = aan;
    if (!this.ctx) return;
    this.muziek.gain.setTargetAtTime(aan ? 1 : 0, this.ctx.currentTime, aan ? 2 : 1);
    if (aan && this.on) this.plan(); else clearTimeout(this.klok);
  }

  // Plant telkens één akkoord en enkele losse tonen vooruit.
  plan() {
    clearTimeout(this.klok);
    if (!this.ctx || !this.on || !this.speelt) return;
    const over = (this.volgend ?? 0) - this.ctx.currentTime; // nog een akkoord bezig na uit- en aanzetten
    if (over > .1 && this.gepland === this.sfeerNaam) { this.klok = setTimeout(() => this.plan(), over * 1000); return; }
    const s = SFEER[this.sfeerNaam], i = this.stap = (this.stap ?? 0) + 1;
    this.akkoord(s.akkoorden[(i - 1) % s.akkoorden.length], s, this.ctx.currentTime + .05);
    this.volgend = this.ctx.currentTime + s.duur; this.gepland = this.sfeerNaam;
    this.klok = setTimeout(() => this.plan(), s.duur * 1000);
  }

  akkoord(noten, s, t) {
    const c = this.ctx, f = c.createBiquadFilter(), uit = s.duur + 5;
    f.type = 'lowpass'; f.frequency.setValueAtTime(s.helder * .5, t); f.frequency.linearRampToValueAtTime(s.helder, t + s.duur * .5); f.frequency.linearRampToValueAtTime(s.helder * .45, t + uit); f.Q.value = .2;
    f.connect(this.muziek);
    noten.forEach((n, j) => {
      const g = c.createGain(), vol = .021 / (1 + j * .25);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 5 + j * .5); g.gain.setValueAtTime(vol, t + s.duur - 1); g.gain.linearRampToValueAtTime(0, t + uit); g.connect(f);
      for (const d of [-3, 3]) { const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = hz(n); o.detune.value = d; o.connect(g); o.start(t); o.stop(t + uit + .1); }
    });
    for (let q = 2 + Math.random() * s.elke; q < s.duur; q += s.elke * (.6 + Math.random() * .9)) {
      const n = s.tonen[Math.random() * s.tonen.length | 0];
      this.tik(hz(n), t + q, s.toon * (.6 + Math.random() * .4), this.muziek);
    }
  }

  // Ronde toon, tussen kalimba en zachte piano in.
  tik(f, t, vol, naar) {
    const c = this.ctx;
    [[1, 1, 2.6], [2, .22, 1.3], [3.01, .05, .5]].forEach(([m, v, d]) => {
      const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f * m;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * v, t + .018); g.gain.exponentialRampToValueAtTime(.00005, t + d);
      o.connect(g).connect(naar); o.start(t); o.stop(t + d + .05);
    });
  }

  signaal(noten, stap, vol) {
    if (!this.ctx) return;
    const g = this.ctx.createGain(); g.connect(this.master); g.connect(this.galm);
    noten.forEach((n, i) => this.tik(hz(n), this.ctx.currentTime + .05 + i * stap, vol, g));
  }
  bijna() { this.signaal([72, 76], .5, .05); }
  klaar() { this.signaal([67, 72, 76, 79, 84], .42, .11); }
}
