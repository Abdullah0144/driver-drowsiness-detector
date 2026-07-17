/**
 * Synthesizes a loud, attention-grabbing two-tone siren via the Web Audio
 * API instead of bundling an .mp3, so there's no licensing/asset to manage.
 */
export class Alarm {
  private ctx: AudioContext | null = null;
  private oscillators: OscillatorNode[] = [];
  private gainNode: GainNode | null = null;
  private intervalId: number | null = null;

  start(): void {
    if (this.intervalId !== null) return; // already playing

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new AudioCtx();
    this.gainNode = this.ctx.createGain();
    this.gainNode.gain.value = 0.3;
    this.gainNode.connect(this.ctx.destination);

    let high = true;
    const tick = () => {
      if (!this.ctx || !this.gainNode) return;
      this.oscillators.forEach((o) => o.stop());
      this.oscillators = [];

      const osc = this.ctx.createOscillator();
      osc.type = "square";
      osc.frequency.value = high ? 880 : 660;
      osc.connect(this.gainNode);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.4);
      this.oscillators.push(osc);
      high = !high;
    };

    tick();
    this.intervalId = window.setInterval(tick, 400);
  }

  stop(): void {
    if (this.intervalId !== null) {
      window.clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.oscillators.forEach((o) => {
      try {
        o.stop();
      } catch {
        // already stopped
      }
    });
    this.oscillators = [];
    this.ctx?.close().catch(() => undefined);
    this.ctx = null;
    this.gainNode = null;
  }

  get isPlaying(): boolean {
    return this.intervalId !== null;
  }
}
