import { Platform } from 'react-native';
import { createAudioPlayer } from 'expo-audio';
import { playChord, playLoop } from '../audio/sound';
jest.mock('@react-native-async-storage/async-storage', () => ({}));
jest.mock('expo-asset', () => ({ Asset: {} }));
jest.mock('expo-audio', () => ({ createAudioPlayer: jest.fn(), setAudioModeAsync: async () => {} }));
jest.mock('expo-file-system', () => ({ File: class {}, Paths: { cache: '/cache' } }));

/** Just enough Web Audio to see what is started, when and at what level. */
class FakeContext {
  static last: FakeContext;
  currentTime = 10;
  state = 'suspended';
  destination = {};
  resumed = 0;
  started: { at: number; loop: boolean; seconds: number; peak: number }[] = [];
  constructor() { FakeContext.last = this; }
  resume() { this.resumed++; return Promise.resolve(); }
  createBuffer(_: number, length: number, rate: number) {
    const data = new Float32Array(length);
    return { duration: length / rate, getChannelData: () => data };
  }
  createBufferSource() {
    const node = {
      loop: false,
      buffer: null as null | ReturnType<FakeContext['createBuffer']>,
      connect: () => {}, disconnect: () => {}, stop: jest.fn(),
      start: (at: number) => this.started.push({ at, loop: node.loop, seconds: node.buffer!.duration, peak: node.buffer!.getChannelData().reduce((m, x) => Math.max(m, Math.abs(x)), 0) }),
    };
    return node;
  }
}

describe('sound in a browser', () => {
  const os = Platform.OS;
  beforeAll(() => {
    Platform.OS = 'web';
    (globalThis as { AudioContext?: unknown }).AudioContext = FakeContext;
    jest.useFakeTimers();
  });
  afterAll(() => { Platform.OS = os; jest.useRealTimers(); });

  it('plays a chord with Web Audio, waking it up, without clipping', () => {
    playChord([40, 47, 52, 56, 59, 64]);
    const { started, resumed } = FakeContext.last;
    expect(createAudioPlayer).not.toHaveBeenCalled();
    expect(resumed).toBe(1);
    expect(started).toHaveLength(1);
    expect(started[0]).toMatchObject({ at: 10, loop: false });
    expect(started[0].peak).toBeLessThan(1);
  });

  it('starts the loop exactly one bar after the count-in and follows the chords', () => {
    const ctx = FakeContext.last;
    ctx.started = [];
    const loop = playLoop([{ midis: [48], bars: 1 }, { midis: [50], bars: 1 }], 120, { countIn: true })!;
    expect(ctx.started.map((x) => [x.at, x.loop])).toEqual([[10, false], [12, true]]);
    expect(ctx.started[1].seconds).toBeCloseTo(4);
    expect(loop.index()).toBe(-1);
    ctx.currentTime = 12.5;
    expect(loop.index()).toBe(0);
    ctx.currentTime = 14.5;
    expect(loop.index()).toBe(1);
    ctx.currentTime = 16.5;
    expect(loop.index()).toBe(0);
    loop.stop();
  });
});
