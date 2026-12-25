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
SETS = {'guitar': (24, 27, 21), 'bass': (33, 23, 15)}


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


def tune(s, note):
    """Resamples a note so its first four partials, weighted by loudness, average out exactly in tune."""
    f = 440 * 2 ** ((note - 69) / 12)
    part = s[int(0.08 * SR):int(0.8 * SR)]
    size = 1 << 19
    spec = np.abs(np.fft.rfft(part * np.hanning(len(part)), size))
    off, weight = [], []
    for k in range(1, 5):
        lo, hi = (int(k * f * 2 ** (c / 1200) * size / SR) for c in (-60, 60))
        peak = lo + int(np.argmax(spec[lo:hi + 1]))
        off.append(1200 * np.log2(peak * SR / size / (k * f)))
        weight.append(spec[peak])
    cents = float(np.average(off, weights=weight))
    return np.interp(np.arange(0, len(s) - 1, 2 ** (-cents / 1200)), np.arange(len(s)), s), cents


def even_decay(s, note):
    """Evens out how long the notes ring: the SoundFont's nylon notes die away at very different speeds from
    one to the next. Each is steered to a fade that gets smoothly faster up the neck, as on a real guitar."""
    hop = SR // 100
    level = np.sqrt(np.convolve(s ** 2, np.ones(8 * hop) / (8 * hop), 'same')[::hop]) + 1e-9
    t = np.arange(len(level)) * hop / SR
    db = 20 * np.log10(level)
    rate = 6 + 18 * (note - 27) / 60  # dB per second
    lift = np.clip(np.interp(0.12, t, db) - rate * (t - 0.12) - db, -8, 14)
    lift[t < 0.12] = 0
    lift = np.convolve(np.pad(lift, 10, 'edge'), np.ones(21) / 21, 'valid')
    return s * 10 ** (np.interp(np.arange(len(s)) / SR, t, lift) / 20)


for name, (program, first, count) in SETS.items():
    with tempfile.TemporaryDirectory() as d:
        mid, wav = Path(d, 'n.mid'), Path(d, 'n.wav')
        mid.write_bytes(midi(program, [first + i * STEP for i in range(count)]))
        subprocess.run(['fluidsynth', '-ni', '-R', '0', '-C', '0', '-g', '0.6', '-r', str(SR), '-F', str(wav), sys.argv[1], str(mid)], check=True, stdout=subprocess.DEVNULL)
        with wave.open(str(wav)) as w:
            x = np.frombuffer(w.readframes(w.getnframes()), '<i2').reshape(-1, 2).astype(float).mean(axis=1) / 32768
    n = int(SLOT * SR)
    out, fixed = [], []
    for i in range(count):
        a = int(i * GAP * SR)
        s = x[a:a + n + SR // 5]
        on = np.argmax(np.abs(s) > np.abs(s).max() * 0.05)  # trim the silence before the pluck
        s, cents = tune(s[max(0, on - 32):], first + i * STEP)
        fixed.append(round(cents, 1))
        if name == 'guitar':
            s = even_decay(s, first + i * STEP)
        s = s[:n].copy()
        s /= np.sqrt((s[:SR // 2] ** 2).mean())  # even loudness from note to note
        fade = int(0.35 * SR)
        s[-fade:] *= np.linspace(1, 0, fade) ** 2
        out.append(s)
    y = np.concatenate(out)
    y *= 0.95 / np.abs(y).max()
    with wave.open(str(OUT / f'{name}.wav'), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((y * 32767).astype('<i2').tobytes())
    print(name, 'cents corrected per note:', fixed)
