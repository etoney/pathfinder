import { SR, barTiming, mix, pluckSamples, toWav } from '../audio/sound';
import { chartPDF, pdfFileName } from '../pdf/chartPdf';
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
  it('makes a safe file name', () => {
    expect(pdfFileName('My Song: Verse!')).toBe('My-Song-Verse-chord-chart.pdf');
  });
});
