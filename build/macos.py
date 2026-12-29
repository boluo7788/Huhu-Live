"""Assemble a Universal Mac application from the public, pinned pet only."""
import hashlib
import json
import os
import plistlib
import shutil
import subprocess as sp
import sys
import tempfile
import time
import zipfile
from pathlib import Path as P

ROOT = P(__file__).resolve().parents[1]
os.chdir(ROOT)
VERSION = json.loads(P('native/tauri.conf.json').read_text('utf8'))['version']
IDENTIFIER = 'io.github.boluo7788.huhu-live'
ARCHES = ['aarch64-apple-darwin', 'x86_64-apple-darwin']
TEMP = P(os.environ.get('RUNNER_TEMP', 'release')).resolve()
WORK = TEMP / 'mac-staging'
RES = WORK / 'Resources'
ZIP = TEMP / 'Huhu-Live-0.1.1-Windows-x64.zip'
DIGEST = 'ca729955e29d2d2bb97f35bdce155d5390c33d6a6e7d096c9b8dc6d01af63e26'


def run(*args):
    sp.run(args, check=True)


def digest(path):
    with path.open('rb') as src:
        return hashlib.file_digest(src, 'sha256').hexdigest()


def prepare():
    from PIL import Image
    if digest(ZIP) != DIGEST:
        raise ValueError('Unexpected Windows archive checksum')
    RES.mkdir(parents=True, exist_ok=False)
    with zipfile.ZipFile(ZIP) as z:
        for name in z.namelist():
            if not name.startswith('Huhu-Live/pets/huhu/'):
                continue
            dest = RES / name.split('/', 1)[1]
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_bytes(z.read(name))
    pet = RES / 'pets/huhu'
    lib = pet / 'library'
    clips = list(lib.glob('*.json'))
    if len(clips) != 31:
        raise ValueError('Expected 31 clips')
    for clip in clips:
        m = json.loads(clip.read_text())
        assert m['id'] == clip.stem and len(m['pages']) == (m['frames'] + 15) // 16
        assert (lib / m['video']).is_file() and (lib / m['thumb']).is_file()
        for page in m['pages']:
            with Image.open(lib / page) as image:
                assert image.width == m['size'] * 4 and image.height % m['size'] == 0
                assert 'A' in image.getbands()
    print('Verified all 31 clips and transparent atlases', flush=True)
    icons = P('native/icons')
    icons.mkdir(exist_ok=True)
    with Image.open(pet / 'poses/A.webp') as im:
        im = im.convert('RGBA')
        im.resize((512, 512), Image.Resampling.LANCZOS).save(icons / 'icon.png')
        im.resize((1024, 1024), Image.Resampling.LANCZOS).save(icons / 'icon.icns')
    (RES / 'tools').mkdir()
    for f in ['eco.py', 'importer.py', 'shots.txt', 'shots.en.txt']:
        shutil.copyfile(P('tools') / f, RES / 'tools' / f)
    for f in ['LICENSE', 'NOTICE.md', 'ASSETS-LICENSE.md']:
        shutil.copyfile(f, RES / f)


def smoke(app):
    with tempfile.TemporaryDirectory() as home:
        data = P(home) / 'Library/Application Support' / IDENTIFIER
        for attempt in range(2):
            log = data / 'work/startup.log'
            log.unlink(missing_ok=True)
            proc = sp.Popen([app / 'Contents/MacOS/huhu-live'], env=dict(os.environ, HOME=home))
            try:
                for _ in range(90):
                    if proc.poll() is not None:
                        raise RuntimeError(f'Unexpected exit {proc.returncode}')
                    if log.is_file() and log.read_text().endswith(' ready'):
                        break
                    time.sleep(1)
                else:
                    raise RuntimeError('Pet WebView did not report ready')
                pet = data / 'pets/huhu'
                assert len(list((pet / 'library').glob('*.json'))) == 31
                marker = pet / 'size.txt'
                if attempt:
                    assert marker.read_text() == '340'
                marker.write_text('340')
                time.sleep(3)
                assert proc.poll() is None
                print(f'Launch {attempt + 1} passed', flush=True)
            finally:
                if proc.poll() is None:
                    proc.terminate()
                    proc.wait(timeout=10)
                err = data / 'work/startup-error.log'
                if err.exists():
                    raise RuntimeError(err.read_text())


def package():
    out = P('release').resolve()
    out.mkdir(exist_ok=True)
    stage = WORK / 'disk'
    app = stage / 'Huhu-Live.app'
    contents = app / 'Contents'
    binary = contents / 'MacOS/huhu-live'
    binary.parent.mkdir(parents=True)
    run('lipo', '-create', *(P('native/target') / arch / 'release/huhu-live' for arch in ARCHES),
        '-output', binary)
    architectures = sp.check_output(['lipo', '-archs', binary], text=True).split()
    if set(architectures) != {'x86_64', 'arm64'}:
        raise ValueError(f'Unexpected architectures: {architectures}')
    print('Universal app verified', architectures, flush=True)
    info = dict(CFBundleName='Huhu-Live', CFBundleExecutable='huhu-live',
                CFBundleIdentifier=IDENTIFIER, CFBundleIconFile='icon.icns',
                CFBundlePackageType='APPL', CFBundleShortVersionString=VERSION,
                CFBundleVersion=VERSION, CFBundleDevelopmentRegion='en',
                CFBundleLocalizations=['en', 'zh-Hans'], LSMinimumSystemVersion='13.0',
                NSHighResolutionCapable=True, NSAutomaticGraphicsSwitching=True)
    (contents / 'Info.plist').write_bytes(plistlib.dumps(info))
    shutil.copyfile('native/icons/icon.icns', RES / 'icon.icns')
    packages = json.loads(sp.check_output(['cargo', 'metadata', '--manifest-path',
        'native/Cargo.toml', '--locked', '--format-version', '1', '--filter-platform', ARCHES[0]]))
    with (RES / 'THIRD-PARTY.txt').open('w') as out_file:
        for p in packages['packages']:
            print(p['name'], p['version'], p['license'], p['repository'], file=out_file)
            for file in sorted(P(p['manifest_path']).parent.glob('LICENSE*')):
                if file.is_file():
                    print(file.read_text(errors='replace'), file=out_file)
    shutil.copytree(RES, contents / 'Resources')
    run('codesign', '--force', '--sign', '-', '--timestamp=none', app)
    run('codesign', '--verify', '--deep', '--strict', '--verbose=2', app)
    (stage / 'Applications').symlink_to('/Applications')
    dmg = out / f'Huhu-Live-{VERSION}-macOS-Universal.dmg'
    run('hdiutil', 'create', '-ov', '-volname', 'Huhu-Live', '-srcfolder', stage,
        '-fs', 'HFS+', '-format', 'UDZO', dmg)
    run('hdiutil', 'verify', dmg)
    mount = WORK / 'mounted'
    run('hdiutil', 'attach', '-readonly', '-nobrowse', '-mountpoint', mount, dmg)
    try:
        installed = mount / app.name
        run('codesign', '--verify', '--deep', '--strict', installed)
        smoke(installed)
        run('codesign', '--verify', '--deep', '--strict', installed)
    finally:
        run('hdiutil', 'detach', mount)
    checksum = digest(dmg) + '  ' + dmg.name
    print(checksum)
    dmg.with_suffix('.dmg.sha256').write_text(checksum + '\n')


if __name__ == '__main__':
    {'prepare': prepare, 'package': package}[sys.argv[1]]()
