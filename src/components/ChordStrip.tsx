/** The progression as a row of chord charts. Tap to select, hold and drag to reorder. */
import React, { useEffect, useMemo, useState } from 'react';
import { PanResponder, Pressable, ScrollView, StyleSheet, Text, View, type ScrollViewInstance } from 'react-native';
import { barsLabel, type ProgressionChord } from '../state/songs';
import { colors, fonts, glow } from '../ui/theme';
import { ChordChart } from './ChordChart';

const SLOT_W = 104;
const GAP = 8;
const STRIDE = SLOT_W + GAP;
const PAD = 6;
const EDGE = 28;

interface Drag {
  from: number;
  to: number;
  /** How far the chord has been carried, including any scrolling of the strip. */
  dx: number;
}

interface Handlers {
  count: number;
  onMove: (from: number, to: number) => void;
  onDragging: (dragging: boolean) => void;
}

/** Follows the finger from picking a chord up to putting it down. Lives as long as the strip. */
class Dragger {
  private drag: Drag | null = null;
  /** True once the pan responder has taken over from the pressed chord. */
  private moving = false;
  private finger = 0;
  private scrollX = 0;
  private startX = 0;
  private viewW = 0;
  private timer: ReturnType<typeof setInterval> | undefined;
  private scroller: ScrollViewInstance | null = null;
  private handlers: Handlers | null = null;

  constructor(private show: (d: Drag | null) => void) {}

  readonly pan = PanResponder.create({
    onMoveShouldSetPanResponderCapture: () => !!this.drag,
    onPanResponderGrant: () => { this.moving = true; },
    onPanResponderMove: (_, m) => { this.finger = m.dx; this.update(); },
    onPanResponderRelease: () => this.drop(),
    onPanResponderTerminate: () => this.drop(),
    onPanResponderTerminationRequest: () => false,
    onShouldBlockNativeResponder: () => true,
  });

  readonly attach = (view: ScrollViewInstance | null) => { this.scroller = view; };
  readonly scrolled = (x: number) => { this.scrollX = x; };
  readonly resized = (w: number) => { this.viewW = w; };
  readonly use = (h: Handlers) => { this.handlers = h; };
  readonly dispose = () => clearInterval(this.timer);

  readonly lift = (i: number) => {
    this.drag = { from: i, to: i, dx: 0 };
    this.finger = 0;
    this.startX = this.scrollX;
    clearInterval(this.timer);
    this.timer = setInterval(() => this.autoScroll(), 16);
    this.show(this.drag);
    this.handlers?.onDragging(true);
  };

  /** Let go without moving: the pan never took over, so the chord has to be put down here. */
  readonly letGo = () => { setTimeout(() => { if (!this.moving) this.drop(); }, 60); };

  private update() {
    if (!this.drag) return;
    const dx = this.finger + this.scrollX - this.startX;
    const last = (this.handlers?.count ?? 1) - 1;
    const to = Math.max(0, Math.min(last, this.drag.from + Math.round(dx / STRIDE)));
    this.drag = { ...this.drag, dx, to };
    this.show(this.drag);
  }

  /** Holding a chord at either end scrolls the strip. */
  private autoScroll() {
    if (!this.drag || !this.moving) return;
    const left = PAD + this.drag.from * STRIDE + this.drag.dx - this.scrollX;
    const max = Math.max(0, (this.handlers?.count ?? 0) * STRIDE - GAP + PAD * 2 - this.viewW);
    const step = left < -EDGE ? -8 : left + SLOT_W > this.viewW + EDGE ? 8 : 0;
    const x = Math.max(0, Math.min(max, this.scrollX + step));
    if (!step || x === this.scrollX) return;
    this.scrollX = x;
    this.scroller?.scrollTo({ x, animated: false });
    this.update();
  }

  private drop() {
    clearInterval(this.timer);
    const d = this.drag;
    this.drag = null;
    this.moving = false;
    if (!d) return;
    this.show(null);
    this.handlers?.onDragging(false);
    if (d.to !== d.from) this.handlers?.onMove(d.from, d.to);
  }
}

export function ChordStrip({ chords, tun, lefty, bass, selected, playing, onSelect, onRemove, onMove, onLift, onDragging }: {
  chords: ProgressionChord[];
  tun: number[];
  lefty: boolean;
  bass: boolean;
  selected: string | null;
  /** Index of the chord playing now, or -1. */
  playing: number;
  onSelect: (id: string) => void;
  onRemove: (p: ProgressionChord) => void;
  onMove: (from: number, to: number) => void;
  /** A chord was picked up. */
  onLift: () => void;
  /** The page must not scroll while a chord is being carried. */
  onDragging: (dragging: boolean) => void;
}) {
  const [drag, setDrag] = useState<Drag | null>(null);
  const [dragger] = useState(() => new Dragger(setDrag));
  useEffect(() => dragger.use({ count: chords.length, onMove, onDragging }));
  useEffect(() => dragger.dispose, [dragger]);

  const charts = useMemo(
    () => chords.map((p) => <ChordChart key={p.id} pos={p.pos.filter((x) => x[0] < tun.length)} tun={tun} rootPc={p.root} lefty={lefty} bass={bass} />),
    [chords, tun, lefty, bass],
  );
  /** Chords between the old and the new place step aside. */
  const shift = (i: number) => {
    if (!drag) return 0;
    if (i === drag.from) return drag.dx;
    if (i > drag.from && i <= drag.to) return -STRIDE;
    if (i < drag.from && i >= drag.to) return STRIDE;
    return 0;
  };

  return (
    <ScrollView
      ref={(view) => dragger.attach(view)}
      horizontal
      scrollEnabled={!drag}
      showsHorizontalScrollIndicator={false}
      scrollEventThrottle={16}
      onScroll={(e) => dragger.scrolled(e.nativeEvent.contentOffset.x)}
      onLayout={(e) => dragger.resized(e.nativeEvent.layout.width)}
      contentContainerStyle={{ paddingVertical: 12, paddingHorizontal: PAD }}
    >
      <View style={st.row} {...dragger.pan.panHandlers}>
        {chords.map((p, i) => {
          const held = drag?.from === i;
          return (
            <Pressable
              key={p.id}
              accessibilityRole="button"
              accessibilityState={{ selected: selected === p.id }}
              accessibilityLabel={`${p.name}, ${barsLabel(p.bars ?? 1)}`}
              accessibilityHint="Selects the chord, to move it or change its length"
              delayLongPress={280}
              onPress={() => onSelect(p.id)}
              onLongPress={() => { onLift(); dragger.lift(i); }}
              onPressOut={dragger.letGo}
              style={[st.slot, selected === p.id && st.on, playing === i && st.playing, { transform: [{ translateX: shift(i) }, { scale: held ? 1.06 : 1 }] }, held && st.held]}
            >
              <Text style={st.name} numberOfLines={1}>{p.name}</Text>
              {charts[i]}
              <Text style={st.bars}>{barsLabel(p.bars ?? 1)}</Text>
              <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${p.name}`} hitSlop={10} onPress={() => onRemove(p)} style={st.remove}>
                <Text style={{ color: colors.text, fontSize: 12 }}>✕</Text>
              </Pressable>
            </Pressable>
          );
        })}
      </View>
    </ScrollView>
  );
}

const st = StyleSheet.create({
  row: { flexDirection: 'row', gap: GAP },
  slot: { width: SLOT_W, alignItems: 'center', paddingTop: 8, paddingBottom: 6, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.panelSolid },
  on: { borderColor: 'rgba(147,197,253,0.8)', ...glow(colors.neon, 12, 0.7) },
  playing: { borderColor: '#22d3ee', ...glow('#22d3ee', 14, 0.8) },
  held: { zIndex: 2, borderColor: '#a5f3fc', ...glow('#22d3ee', 18, 0.9) },
  name: { fontFamily: fonts.bodySemi, fontSize: 15, color: colors.text, paddingHorizontal: 14 },
  bars: { fontFamily: fonts.label, fontSize: 12, color: colors.muted },
  remove: { position: 'absolute', top: -8, right: -6, width: 24, height: 24, borderRadius: 12, backgroundColor: '#0a1534', borderWidth: 1, borderColor: colors.borderStrong, alignItems: 'center', justifyContent: 'center' },
});
