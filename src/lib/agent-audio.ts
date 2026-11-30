"use client";

/**
 * Taps the agent's voice for lip-sync. The Speko client plays remote audio through
 * hidden <audio> elements appended to <body>; we read their MediaStreams with an
 * AnalyserNode (not connected to the speakers, so playback is unaffected) and expose
 * a smoothed 0..1 loudness level.
 */
export class AgentAudioTap {
  level = 0;
  private ctx: AudioContext;
  private analysers: AnalyserNode[] = [];
  private tapped = new WeakSet<HTMLAudioElement>();
  private observer: MutationObserver | null = null;
  private raf = 0;
  private buf = new Float32Array(1024);

  /** Must be constructed inside a user gesture (click) so the AudioContext can start. */
  constructor() {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new Ctx();
    void this.ctx.resume();
  }

  start() {
    const scan = () => document.querySelectorAll("audio").forEach((el) => this.tap(el));
    scan();
    this.observer = new MutationObserver(scan);
    this.observer.observe(document.body, { childList: true, subtree: true });
    const tick = () => {
      let peak = 0;
      for (const a of this.analysers) {
        a.getFloatTimeDomainData(this.buf);
        let sum = 0;
        for (let i = 0; i < this.buf.length; i++) sum += this.buf[i] * this.buf[i];
        peak = Math.max(peak, Math.sqrt(sum / this.buf.length));
      }
      const target = Math.min(1, peak * 6);
      // Fast attack, slower release reads as natural mouth movement.
      this.level += (target - this.level) * (target > this.level ? 0.6 : 0.25);
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }

  private tap(el: HTMLAudioElement) {
    if (this.tapped.has(el)) return;
    const stream = el.srcObject;
    if (!(stream instanceof MediaStream) || stream.getAudioTracks().length === 0) {
      // srcObject may be set after the element is mounted; retry shortly.
      setTimeout(() => this.tap(el), 300);
      return;
    }
    try {
      const source = this.ctx.createMediaStreamSource(stream);
      const analyser = this.ctx.createAnalyser();
      analyser.fftSize = 1024;
      source.connect(analyser);
      this.analysers.push(analyser);
      this.tapped.add(el);
    } catch (err) {
      console.warn("audio tap failed", err);
    }
  }

  get hasSignal(): boolean {
    return this.analysers.length > 0;
  }

  stop() {
    cancelAnimationFrame(this.raf);
    this.observer?.disconnect();
    this.analysers = [];
    this.level = 0;
    void this.ctx.close().catch(() => undefined);
  }
}
