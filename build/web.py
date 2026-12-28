"""Stage the static site and only the browser-safe desktop panel dependencies."""
import argparse
import http.server
import functools
import tempfile
import shutil
from pathlib import Path

root=Path(__file__).resolve().parents[1]

def stage(dest):
    shutil.copytree(root/'site',dest)
    ui=dest/'desktop'
    ui.mkdir()
    for name in ('desk.js','desk.css','pixels.js','planner.js'):
        shutil.copyfile(root/'ui'/name,ui/name)

if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--serve',action='store_true',help='Preview on loopback port 8080')
    args=cli.parse_args()
    if args.serve:
        with tempfile.TemporaryDirectory() as d:
            folder=Path(d)/'pages'
            stage(folder)
            handler=functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(folder))
            with http.server.ThreadingHTTPServer(('127.0.0.1',8080),handler) as http:
                print('http://127.0.0.1:8080/',flush=True)
                http.serve_forever()
    else:
        stage(root/'work'/'pages')
