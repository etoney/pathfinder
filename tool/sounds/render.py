"""Renders the bundled guitar and bass recordings (assets/sounds/*.wav) from the FluidR3 GM SoundFont (MIT).

Needs fluidsynth, numpy and FluidR3_GM.sf2 (Ubuntu package fluid-soundfont-gm):
    python3 tool/sounds/render.py /usr/share/sounds/sf2/FluidR3_GM.sf2

Each file is one mono 16-bit WAV: equal slots of SLOT seconds, one plucked note per slot, every STEP semitones.
src/audio/samples.ts reads them, so keep the numbers here and there the same.
"""
import subprocess, sys, tempfile, wave
from pathlib import Path
import numpy as np

SR, SLOT, STEP, GAP = 32000, 2.4, 3, 4.0
OUT = Path(__file__).resolve().parents[2] / 'assets' / 'sounds'
# name: (GM program, first MIDI note, number of notes)
SETS = {'guitar': (25, 27, 21), 'bass': (33, 23, 15)}


def varlen(n):
    out = [n & 0x7F]
    while n := n >> 7:
        out.insert(0, (n & 0x7F) | 0x80)
    return bytes(out)


def midi(program, notes):
    """480 ticks per quarter at 120 bpm = 960 ticks per second."""
    on, rest = int(960 * (SLOT + 0.2)), int(960 * (GAP - SLOT - 0.2))
    t = b'\x00' + bytes([0xC0, program])
    for i, n in enumerate(notes):
        t += varlen(rest if i else 0) + bytes([0x90, n, 100]) + varlen(on) + bytes([0x80, n, 0])
    t += varlen(960) + b'\xff\x2f\x00'
    return b'MThd' + (6).to_bytes(4, 'big') + bytes([0, 0, 0, 1, 1, 0xE0]) + b'MTrk' + len(t).to_bytes(4, 'big') + t


for name, (program, first, count) in SETS.items():
    with tempfile.TemporaryDirectory() as d:
        mid, wav = Path(d, 'n.mid'), Path(d, 'n.wav')
        mid.write_bytes(midi(program, [first + i * STEP for i in range(count)]))
        subprocess.run(['fluidsynth', '-ni', '-R', '0', '-C', '0', '-g', '0.6', '-r', str(SR), '-F', str(wav), sys.argv[1], str(mid)], check=True, stdout=subprocess.DEVNULL)
        with wave.open(str(wav)) as w:
            x = np.frombuffer(w.readframes(w.getnframes()), '<i2').reshape(-1, 2).astype(float).mean(axis=1) / 32768
    n = int(SLOT * SR)
    out = []
    for i in range(count):
        a = int(i * GAP * SR)
        s = x[a:a + n + SR // 5]
        on = np.argmax(np.abs(s) > np.abs(s).max() * 0.05)  # trim the silence before the pluck
        s = s[max(0, on - 32):][:n].copy()
        s /= np.sqrt((s[:SR // 2] ** 2).mean())  # even loudness from note to note
        fade = int(0.35 * SR)
        s[-fade:] *= np.linspace(1, 0, fade) ** 2
        out.append(s)
    y = np.concatenate(out)
    y *= 0.95 / np.abs(y).max()
    with wave.open(str(OUT / f'{name}.wav'), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((y * 32767).astype('<i2').tobytes())
    print(name, len(y) / n, 'notes, slot rms', [round(float(np.sqrt((s[:16000] ** 2).mean() )* 0.95 / np.abs(np.concatenate(out)).max()), 3) for s in out[:4]])
