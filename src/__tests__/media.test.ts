import { readFileSync } from 'fs';
import path from 'path';
import { SLOT, recordedNote, setRecording } from '../audio/samples';
import { SR, barTiming, loopEvents, mix, pluckSamples, toWav } from '../audio/sound';
import { FRETS, INSTRUMENTS } from '../theory';
import { chartPDF, pdfFileName } from '../pdf/chartPdf';
jest.mock('@react-native-async-storage/async-storage', () => ({}));
jest.mock('expo-asset', () => ({ Asset: {} }));
jest.mock('expo-audio', () => ({ createAudioPlayer: jest.fn(), setAudioModeAsync: async () => {} }));
jest.mock('expo-file-system', () => ({ File: class {}, Paths: { cache: '/cache' } }));


const ascii = (b: Uint8Array, from: number, len: number) => String.fromCharCode(...b.slice(from, from + len));

describe('sound', () => {
  it('writes a valid 16-bit mono WAV', () => {
    const wav = toWav(mix([{ midi: 64, t: 0, vol: 0.5 }]));
    expect(ascii(wav, 0, 4)).toBe('RIFF');
    expect(ascii(wav, 8, 4)).toBe('WAVE');
    const v = new DataView(wav.buffer);
    expect(v.getUint32(24, true)).toBe(SR);
    expect(v.getUint32(40, true)).toBe(wav.length - 44);
  });
  it('makes a loop exactly one progression long, tails wrapped', () => {
    const out = mix([{ midi: 40, t: 1.9, vol: 0.5 }], 2);
    expect(out.length).toBe(2 * SR);
    expect(Math.max(...Array.from(out.slice(0, 1000)).map(Math.abs))).toBeGreaterThan(0);
  });
  it('pluck length matches the prototype', () => {
    expect(pluckSamples(64).length).toBe(Math.floor(SR * 1.7));
    expect(pluckSamples(28, true).length).toBe(Math.floor(SR * 2));
  });
});

describe('time signatures', () => {
  it('sizes bars from the time signature (tempo in quarter notes)', () => {
    expect(barTiming(60, '4/4').barLen).toBeCloseTo(4);
    expect(barTiming(60, '3/4').barLen).toBeCloseTo(3);
    expect(barTiming(60, '6/8').barLen).toBeCloseTo(3);
    expect(barTiming(60, '6/8').accents).toEqual([0, 3]);
    expect(barTiming(60, '7/8').barLen).toBeCloseTo(3.5);
  });
});

describe('progression loop', () => {
  const C = [48, 52, 55];
  it('gives every chord its own length', () => {
    const { starts, total } = loopEvents([{ midis: C, bars: 0.5 }, { midis: C, bars: 2 }, { midis: C, bars: 1 }], 60);
    expect(starts).toEqual([0, 2, 10]);
    expect(total).toBe(14);
  });
  it('strikes a long chord again on every bar, inside its own time', () => {
    const { events } = loopEvents([{ midis: C, bars: 2 }], 60);
    expect(events.filter((e) => e.midi === 48).map((e) => e.t)).toEqual([0, 4]);
    const bass = loopEvents([{ midis: [40], bars: 0.5 }], 60, true).events.filter((e) => e.vol === 0.5);
    expect(bass.map((e) => e.t)).toEqual([0]);
  });
  it('clicks on every beat with an accent on beat 1', () => {
    const clicks = loopEvents([{ midis: C, bars: 2 }], 60, false, '3/4', true).events.filter((e) => e.click);
    expect(clicks.map((e) => e.click)).toEqual(['accent', 'beat', 'beat', 'accent', 'beat', 'beat']);
    expect(loopEvents([{ midis: C, bars: 1 }], 60).events.some((e) => e.click)).toBe(false);
  });
});

describe('recordings', () => {
  const load = (name: 'guitar' | 'bass') => new Uint8Array(readFileSync(path.join(__dirname, `../../assets/sounds/${name}.wav`)));
  it('covers every string and fret of every instrument', () => {
    setRecording('guitar', load('guitar'));
    setRecording('bass', load('bass'));
    for (const inst of Object.values(INSTRUMENTS)) {
      for (const { midi } of inst.tunings) {
        for (const open of midi) for (const f of [0, FRETS]) expect(recordedNote(open + f, inst.bass)).not.toBeNull();
      }
    }
  });
  it('matches the file header the app assumes', () => {
    const v = new DataView(load('guitar').buffer);
    expect(v.getUint32(24, true)).toBe(SR);
    expect(v.getUint32(40, true) % (SLOT * 2)).toBe(0);
  });
});

describe('tuning', () => {
  /** Cents off for the strongest of the first three partials. */
  const centsOff = (x: Float32Array, midi: number) => {
    const f = 440 * Math.pow(2, (midi - 69) / 12);
    const from = Math.round(SR * 0.1);
    const n = Math.round(SR * 0.4);
    let best = { level: 0, cents: 0 };
    for (let k = 1; k <= 3; k++) {
      for (let cents = -60; cents <= 60; cents += 4) {
        const w = (2 * Math.PI * k * f * Math.pow(2, cents / 1200)) / SR;
        const c = 2 * Math.cos(w);
        let a = 0;
        let b = 0;
        for (let i = 0; i < n; i++) {
          const t = x[from + i] * (1 - Math.cos((2 * Math.PI * i) / n)) + c * a - b;
          b = a;
          a = t;
        }
        const level = a * a + b * b - c * a * b;
        if (level > best.level) best = { level, cents };
      }
    }
    return Math.abs(best.cents);
  };
  const ranges = [{ bass: false, lo: 28, hi: 81 }, { bass: true, lo: 23, hi: 65 }];

  it('plays every recorded note in tune', () => {
    for (const { bass, lo, hi } of ranges) {
      for (let m = lo; m <= hi; m += 5) expect({ m, bass, ok: centsOff(recordedNote(m, bass)!, m) <= 6 }).toEqual({ m, bass, ok: true });
    }
  });
  it('plays the stand-in pluck in tune', () => {
    for (const { bass, lo, hi } of ranges) {
      for (let m = lo; m <= hi; m += 6) expect({ m, bass, ok: centsOff(pluckSamples(m, bass), m) <= 6 }).toEqual({ m, bass, ok: true });
    }
  });
  it('never clips a full chord', () => {
    const wav = toWav(mix([40, 47, 52, 56, 59, 64].map((midi) => ({ midi, t: 0, vol: 3 }))));
    const pcm = new Int16Array(wav.buffer, 44);
    expect(pcm.reduce((m, x) => Math.max(m, Math.abs(x)), 0)).toBeLessThanOrEqual(32000 * 0.95);
  });
});

describe('chart PDF', () => {
  it('builds a well-formed PDF with correct xref offsets', () => {
    const bytes = chartPDF({
      title: 'Test (one)',
      items: Array.from({ length: 22 }, (_, i) => ({ name: i % 2 ? 'C' : 'B♭', num: 'I', out: i % 2 ? [] : ['B♭'], pos: [[1, 3], [2, 2], [3, 0], [4, 1], [5, 0]] as [number, number][], rootPc: 0 })),
      tun: [40, 45, 50, 55, 59, 64],
      bass: false,
      keyName: 'C Major (Ionian)',
      bpm: 92,
      inst: 'Guitar 6 · Standard',
      scaleNotes: ['C', 'D', 'E', 'F', 'G', 'A', 'B'],
    });
    const s = Array.from(bytes, (b) => String.fromCharCode(b)).join('');
    expect(s.startsWith('%PDF-1.4')).toBe(true);
    expect(s.trimEnd().endsWith('%%EOF')).toBe(true);
    expect(Number(s.match(/\/Count (\d+)/)![1])).toBeGreaterThan(1); // 22 charts spill onto more pages
    const xref = Number(s.match(/startxref\n(\d+)/)![1]);
    expect(s.slice(xref, xref + 4)).toBe('xref');
    const offs = s.slice(xref).match(/(\d{10}) 00000 n/g)!.map((x) => Number(x.slice(0, 10)));
    offs.forEach((o, i) => expect(s.slice(o, o + String(i + 1).length + 6)).toBe(`${i + 1} 0 obj`));
  });
  it('prints chord lengths other than one bar', () => {
    const item = { name: 'C', num: '', out: [], pos: [[1, 3]] as [number, number][], rootPc: 0 };
    const bytes = chartPDF({ title: 'x', items: [{ ...item, bars: 1 }, { ...item, bars: 2 }], tun: [40, 45, 50, 55, 59, 64], bass: false, bpm: 92, inst: 'Guitar' });
    const s = Array.from(bytes, (b) => String.fromCharCode(b)).join('');
    expect(s).toContain('(2 bars)');
    expect(s).not.toContain('(1 bar)');
  });
  it('makes a safe file name', () => {
    expect(pdfFileName('My Song: Verse!')).toBe('My-Song-Verse-chord-chart.pdf');
  });
});
