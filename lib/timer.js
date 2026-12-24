// Timerlogica, los van elk thema. Rekent met tijdstempels, dus klopt ook als het tabblad even op de achtergrond staat.
export class FocusTimer {
  constructor(minutes = 10, now = () => Date.now()) {
    this.now = now; this.state = 'idle'; this.minutes = minutes; this.total = minutes * 60000;
    this.acc = 0; this.t0 = 0; this.subs = [];
  }
  on(f) { this.subs.push(f); return this; }
  emit(e) { this.subs.forEach(f => f(e, this)); }
  setMinutes(m) {
    if (this.state !== 'idle') return;
    this.minutes = Math.min(20, Math.max(1, Math.round(m))); this.total = this.minutes * 60000; this.emit('minutes');
  }
  // 'total' kan korter zijn dan minutes*60s: dat gebruikt de snelle voorvertoning.
  start(total = this.minutes * 60000) {
    if (this.state === 'running' || this.state === 'paused') return;
    this.total = total; this.acc = 0; this.t0 = this.now(); this.state = 'running'; this.emit('start');
  }
  pause() { if (this.state !== 'running') return; this.acc = this.elapsed; if (this.acc >= this.total) return this.tick(); this.state = 'paused'; this.emit('pause'); }
  resume() { if (this.state !== 'paused') return; this.t0 = this.now(); this.state = 'running'; this.emit('resume'); }
  stop() { if (this.state === 'idle') return; this.state = 'idle'; this.acc = 0; this.total = this.minutes * 60000; this.emit('stop'); }
  tick() { if (this.state === 'running' && this.elapsed >= this.total) { this.acc = this.total; this.state = 'done'; this.emit('done'); } }
  get elapsed() { return Math.min(this.total, this.state === 'running' ? this.acc + Math.max(0, this.now() - this.t0) : this.acc); }
  get remaining() { return this.total - this.elapsed; }
  get progress() { return this.elapsed / this.total; }
  save() { return { state: this.state, minutes: this.minutes, total: this.total, acc: this.acc, t0: this.t0 }; }
  load(s) { if (s && s.minutes) { Object.assign(this, s); this.emit('minutes'); this.emit(this.state === 'idle' ? 'stop' : 'restore'); } }
}
