"""Renders the logo story picture by picture in headless Chrome on the graphics card.

Usage: python film.py <out folder> --at 1.5,4,12.3 [--width 960]     single pictures at story times
       python film.py <out folder> --ffmpeg <path> [--fps 30]        the whole film as logo_story.mp4
"""
import argparse
import http.server
import pathlib
import shutil
import subprocess
import tempfile
import threading
import urllib.parse

here = pathlib.Path(__file__).resolve().parent
ask = argparse.ArgumentParser()
ask.add_argument('out', type = pathlib.Path)
ask.add_argument('--at')
ask.add_argument('--fps', default = '30')
ask.add_argument('--width', default = '1920')
ask.add_argument('--ffmpeg')
arguments = ask.parse_args()
place = arguments.out if arguments.at else arguments.out / 'frames'
if not arguments.at:
    shutil.rmtree(place, ignore_errors = True)
place.mkdir(parents = True, exist_ok = True)
finished = threading.Event()
trouble, ends = [], []


class Desk(http.server.SimpleHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'

    def __init__(self, *rest, **more):
        super().__init__(*rest, directory = str(here), **more)

    def log_message(self, *rest):
        pass

    def do_POST(self):
        body = self.rfile.read(int(self.headers.get('Content-Length') or 0))
        link = urllib.parse.urlparse(self.path)
        if link.path == '/frame':
            name = urllib.parse.parse_qs(link.query)['id'][0]
            if not name.replace('.', '').isalnum():
                return self.send_error(400)
            (place / f'{name}.jpg').write_bytes(body)
        elif link.path == '/log':
            text = body.decode('utf-8', 'replace')
            print(text, flush = True)
            if text.startswith('ERROR'):
                trouble.append(text)
                finished.set()
        elif link.path == '/done':
            ends.append(1)
            if len(ends) == len(shares):
                finished.set()
        self.send_response(200)
        self.send_header('Content-Length', '0')
        self.end_headers()


class Server(http.server.ThreadingHTTPServer):
    request_queue_size = 128

    def handle_error(self, *rest):
        pass  # Chrome closes its connections at the end


server = Server(('127.0.0.1', 0), Desk)
threading.Thread(target = server.serve_forever, daemon = True).start()
query = f'render=1&fps={arguments.fps}&w={arguments.width}' + (f'&at={arguments.at}' if arguments.at else '')
shares = [''] if arguments.at else [f'&share={n}/3' for n in range(3)]        # three browsers side by side, each draws a third of the film
with tempfile.TemporaryDirectory(ignore_cleanup_errors = True) as profile:
    browsers = [subprocess.Popen(['C:/Program Files/Google/Chrome/Application/chrome.exe', '--headless=new', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--disable-background-timer-throttling', '--mute-audio', '--no-first-run',
        '--window-size=1920,1080', f'--user-data-dir={profile}/{number}', f'http://127.0.0.1:{server.server_port}/index.html?{query}{share}'], stdout = subprocess.DEVNULL, stderr = subprocess.DEVNULL)
        for number, share in enumerate(shares)]
    done = finished.wait(timeout = 900)
    for browser in browsers:
        browser.terminate()
        browser.wait(timeout = 20)
print('finished' if done and not trouble else 'stopped', len(list(place.glob('*.jpg'))), 'pictures')

if arguments.ffmpeg and done and not trouble:
    target = arguments.out / 'logo_story.mp4'
    subprocess.run([arguments.ffmpeg, '-y', '-loglevel', 'error', '-framerate', arguments.fps, '-i', str(place / '%05d.jpg'),
        '-vf', 'scale=1920:1080:in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-x264-params', 'aq-mode=3',
        '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-movflags', '+faststart', str(target)], check = True)
    print(target.name, round(target.stat().st_size / 1024), 'KB')
