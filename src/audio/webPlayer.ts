/**
 * Browser playback with Web Audio. An <audio> element leaves a gap each time it loops, and iPhones only let
 * it start straight from a tap, which the loop after a count-in does not. Same calls as expo-audio's player.
 */
let ctx: AudioContext | null = null;

function context(): AudioContext {
  if (!ctx) {
    ctx = new AudioContext();
    /* Play even with the iPhone's silent switch on, like the app. */
    const session = (navigator as { audioSession?: { type: string } }).audioSession;
    if (session) session.type = 'playback';
  }
  return ctx;
}

export class WebPlayer {
  loop = false;
  private node: AudioBufferSourceNode;
  private startAt: number | null = null;

  /** gain: the level for the whole sound. */
  constructor(samples: Float32Array, rate: number, gain: number) {
    const c = context();
    const buffer = c.createBuffer(1, samples.length, rate);
    const out = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) out[i] = samples[i] * gain;
    this.node = c.createBufferSource();
    this.node.buffer = buffer;
    this.node.connect(c.destination);
  }

  /** Starts now, or exactly `delay` seconds from now. */
  play(delay = 0) {
    if (this.startAt !== null) return;
    const c = context();
    /* 'interrupted' is what iPhones report after a call or a locked screen. */
    if (c.state !== 'running') c.resume().catch(() => {});
    this.node.loop = this.loop;
    this.startAt = c.currentTime + delay;
    this.node.start(this.startAt);
  }

  /** Seconds since the start; below zero while a delayed start is still to come. */
  get currentTime() {
    return this.startAt === null ? 0 : context().currentTime - this.startAt;
  }

  pause() {
    if (this.startAt !== null) this.node.stop();
  }

  remove() {
    this.node.disconnect();
  }
}
