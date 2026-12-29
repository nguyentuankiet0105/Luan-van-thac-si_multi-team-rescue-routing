/** Âm thanh tổng hợp bằng Web Audio, không cần tệp nào. Chỉ khởi động sau khi người chơi bấm nút. */
export class Sound {
  private ctx?: AudioContext; private out?: GainNode; private motor?: { gain: GainNode; tones: OscillatorNode[] };
  private off = false;
  start() {
    if (this.ctx) { void this.ctx.resume(); return; }
    if (typeof AudioContext === "undefined") return;
    const c = this.ctx = new AudioContext(); this.out = c.createGain(); this.out.gain.value = this.off ? 0 : 0.5; this.out.connect(c.destination);
    const gain = c.createGain(), low = c.createBiquadFilter(); gain.gain.value = 0; low.type = "lowpass"; low.frequency.value = 900; low.connect(gain).connect(this.out);
    this.motor = { gain, tones: [92, 95.5, 184].map((f) => { const o = c.createOscillator(); o.type = "sawtooth"; o.frequency.value = f; o.connect(low); o.start(); return o; }) };
  }
  mute(off: boolean) { this.off = off; if (this.ctx) this.out!.gain.setTargetAtTime(off ? 0 : 0.5, this.ctx.currentTime, 0.05); }
  /** Tiếng cánh quạt: level 0 là im, pace là tốc độ bay (m/s). */
  hum(level: number, pace: number) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime; this.motor!.gain.gain.setTargetAtTime(level * 0.05, t, 0.15);
    this.motor!.tones.forEach((o, i) => o.frequency.setTargetAtTime([92, 95.5, 184][i] * (1 + pace / 260), t, 0.2));
  }
  play(kind: "warn" | "find" | "good" | "bad" | "end") {
    const c = this.ctx; if (!c) return;
    const notes = { warn: [[494, 0], [370, 0.12]], find: [[880, 0], [1320, 0.09]], good: [[523, 0], [659, 0.1], [784, 0.2]], bad: [[620, 0], [440, 0.22], [620, 0.44], [440, 0.66]], end: [[523, 0], [659, 0.15], [784, 0.3], [1047, 0.48]] }[kind];
    for (const [f, at] of notes) {
      const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + at, len = kind === "bad" ? 0.2 : 0.32; o.type = kind === "bad" ? "square" : "sine"; o.frequency.value = f;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(kind === "bad" ? 0.06 : 0.16, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0008, t + len); o.connect(g).connect(this.out!); o.start(t); o.stop(t + len + 0.02);
    }
  }
  close() { void this.ctx?.close(); this.ctx = undefined; }
}
