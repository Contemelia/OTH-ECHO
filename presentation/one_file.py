"""Packs the whole logo story into one HTML file that runs by double-click, without internet and without the other files.

Usage: python one_file.py            writes guardian_story.html next to this script
Run it again after every change to the story.
"""
import base64
import pathlib
import re

here = pathlib.Path(__file__).resolve().parent
sounds = here.parent / 'prototype' / 'public' / 'audio'
if sounds.is_dir():      # the voices of the prototype, so that the page needs no server to play them
    lines = [f'  {sound.stem}: "{base64.b64encode(sound.read_bytes()).decode("ascii")}",\n' for sound in sorted(sounds.glob('l*.mp3'))]
    (here / 'voices.js').write_text('// Written by one_file.py from ../prototype/public/audio\nconst VOICES = {\n' + ''.join(lines) + '};\n', encoding = 'utf-8', newline = '\n')
page = (here / 'index.html').read_text(encoding = 'utf-8')


def font(match):
    data = base64.b64encode((here / match.group(1)).read_bytes()).decode('ascii')
    return f'url(data:font/woff2;base64,{data})'


def script(match):
    code = (here / match.group(1)).read_text(encoding = 'utf-8').replace('</script', '<\\/script')
    return f'<script>\n{code}\n</script>'


page = re.sub(r'url\((fonts/[^)]+)\)', font, page)
page = re.sub(r'<script src="([^"]+)"></script>', script, page)
target = here / 'guardian_story.html'
target.write_text(page, encoding = 'utf-8', newline = '\n')
print(target.name, round(target.stat().st_size / 1024), 'KB')
