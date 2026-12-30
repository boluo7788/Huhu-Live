"""Windows x64. No network operations. The default pet is supplied separately."""
from pathlib import Path as P
import subprocess as sp,sys,os,json,zipfile,shutil,hashlib,tempfile
from helper import compile_app
b=P(__file__).resolve().parents[1]
os.chdir(b)
r=P('release');r.mkdir(exist_ok=True)
P('work').mkdir(exist_ok=True)
if '--package-only' not in sys.argv:
    compile_app('native/Store.cs','Huhu.Store.exe')
    if not P('native/icons/icon.ico').exists():
        P('native/icons').mkdir(exist_ok=True)
        sp.run(['powershell','-NoProfile','-Command','Add-Type -AssemblyName System.Drawing; $s=[IO.File]::Create([IO.Path]::GetFullPath("native/icons/icon.ico")); [Drawing.SystemIcons]::Application.Save($s); $s.Close()'],check=True)
    sp.run(['cargo','build','--release','--locked','--manifest-path','native/Cargo.toml'],check=True)
app=P('Huhu-Live.exe')
binary=P('native/target/release/huhu-live.exe')
if not app.is_file() or app.read_bytes()!=binary.read_bytes():shutil.copy2(binary,app)
if '--compile-only' in sys.argv:sys.exit()
assert P('creator.sha256').exists(),'先构建离线组件或提供配套校验文件 / Build offline tools or supply creator.sha256 first.'
dest=r/'Huhu.huhupet'
out=sp.check_output([str(b/'Huhu.Store.exe'),'share'],input=b'{"key":"huhu"}').decode('utf-8-sig')
P(out).replace(dest)
static=['examples/osmanthus.json','Huhu-Live.exe','Huhu.Store.exe','creator.sha256','tools/importer.py','tools/eco.py','tools/shots.txt','tools/shots.en.txt','README.md','README.en.md','NOTICE.md','LICENSE','ASSETS-LICENSE.md']
portable=r/'Huhu-Live-Portable.zip'
with zipfile.ZipFile(dest) as pet,zipfile.ZipFile(portable.with_suffix('.zip.part'),'w',zipfile.ZIP_STORED) as zip:
    assert pet.testzip() is None
    for s in static:zip.write(s,'Huhu-Live/'+s)
    for s in pet.namelist():
        assert not s.startswith(('inbox/','references/')) and not s.endswith('.mp4')
        zip.writestr('Huhu-Live/pets/huhu/'+s,pet.read(s))
portable.with_suffix('.zip.part').replace(portable)
print('portable',portable.stat().st_size,flush=True)
exe=r/'Huhu-Live-Setup.exe'
compile_app('build/Setup.cs',exe,['/r:Microsoft.CSharp.dll','/resource:'+str(portable.resolve())+',portable.zip','/win32icon:'+str(P('native/icons/icon.ico').resolve())],True)
with tempfile.TemporaryDirectory(dir='work') as tmp:
    target=P(tmp)/'app'
    sp.run([str(exe.resolve()),'--verify',str(target.resolve())],check=True)
    with zipfile.ZipFile(portable) as z:
        for name in z.namelist():
            f=target/name[len('Huhu-Live/'):]
            assert hashlib.sha256(z.read(name)).digest()==hashlib.sha256(f.read_bytes()).digest(),name
        print('verified installed files',len(z.namelist()),flush=True)
src=r/'Huhu-Live-Source.zip'
with zipfile.ZipFile(src,'w',zipfile.ZIP_DEFLATED) as z:
    files=[P(n) for n in ['examples/osmanthus.json','native/Cargo.toml','native/Cargo.lock','native/tauri.conf.json','native/tauri.macos.conf.json','.github/workflows/macos.yml','native/build.rs','native/Store.cs','README.md','README.en.md','NOTICE.md','LICENSE','ASSETS-LICENSE.md','.gitignore']]
    # Only ship the public guides and the build tools used by this checkout.
    files.extend(P('docs')/name for name in (
        'user-guide.md','user-guide.en.md','development.md','development.en.md','macos.md','macos.en.md'))
    files.extend(P('build')/name for name in (
        'Setup.cs','macos.py','macos.sh','creator.py','helper.py','release.py','seed.py','sign_release.py','web.py'))
    for folder in ['ui','native/src','tests','tools']:
        files.extend(f for f in P(folder).rglob('*') if f.is_file() and f.suffix in {'.cs','.rs','.js','.html','.css','.txt','.cjs','.py','.json'})
    for f in files:
        forbidden=[str(p).lower().encode('utf8') for p in (b,b.parent,P.home())]
        assert f.is_file() and not any(x in f.read_bytes().lower() or x.replace(bytes([92]),b'/') in f.read_bytes().lower() for x in forbidden),f
        z.write(f,'Huhu-Live/'+f.as_posix())
    print(len(files),'source files')
with zipfile.ZipFile(src) as z:assert z.testzip() is None
release=[exe,portable,dest,src,r/'Huhu-Creator-Tools.zip']
(r/'SHA256SUMS.txt').write_text(''.join(hashlib.sha256(f.read_bytes()).hexdigest()+'  '+f.name+'\n' for f in release if f.exists()),'utf8')
print('PASS',[(f.name,f.stat().st_size) for f in release if f.exists()])
