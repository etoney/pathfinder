import {
  ALL_DICT_ENTRIES, BUILDER_QUALITIES, DICT, INSTRUMENTS, STANDARD_GUITAR, buildEntry, builderOptions, builtChord, chordParts, defaultVoicing, dictChord, keyTheory,
  SCALES, SCALE_GROUPS, nameChord, positionNotes, scalePositions, shapeString, spellTone, voicings,
} from '..';

const C = 0, D = 2, E = 4, G = 7, A = 9, B = 11;

describe('key theory', () => {
  it('builds the chords of A minor with roman numerals', () => {
    const k = keyTheory(A, 5, 0);
    expect(k.chords.map((c) => c.name)).toEqual(['Am', 'Bdim', 'C', 'Dm', 'Em', 'F', 'G']);
    expect(k.chords.map((c) => c.num)).toEqual(['i', 'ii°', 'bIII', 'iv', 'v', 'bVI', 'bVII']);
  });

  it('builds diatonic 7ths and 9ths in C major', () => {
    expect(keyTheory(C, 0, 1).chords.map((c) => c.name)).toEqual(['Cmaj7', 'Dm7', 'Em7', 'Fmaj7', 'G7', 'Am7', 'Bm7b5']);
    expect(keyTheory(C, 0, 2).chords[4].name).toBe('G9');
  });

  it('offers chords borrowed from the parallel key', () => {
    const k = keyTheory(C, 0, 0);
    expect(k.parallelName).toBe('C minor');
    expect(k.borrowed.map((c) => c.name)).toEqual(['Cm', 'Ddim', 'Eb', 'Fm', 'Gm', 'Ab', 'Bb']);
  });

  it('writes flat keys with flats', () => {
    expect(keyTheory(5, 0, 0).chords.map((c) => c.name)).toContain('Bb');
  });
});

describe('chord shapes', () => {
  const tun = STANDARD_GUITAR;
  it('knows the chord-book shapes (Bdim = x2343x)', () => {
    const bdim = keyTheory(C, 0, 0).chords[6];
    expect(shapeString(defaultVoicing(tun, bdim, false)!.pos, 6)).toBe('x2343x');
  });

  it('puts the open shapes first', () => {
    const k = keyTheory(C, 0, 0);
    const first = (i: number) => shapeString(voicings(tun, k.chords[i], 'All')[0].pos, 6);
    expect(first(0)).toBe('x32010'); // C
    expect(first(1)).toBe('xx0231'); // Dm
    expect(first(4)).toBe('320003'); // G
    expect(first(5)).toBe('x02210'); // Am
  });

  it('finds the five CAGED forms', () => {
    const c = keyTheory(C, 0, 0).chords[0];
    const forms = voicings(tun, c, 'CAGED').map((v) => v.info.split(' ')[0]);
    expect(forms.sort()).toEqual(['A', 'C', 'D', 'E', 'G']);
  });

  it('has a playable shape for every dictionary chord in every key', () => {
    for (const e of ALL_DICT_ENTRIES) for (let r = 0; r < 12; r++) {
      expect(voicings(tun, dictChord(r, e), 'All').length).toBeGreaterThan(0);
    }
  });

  it('gives bass players arpeggio shapes', () => {
    const am = keyTheory(A, 5, 0).chords[0];
    expect(defaultVoicing(INSTRUMENTS.b4.tunings[0].midi, am, true)).not.toBeNull();
  });
});

describe('chord dictionary', () => {
  it('has 68 chord types', () => {
    expect(DICT.reduce((n, f) => n + f[1].length, 0)).toBe(68);
  });

  it('spells chord tones from their degree', () => {
    expect(spellTone('C', 3, [0, 3, 7])).toBe('Eb');
    const cdim7 = dictChord(C, ALL_DICT_ENTRIES.find((e) => e[0] === 'dim7')!);
    expect(cdim7.spelled).toEqual(['C', 'Eb', 'Gb', 'Bbb']);
    expect(cdim7.formula).toBe('1  b3  b5  bb7');
  });

  it('names slash chords', () => {
    const c = dictChord(C, ALL_DICT_ENTRIES.find((e) => e[0] === '')!, E);
    expect(c.name).toBe('C/E');
  });

  it('builder only offers valid options and names from the dictionary', () => {
    expect(builderOptions(6, 'None').s7).toEqual(['None', '7']);
    expect(buildEntry(0, '7', '9', '#11')[0]).toBe('9#11');
    expect(buildEntry(1, '7', 'None', 'b9')[0]).toBe('m7b9');
    expect(buildEntry(0, '7', 'None', 'alt')[0]).toBe('7alt');
  });
});

describe('neck chord namer', () => {
  it('names chords from the notes tapped, lowest first', () => {
    expect(nameChord([A, E, A, C, E], false)!.name).toBe('Am');
    expect(nameChord([E, G, C], false)!.name).toBe('C/E');
    expect(nameChord([G, B, D, 5], false)!.name).toBe('G7');
    expect(nameChord([D], false)!.single).toBe(true);
  });
});

describe('scale positions', () => {
  it('puts every CAGED shape at its lowest playable spot (C major C shape = frets 0-3)', () => {
    const p = scalePositions(C, 0, STANDARD_GUITAR, 'g6', 0);
    const cShape = p.find((x) => x.kind === 'caged' && x.name === 'C')!;
    expect([cShape.lo, cShape.hi]).toEqual([0, 3]);
    const caged = p.filter((x) => x.kind === 'caged').map((x) => x.lo);
    expect(caged).toEqual([...caged].sort((a, b) => a - b));
  });

  it('gives seven 3-notes-per-string patterns for a 7-note scale and five boxes for a pentatonic', () => {
    expect(scalePositions(A, 5, STANDARD_GUITAR, 'g6', 0).filter((x) => x.kind === 'nps')).toHaveLength(7);
    expect(scalePositions(A, 10, STANDARD_GUITAR, 'g6', 0).filter((x) => x.kind === 'nps')).toHaveLength(5);
  });

  it('skips CAGED on bass', () => {
    expect(scalePositions(A, 5, INSTRUMENTS.b4.tunings[0].midi, 'b4', 0).some((x) => x.kind === 'caged')).toBe(false);
  });
});


describe('exotic and Ethiopian scales', () => {
  it('every scale sits in exactly one picker group', () => {
    const ids = SCALE_GROUPS.flatMap((g) => g.ids).sort((a, b) => a - b);
    expect(ids).toEqual(SCALES.map((_, i) => i));
  });
  it('every scale fits inside its harmony scale and all its chords have names and shapes', () => {
    const tun = [40, 45, 50, 55, 59, 64];
    SCALES.forEach((sc, s) => {
      if (sc.name !== 'Blues') sc.steps.forEach((x) => expect(SCALES[sc.harmony].steps).toContain(x)); // blues keeps its b5 blue note
      for (let r = 0; r < 12; r++) for (const lv of [0, 1, 2] as const) {
        keyTheory(r, s, lv).chords.forEach((c) => {
          expect(c.name).not.toContain('?');
          expect(defaultVoicing(tun, c, false)).not.toBeNull();
        });
      }
    });
  });
  it('E Phrygian dominant has the Spanish chords', () => {
    const s = SCALES.findIndex((x) => x.name.startsWith('Phrygian dominant'));
    expect(keyTheory(4, s, 1).chords.map((c) => c.name)).toEqual(['E7', 'Fmaj7', 'G#dim7', 'Am(maj7)', 'Bm7b5', 'Cmaj7#5', 'Dm7']);
  });
});

describe('classical melodic minor', () => {
  it('goes up like the modern one and comes down as natural minor', () => {
    const [modern, classical] = ['modern', 'classical'].map((x) => SCALES.find((s) => s.name === `Melodic minor (${x})`)!);
    expect(classical.steps).toEqual(modern.steps);
    expect(SCALES[classical.down!].steps).toEqual([0, 2, 3, 5, 7, 8, 10]);
    expect(modern.down).toBeUndefined();
    /* Saved keys hold the index. */
    expect(SCALES.indexOf(modern)).toBe(8);
  });
  it('has both forms in every 3 notes per string pattern, in every key', () => {
    const at = SCALES.findIndex((s) => s.down !== undefined);
    const { steps, down } = SCALES[at];
    const both = new Set([...steps, ...SCALES[down!].steps]);
    for (let root = 0; root < 12; root++) {
      const patterns = scalePositions(root, at, STANDARD_GUITAR, 'g6', 0).filter((p) => p.kind === 'nps');
      expect(patterns.length).toBe(7);
      for (const p of patterns) {
        const cells = [...p.keys!].map((k) => k.split(':').map(Number));
        const found = new Set(cells.map(([s, f]) => (STANDARD_GUITAR[s] + f - root + 120) % 12));
        expect(found).toEqual(both);
        expect(Math.min(...cells.map((c) => c[1]))).toBeGreaterThanOrEqual(0);
        expect(Math.max(...cells.map((c) => c[1]))).toBeLessThanOrEqual(17);
        expect(p.hi - p.lo).toBeLessThanOrEqual(7);
      }
    }
  });
});

describe('chord builder', () => {
  it('describes every chord it can build, and the chords of the common scales', () => {
    BUILDER_QUALITIES.forEach((_, q) => builderOptions(q, 'None').s7.forEach((s7) => {
      const { ints } = builtChord({ root: 0, q, s7, ex: 'None', al: 'None', bass: 'Root' });
      expect(builtChord({ root: 0, bass: 'Root', ...chordParts(ints)! }).ints).toEqual(ints);
    }));
    for (const level of [0, 1] as const) {
      for (let scale = 0; scale < 9; scale++) keyTheory(0, scale, level).chords.forEach((c) => expect({ name: c.name, parts: chordParts(c.ints) !== null }).toEqual({ name: c.name, parts: true }));
    }
    expect(chordParts([0, 4, 8, 10])).toEqual({ q: 3, s7: '7', ex: 'None', al: 'None' });
  });
});

describe('playing a shape', () => {
  it('plays every note of the shape, so no two shapes sound the same', () => {
    const caged = scalePositions(C, 0, STANDARD_GUITAR, 'g6', 0).filter((p) => p.kind === 'caged');
    const steps = SCALES[0].steps;
    const [first, second] = caged.map((p) => positionNotes(p, C, steps, STANDARD_GUITAR));
    expect([caged[0].lo, caged[0].hi, caged[1].lo, caged[1].hi]).toEqual([0, 3, 2, 6]);
    expect([first[0], first[first.length - 1]]).toEqual([40, 67]);
    expect([second[0], second[second.length - 1]]).toEqual([43, 69]);
    for (let root = 0; root < 12; root++) {
      /* In a few five-note scales two CAGED shapes really hold the same pitches, on other strings. */
      SCALES.forEach((sc, i) => {
        if (sc.steps.length !== 7) return;
        for (const kind of ['caged', 'nps']) {
          const runs = scalePositions(root, i, STANDARD_GUITAR, 'g6', 0).filter((p) => p.kind === kind).map((p) => positionNotes(p, root, sc.steps, STANDARD_GUITAR).join());
          expect(new Set(runs).size).toBe(runs.length);
        }
      });
    }
  });
});
