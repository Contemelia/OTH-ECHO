"""Cuts the voices of the prototype for the story and writes voices.js.

Usage: python cut_voices.py --ffmpeg ffmpeg
first = the scammer's first line in the first triangle, 1.2 times as fast
step  = she picks up in the second triangle and Guardian steps in, 1.5 times as fast
chart = the same call next to the flowchart, 1.6 times as fast; pauses are removed everywhere
The start and end of every word were measured with the offline speech recogniser of Windows.
"""
import argparse, array, base64, json, pathlib, subprocess, tempfile, wave

here = pathlib.Path(__file__).resolve().parent
ask = argparse.ArgumentParser()
ask.add_argument('--ffmpeg', default = 'ffmpeg')
ask.add_argument('--sounds', type = pathlib.Path, default = here.parent / 'prototype' / 'public' / 'audio')
arguments = ask.parse_args()
TEMPO, RATE = 1.6, 24000
HEARD = {
    'l03': '0.00-0.40 0.48-0.75 0.77-1.36 1.38-1.45 1.45-1.83 1.83-1.90 1.90-2.30 2.48-2.53 2.53-2.72 2.72-3.06 3.06-3.43 3.43-3.74 3.74-4.05 4.10-4.61',
    'l06': '0.00-0.19 0.22-0.36 0.60-1.25 1.37-1.84 1.84-2.09 2.09-2.12 2.12-2.25',
    'l07': '0.00-0.05 0.05-0.50 0.50-0.72 0.72-0.81 0.81-0.88 0.88-1.30 1.41-1.72 1.72-1.91 1.93-2.40 2.48-2.75 2.75-2.90 2.90-2.99 2.99-3.32',
    'l10': '0.00-0.35 0.55-0.70 0.70-0.81 0.81-1.27 1.29-1.43 1.43-1.50 1.50-1.95 2.00-2.38 2.38-2.51 2.51-2.93 2.95-3.08 3.08-3.42 3.42-3.49',
    'l15': '0.00-0.61 0.65-1.11 1.11-1.58 1.58-2.04 2.04-2.36 2.36-2.44 2.44-2.92 2.92-3.31 3.31-3.51 3.51-3.59 3.59-3.76 3.76-3.92 3.92-4.02 4.02-4.24 4.24-4.33 4.33-4.64',
    'l16': '0.00-0.66 0.66-0.82 0.82-1.08 1.08-1.18 1.18-1.57',
    'l18': '0.00-0.24 0.24-0.78 0.78-1.12 1.12-1.49 1.49-1.64 1.66-1.72 1.72-1.96 1.99-2.27',
    'l19': '0.00-0.07 0.07-0.45 0.45-0.91 0.91-1.23 1.33-1.53 1.53-1.77 1.77-1.86 1.86-2.20 2.20-2.51',
    'l21': '0.00-0.35 0.35-0.73 0.84-0.99 1.02-1.39 1.39-1.67 1.67-1.79 1.79-1.85 1.85-2.49',
    'l28': '0.00-0.51 0.63-0.82 0.82-1.29 1.31-1.46 1.46-1.82 1.82-1.89 1.89-2.42 2.44-2.59 2.59-2.89 2.99-3.25 3.25-3.32 3.32-3.88 3.88-4.20 4.20-4.33 4.33-4.52 4.52-5.04 5.04-5.20 5.20-5.48 5.48-5.65',
}
# clip, who speaks, first word used, the words on the screen (| = next bubble, * = important word)
FIRST = [('l03', 'scammer', 0, "Oma, it's *Lukas! | I *crashed the car. | I need *twenty *thousand euros!")]
STEP = [
    ('l03', 'scammer', 0, "Oma, it's *Lukas!"),
    ('l03', 'scammer', 7, 'I need *twenty *thousand euros!'),
    ('l06', 'maria', 0, 'Oh God, Lukas!'),
    ('l10', 'guardian', 0, "Maria, this is *Guardian. | It's a *scam."),
]
CHART = [
    ('l03', 'scammer', 0, "Oma, it's *Lukas! | I *crashed the car. | I need *twenty *thousand euros!"),
    ('l07', 'scammer', 0, "A *courier picks up the cash. | Don't *tell anyone!"),
    ('l10', 'guardian', 7, "Lukas is *safe. | I'll *handle it."),
    ('l15', 'ai', 4, "What's the courier's name?"),
    ('l16', 'scammer', 0, '*Markovi\u0107. | He comes at *five.'),
    ('l28', 'guardian', 0, "Maria, you're *safe. | I've informed the *police, | your *bank | and the *cybercrime *unit."),
]


def read(path):
    with wave.open(str(path)) as sound:
        data = array.array('h', sound.readframes(sound.getnframes()))
        return [value / 32768 for value in data], sound.getframerate()


def write(path, data, rate):
    with wave.open(str(path), 'wb') as sound:
        sound.setnchannels(1); sound.setsampwidth(2); sound.setframerate(rate)
        sound.writeframes(array.array('h', [round(max(-1, min(1, value)) * 32767) for value in data]).tobytes())


def onset(data, rate):
    top = max(abs(value) for value in data)
    return next(i for i, value in enumerate(data) if abs(value) > 0.08 * top) / rate


def cut(clip, first, text, tempo, phone, folder):
    subprocess.run([arguments.ffmpeg, '-y', '-loglevel', 'error', '-i', str(arguments.sounds / f'{clip}.mp3'), '-ac', '1', '-ar', '44100', str(folder / 'in.wav')], check = True)
    data, rate = read(folder / 'in.wav'); words = [tuple(map(float, part.split('-'))) for part in HEARD[clip].split()]
    parts = [part.split() for part in text.split('|')]; count = sum(map(len, parts)); used = words[first:first + count]
    pieces, begin = [], used[0][0] - (0.02 if first and used[0][0] - words[first - 1][1] > 0.02 else 0)
    for i, (a, b) in enumerate(used):                                    # a pause of more than 0.07 s becomes 0.05 s
        if i + 1 == count: following = words[first + count][0] if first + count < len(words) else b + 0.08; pieces.append((max(0, begin), min(following, b + 0.05), None))
        elif used[i + 1][0] - b > 0.07: pieces.append((max(0, begin), b + 0.025, None)); begin = used[i + 1][0] - 0.025
    out, starts, fade = [], [], int(0.005 * rate)
    for a, b, _ in pieces:
        starts += [(len(out) / rate + w[0] - a) for w in used if a - 1e-6 <= w[0] < b]
        piece = data[int(a * rate):int(b * rate)]
        for i in range(min(fade, len(piece) // 2)): piece[i] *= i / fade; piece[-1 - i] *= i / fade
        out += piece
    write(folder / 'cut.wav', out, rate)
    chain = ([f'rubberband=tempo={tempo}:formant=preserved:pitchq=quality'] if tempo != 1 else []) + (['highpass=f=300', 'lowpass=f=3600'] if phone else [])      # a telephone, only Guardian's private words stay clear
    subprocess.run([arguments.ffmpeg, '-y', '-loglevel', 'error', '-i', str(folder / 'cut.wav'), '-af', ','.join(chain + [f'aresample={RATE}']), '-ac', '1', str(folder / 'out.wav')], check = True)
    done, _ = read(folder / 'out.wav'); late = onset(done, RATE) - onset(out, rate) / tempo; done = done[int(late * RATE):] if late > 0 else [0.0] * int(-late * RATE) + done
    done = done[:int(len(out) / rate / tempo * RATE) + 1]; loud = sorted(abs(v) for v in done); level = (sum(v * v for v in done) / len(done)) ** 0.5; gain = min(0.17 / level, 0.94 / loud[-1])
    assert len(starts) == count, (clip, len(starts), count)
    return [v * gain for v in done], [s / tempo for s in starts], parts, late


def build(script, tempo):
    sound, lines = [0.0] * int(0.03 * RATE), []
    with tempfile.TemporaryDirectory() as folder:
        for n, (clip, who, first, text) in enumerate(script):
            data, at, parts, late = cut(clip, first, text, tempo, who != 'guardian', pathlib.Path(folder))
            if n: sound += [0.0] * int((0.1 if who == 'guardian' else 0.03) * RATE)
            begin = len(sound) / RATE; sound += data; times = iter(at)
            lines.append({'who': who, 'begin': round(begin, 3), 'end': round(len(sound) / RATE, 3), 'parts': [[[w.lstrip('*'), round(begin + next(times), 3), int(w.startswith('*'))] for w in part] for part in parts]})
            print(clip, who.ljust(9), f'{begin:6.2f} to {len(sound) / RATE:6.2f}', f'shift {late * 1000:4.0f} ms', ' '.join(w[0] for part in lines[-1]['parts'] for w in part))
        write(pathlib.Path(folder) / 'all.wav', sound, RATE); raw = (pathlib.Path(folder) / 'all.wav').read_bytes()
    return {'lines': lines, 'sound': base64.b64encode(raw).decode('ascii')}


voices = {'first': build(FIRST, 1.2), 'step': build(STEP, 1.5), 'chart': build(CHART, TEMPO)}
(here / 'voices.js').write_text('// Written by cut_voices.py from ../prototype/public/audio\nconst VOICES = ' + json.dumps(voices, ensure_ascii = False) + ';\n', encoding = 'utf-8', newline = '\n')
print('voices.js', round((here / 'voices.js').stat().st_size / 1024), 'KB')
