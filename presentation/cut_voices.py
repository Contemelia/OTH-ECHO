"""Cuts the voices of the prototype for the story, makes the ringtone and writes voices.js.

Usage: python cut_voices.py --ffmpeg ffmpeg
first = the scammer in the first triangle
step  = she picks up in the second triangle and Guardian steps in
chart = the same call goes on next to the flowchart
Only whole sentences, normal speed, natural pauses. The start and end of every word were read from the spectrogram of
each clip. The ringtone is our own small tune.
"""
import argparse, array, base64, json, math, pathlib, subprocess, tempfile, wave

here = pathlib.Path(__file__).resolve().parent
ask = argparse.ArgumentParser()
ask.add_argument('--ffmpeg', default = 'ffmpeg')
ask.add_argument('--sounds', type = pathlib.Path, default = here.parent / 'prototype' / 'public' / 'audio')
arguments = ask.parse_args()
RATE = 24000
HEARD = {
    'l03': '0.05-0.40 0.52-0.75 0.78-1.36 1.45-1.52 1.53-1.87 1.90-1.96 1.98-2.42 2.48-2.53 2.54-2.76 2.78-3.14 3.16-3.48 3.50-3.80 3.88-4.15 4.21-4.66',
    'l06': '0.02-0.19 0.24-0.36 0.62-1.25 1.40-1.84 1.86-2.09 2.09-2.12 2.12-2.25',
    'l07': '0.03-0.05 0.16-0.50 0.57-0.72 0.74-0.84 0.86-0.92 0.93-1.30 1.41-1.72 1.72-1.91 1.93-2.40 2.48-2.75 2.75-2.90 2.90-2.99 2.99-3.32',
    'l10': '0.07-0.55 0.61-0.72 0.75-0.82 0.90-1.27 1.34-1.43 1.46-1.50 1.56-1.95 2.04-2.38 2.41-2.51 2.55-2.93 2.95-3.08 3.08-3.42 3.42-3.49',
    'l18': '0.08-0.24 0.24-0.78 0.80-1.25 1.34-1.49 1.51-1.66 1.68-1.77 1.78-1.98 2.00-2.27',
    'l19': '0.07-0.15 0.20-0.45 0.50-0.95 0.98-1.23 1.33-1.53 1.53-1.77 1.77-1.86 1.86-2.20 2.20-2.51',
}
# clip, who speaks, first word used, the words on the screen (| = next bubble, * = important word), pause before the line
FIRST = [
    ('l03', 'scammer', 0, "Oma, it's *Lukas! | I *crashed the car. | I need *twenty *thousand euros bail, *today!", 0),
    ('l06', 'maria', 0, 'Oh God, *Lukas! What do I do?', 0.35),
    ('l07', 'scammer', 0, "A *courier picks up the *cash. | *Don't *tell anyone!", 0.35),
]
STEP = [('l03', 'scammer', 0, "Oma, it's *Lukas!", 0), ('l10', 'guardian', 0, 'Maria, this is *Guardian.', 0.3)]
CHART = [                                                                # the story stops after each of the first three lines, so every step can be explained
    ('l03', 'scammer', 0, "Oma, it's *Lukas!", 0.8),
    ('l03', 'scammer', 3, 'I *crashed the car. | I need *twenty *thousand euros bail, *today!', 1.0),
    ('l07', 'scammer', 0, 'A *courier picks up the *cash.', 1.0),
    ('l10', 'guardian', 4, "It's a *scam. | Lukas is *safe.", 1.2),
    ('l18', 'ai', 2, 'And *how will I know him?', 0.45),
    ('l19', 'scammer', 0, 'A *grey *Skoda car.', 0.4),
]


def read(path):
    with wave.open(str(path)) as sound:
        return [value / 32768 for value in array.array('h', sound.readframes(sound.getnframes()))]


def write(path, data):
    with wave.open(str(path), 'wb') as sound:
        sound.setnchannels(1); sound.setsampwidth(2); sound.setframerate(RATE)
        sound.writeframes(array.array('h', [round(max(-1, min(1, value)) * 32767) for value in data]).tobytes())


def quietest(data, a, b):                                                # the quietest moment between two times: here the cut cannot be heard
    step = int(0.008 * RATE); spots = range(max(0, int(a * RATE)), max(int(a * RATE) + 1, min(len(data) - step, int(b * RATE))), step // 2)
    return min(spots, key = lambda i: sum(v * v for v in data[i:i + step])) / RATE + 0.004


def cut(clip, first, text, phone, folder):
    subprocess.run([arguments.ffmpeg, '-y', '-loglevel', 'error', '-i', str(arguments.sounds / f'{clip}.mp3')] + (['-af', 'highpass=f=230,lowpass=f=5200'] if phone else []) + ['-ac', '1', '-ar', str(RATE), str(folder / 'in.wav')], check = True)
    data = read(folder / 'in.wav'); words = [tuple(map(float, part.split('-'))) for part in HEARD[clip].split()]
    parts = [part.split() for part in text.split('|')]; count = sum(map(len, parts)); last = first + count
    begin = quietest(data, words[first][0] - 0.08, words[first][0] - 0.02) if first else 0
    end = quietest(data, max(words[last - 1][1], words[last][0] - 0.09), words[last][0] - 0.01) if last < len(words) else len(data) / RATE
    piece = data[int(begin * RATE):int(end * RATE)]; fade, out = int(0.012 * RATE), int((0.035 if last < len(words) else 0.012) * RATE)
    if first: piece[:fade] = [v * i / fade for i, v in enumerate(piece[:fade])]
    piece[-out:] = [v * (out - i) / out for i, v in enumerate(piece[-out:])]
    level = (sum(v * v for v in piece) / len(piece)) ** 0.5; gain = min(0.15 / level, 0.92 / max(map(abs, piece)))
    return [v * gain for v in piece], [w[0] - begin for w in words[first:last]], parts, begin, end


def build(script):
    sound, lines = [0.0] * int(0.03 * RATE), []
    with tempfile.TemporaryDirectory() as folder:
        for clip, who, first, text, pause in script:
            piece, at, parts, a, b = cut(clip, first, text, who == 'scammer', pathlib.Path(folder)); sound += [0.0] * int(pause * RATE); begin = len(sound) / RATE; sound += piece; times = iter(at)
            lines.append({'who': who, 'begin': round(begin, 3), 'end': round(len(sound) / RATE, 3), 'parts': [[[w.lstrip('*'), round(begin + max(0, next(times)), 3), int(w.startswith('*'))] for w in part] for part in parts]})
            print(clip, f'{a:.2f}-{b:.2f}'.ljust(10), who.ljust(9), f'{begin:6.2f} to {len(sound) / RATE:6.2f}', ' '.join(w[0] for part in lines[-1]['parts'] for w in part))
        sound += [0.0] * int(0.1 * RATE); write(pathlib.Path(folder) / 'all.wav', sound); raw = (pathlib.Path(folder) / 'all.wav').read_bytes()
    return {'lines': lines, 'sound': base64.b64encode(raw).decode('ascii')}


def ringtone():                                                          # one round lasts as long as the phone on the screen needs to shake once and rest: 2 pi / 4.2 seconds
    long = int(2 * math.pi / 4.2 * RATE); out = [0.0] * long; beat = 0.117
    for n, (note, loud) in enumerate([(76, 1), (80, 0.8), (83, 0.9), (88, 1), (83, 0.7), (85, 0.9), (80, 0.75), (76, 0.9)]):      # E G# B E, B C# G# E, played on small bars of wood
        tone = 440 * 2 ** ((note - 69) / 12); start = int(n * beat * RATE)
        for i in range(int(0.75 * RATE)):
            t = i / RATE; v = loud * (math.sin(2 * math.pi * tone * t) * math.exp(-7.5 * t) + 0.32 * math.sin(2 * math.pi * 3.93 * tone * t) * math.exp(-26 * t) + 0.12 * math.sin(2 * math.pi * 9.5 * tone * t) * math.exp(-70 * t)) * min(1, t / 0.0015)
            out[(start + i) % long] += v                                 # the end of a note rings into the next round, so the loop has no seam
    top = max(map(abs, out))
    with tempfile.TemporaryDirectory() as folder:
        write(pathlib.Path(folder) / 'ring.wav', [0.4 * v / top for v in out]); raw = (pathlib.Path(folder) / 'ring.wav').read_bytes()
    print('ringtone', round(long / RATE, 3), 's'); return {'lines': [], 'sound': base64.b64encode(raw).decode('ascii')}


voices = {'first': build(FIRST), 'step': build(STEP), 'chart': build(CHART), 'ring': ringtone()}
(here / 'voices.js').write_text('// Written by cut_voices.py from ../prototype/public/audio\nconst VOICES = ' + json.dumps(voices, ensure_ascii = False) + ';\n', encoding = 'utf-8', newline = '\n')
print('voices.js', round((here / 'voices.js').stat().st_size / 1024), 'KB')
