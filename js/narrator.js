// Plays one part's voice-over and reports which word is being spoken.
// If the audio is missing or blocked, a silent clock keeps the captions running.
export class Narrator {
  constructor() {
    this.audio = new Audio(); this.audio.preload = 'auto'; this.clock = null; this.timing = null;
    this.audio.addEventListener('ended', () => this.finish());
    this.audio.addEventListener('error', () => { if (this.timing && !this.silent) this.goSilent(); });
    this.tick = this.tick.bind(this);
  }
  load(url, timing) { this.stop(); this.timing = timing; this.silent = false; this.at = 0; this.done = false; this.word = -1; this.audio.src = url; }
  play() {
    if (!this.timing) return;
    if (this.done) this.seek(0);
    this.playing = true; this.onstate?.();
    if (this.silent) this.clock = performance.now() - this.at * 1000;
    else this.audio.play().catch(err => { if (err.name !== 'AbortError' && this.playing) this.goSilent(); });
    cancelAnimationFrame(this.raf); this.raf = requestAnimationFrame(this.tick);
  }
  goSilent() { this.silent = true; this.at = this.audio.currentTime || 0; if (this.playing) this.clock = performance.now() - this.at * 1000; }
  pause() { this.at = this.now(); this.playing = false; this.audio.pause(); this.onstate?.(); }
  toggle() { this.playing ? this.pause() : this.play(); }
  seek(t) { this.at = t; this.done = false; this.word = -1; if (this.silent) this.clock = performance.now() - t * 1000; else this.audio.currentTime = t; this.report(); }
  replay() { this.seek(0); this.play(); }
  stop() { this.playing = false; this.audio.pause(); cancelAnimationFrame(this.raf); this.timing = null; this.onstate?.(); }
  set muted(v) { this.audio.muted = v; }
  now() { return !this.silent ? this.audio.currentTime : this.playing ? (performance.now() - this.clock) / 1000 : this.at; }
  finish() { if (!this.timing) return; this.playing = false; this.done = true; this.report(this.timing.dur); this.onstate?.(); }
  tick() {
    if (!this.playing) return;
    if (this.silent && this.now() >= this.timing.dur) { this.at = this.timing.dur; return this.finish(); }
    this.report(); this.raf = requestAnimationFrame(this.tick);
  }
  report(t = this.now()) {
    const s = this.timing.s; let i = -1; while (i + 1 < s.length && s[i + 1] <= t + .03) i++;
    this.onword?.(this.done ? s.length : i, Math.min(1, t / this.timing.dur));
  }
}
