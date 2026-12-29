import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { ChordCard } from '../components/ChordCard';
import { Fretboard, scaleDots, usePageNeck, type NeckDot } from '../components/Fretboard';
import { FullNeck, FullNeckButton } from '../components/FullNeck';
import { ScaleSteps } from '../components/ScaleSteps';
import { ScreenHeader } from '../components/ScreenHeader';
import { ShapeButtons, ShapeNamePanel } from '../components/ShapeEditor';
import { ShapePicker } from '../components/ShapePicker';
import { useApp } from '../state/AppState';
import { cell, cellsInKey, freeName, headingDown, newShape, nextPitch, sameHome, shapePosition, toggleCell, type CustomShape } from '../state/shapes';
import { playChord, playRun } from '../audio/sound';
import { SCALES, chordParts, defaultVoicing, inPosition, keyTheory, mod12, noteName, positionNotes, scalePositions, type Chord, type ScalePosition } from '../theory';
import { Hint, Label, SmallButton } from '../ui/kit';
import { cardWidth, useContentWidth, usePageWidth, useRoomy } from '../ui/layout';
import { useLandscape } from '../ui/orientation';
import { colors, fonts } from '../ui/theme';

export default function Scales() {
  const app = useApp();
  const { root, scale, tun, inst, tuning, lefty, bass, scaleDisplay, tap } = app;
  const [posId, setPosId] = useState<string | null>(null);
  /** The custom shape being made or changed. */
  const [draft, setDraft] = useState<CustomShape | null>(null);
  const landscape = useLandscape();
  const pageWidth = usePageWidth();
  const neck = usePageNeck();
  /* Three chord cards per row (all seven on a big window), sized to the screen so nothing scrolls. */
  const cardW = cardWidth(useContentWidth(), useRoomy() ? 7 : 3);
  const sc = SCALES[scale];
  /** The steps of the way down, on a scale that has its own. */
  const down = sc.down === undefined ? undefined : SCALES[sc.down].steps;
  /* Chords at the bottom are ALWAYS triads in their easiest shape, whatever the Chords page shows. */
  const tri = useMemo(() => keyTheory(root, scale, 0), [root, scale]);
  const triDown = useMemo(() => (sc.down === undefined ? null : keyTheory(root, sc.down, 0)), [root, sc.down]);
  const own = useMemo(() => app.shapes.filter((x) => sameHome(x, { scale, inst, tuning })), [app.shapes, scale, inst, tuning]);
  const positions = useMemo(
    () => [...scalePositions(root, scale, tun, inst, tuning), ...own.map((x) => shapePosition(x, root)).filter((p) => p !== null)],
    [root, scale, tun, inst, tuning, own],
  );
  /* A half-made shape waits while another key or tuning is on show. */
  const making = draft && draft.root === root && sameHome(draft, { scale, inst, tuning }) ? draft : null;
  const pos: ScalePosition | null = making ? shapePosition(making, root) : positions.find((p) => p.id === posId) ?? null;
  /* On a scale with two forms, the last two taps tell which way the player is going. */
  const goingDown = !!down && !!making && headingDown(making, tun);
  const next = useMemo(() => (making ? nextPitch(making, goingDown ? down! : sc.steps, tun, goingDown) : null), [making, sc.steps, tun, down, goingDown]);
  const dots = useMemo(() => {
    /* Custom always shows note names; the display chosen in Settings stays for the rest. */
    const look = { tun, root, steps: sc.steps, flats: tri.flats, down, display: making || pos?.kind === 'custom' ? 'notes' as const : scaleDisplay };
    if (!making) return scaleDots({ ...look, inPosition: (s, f) => inPosition(pos, s, f), position: pos ? { ring: pos.color } : null });
    /* Only scale notes show. The tapped ones turn amber and the next one green, everywhere it can be played. A root keeps a white ring. */
    return scaleDots({ ...look, inPosition: () => true, position: {} }).map((d): NeckDot => {
      const kind = making.cells.includes(cell(d.string, d.fret)) ? 'picked' : tun[d.string] + d.fret === next ? 'next' : null;
      return kind ? { ...d, kind, ring: d.kind === 'root' ? '#ffffff' : undefined } : d;
    });
  }, [tun, root, sc.steps, tri.flats, scaleDisplay, pos, making, next, down]);

  const startShape = () => { tap(); app.hideToast(); setDraft(newShape({ scale, inst, tuning }, root)); };
  const editShape = () => {
    const shape = own.find((x) => x.id === posId);
    const cells = shape && cellsInKey(shape, root);
    if (!cells) return;
    tap();
    app.hideToast();
    setDraft({ ...shape, root, cells });
  };
  const tapNote = (s: number, f: number) => {
    const step = mod12(tun[s] + f - root);
    if (!making || !(sc.steps.includes(step) || down?.includes(step))) return;
    tap();
    setDraft(toggleCell(making, cell(s, f)));
  };
  const cancelShape = () => {
    tap();
    setDraft(null);
    const before = own.find((x) => x.id === making?.id);
    const changed = before ? before.name !== making?.name || String(cellsInKey(before, root)) !== String(making?.cells) : !!making?.cells.length;
    if (changed) app.say({ text: before ? 'Changes not saved' : 'Shape not saved', undo: () => setDraft(making) });
  };
  const saveShape = () => {
    if (!making) return;
    tap();
    app.saveShape({ ...making, name: making.name.trim() || freeName(app.shapes, making) });
    setPosId(making.id);
    setDraft(null);
  };
  const deleteShape = () => {
    if (!posId) return;
    app.deleteShape(posId);
    /* On to the next shape, so the list stays open while there is one. */
    setPosId(positions.find((p) => p.kind === 'custom' && p.id !== posId)?.id ?? null);
  };

  const playScale = () => {
    tap();
    /* A scale with two forms goes up in one and comes back down in the other. */
    const run = (notes: (steps: number[]) => number[]) => {
      const up = notes(sc.steps);
      const back = down ? notes(down).reverse() : [];
      playRun([...up, ...(back[0] === up[up.length - 1] ? back.slice(1) : back)], bass);
    };
    /* A shape plays all of its own notes, low to high, so each one sounds different. */
    if (pos) return run((steps) => positionNotes(pos, root, steps, tun));
    /* All notes: from the lowest root on the neck, one octave. */
    let low = Infinity;
    tun.forEach((m) => { for (let x = m; x <= m + 4; x++) if (mod12(x - root) === 0 && x < low) low = x; });
    if (!isFinite(low)) low = tun[0] + mod12(root - tun[0]);
    run((steps) => [...steps.map((x) => low + x), low + 12]);
  };
  /* Chords numbers the chords of the way up, so one from the way down opens by its name. */
  const openChord = (c: Chord, i: number, wayDown: boolean) => {
    tap();
    const parts = wayDown ? chordParts(c.ints) : null;
    app.showChord(parts ? { root: c.pc, bass: 'Root', ...parts } : i);
    router.navigate('/chords');
  };
  const playChordC = (pos2: { pos: [number, number][] } | null, c: { pc: number; ints: number[] }) => {
    tap();
    playChord(pos2 ? pos2.pos.map(([s, f]) => tun[s] + f) : c.ints.map((i) => 48 + c.pc + i), bass);
  };

  const chordGrid = (chords: Chord[], wayDown = false) => (
    <View style={st.chordGrid}>
      {chords.map((c, i) => {
        const v = defaultVoicing(tun, c, bass);
        return (
          <ChordCard
            key={c.name + i}
            name={c.name}
            num={c.num}
            pos={v ? v.pos : null}
            tun={tun}
            rootPc={c.pc}
            flats={tri.flats}
            lefty={lefty}
            bass={bass}
            onPress={() => openChord(c, i, wayDown)}
            onAdd={v ? () => { tap(); app.addToProgression({ name: c.name, num: c.num ?? '', root: c.pc, ints: c.ints, pos: v.pos }); } : undefined}
            onPlay={() => playChordC(v, c)}
            width={cardW}
          />
        );
      })}
    </View>
  );

  const playButton = <SmallButton accent title={pos ? '▶  Play shape' : '▶  Play scale'} onPress={playScale} />;

  const picker = { positions, selected: pos, onSelect: setPosId, onNew: startShape, onEdit: editShape, onDelete: deleteShape };
  const shapeButtons = making ? <ShapeButtons row={landscape} shape={making} onCancel={cancelShape} onClear={() => { tap(); setDraft({ ...making, cells: [] }); }} onSave={saveShape} /> : null;
  const hidden = own.length - positions.filter((p) => p.kind === 'custom').length;

  if (landscape) {
    return (
      <FullNeck title={`${noteName(root, tri.flats)} ${sc.name}`} tun={tun} dots={dots} lefty={lefty} onCellPress={making ? tapNote : undefined}>
        {down ? <View><Text style={st.key}>↑ Ascending</Text><Text style={[st.key, { color: colors.down }]}>↓ Descending</Text></View> : null}
        {shapeButtons ?? <ShapePicker row {...picker} />}
        {playButton}
      </FullNeck>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <ScreenHeader title="Scales" />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[st.page, pageWidth]}>
        <ScaleSteps root={root} steps={sc.steps} flats={tri.flats} title={down && '↑ Ascending'} next={next === null || goingDown ? null : mod12(next)} />
        {down ? <ScaleSteps root={root} steps={down} flats={tri.flats} title="↓ Descending" down next={next !== null && goingDown ? mod12(next) : null} /> : null}
        {making ? (
          <ShapeNamePanel
            title={own.some((x) => x.id === making.id) ? 'Edit shape' : 'New shape'}
            name={making.name}
            placeholder={freeName(app.shapes, making)}
            onChange={(name) => setDraft({ ...making, name })}
          />
        ) : <ShapePicker {...picker} />}
        {hidden && !making ? <Hint>{hidden === 1 ? 'One of your shapes is' : `${hidden} of your shapes are`} too wide to fit on the neck in this key.</Hint> : null}

        <View style={st.neck}>
          <Fretboard tun={tun} dots={dots} lefty={lefty} {...neck} onCellPress={making ? tapNote : undefined} focusFret={making ? null : pos ? Math.round((pos.lo + pos.hi) / 2) : 0} />
        </View>
        {shapeButtons}
        <View style={st.row}>
          <FullNeckButton style={{ flex: 1 }} />
          <View style={{ flex: 1 }}>{playButton}</View>
        </View>

        <Label>{triDown ? 'Chords going up' : 'Chords in this key'}</Label>
        {chordGrid(tri.chords)}
        {triDown ? <Label style={{ color: colors.down }}>Chords going down</Label> : null}
        {triDown ? chordGrid(triDown.chords, true) : null}
        <Hint>Tap a chord to open all its shapes.</Hint>
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  page: { padding: 16, gap: 12, paddingBottom: 32 },
  key: { fontFamily: fonts.label, fontSize: 13, lineHeight: 18, color: colors.neonSoft },
  row: { flexDirection: 'row', gap: 10 },
  chordGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  neck: { borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: 'rgba(6,11,28,0.8)', paddingVertical: 6, overflow: 'hidden' },
});
