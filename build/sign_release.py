"""Sign a reviewed Huhu-Live Windows ZIP. Without a thumbprint only check inputs."""
from pathlib import Path
import argparse, subprocess, tempfile, hashlib, os, zipfile, re, shutil
from helper import compile_app

def tool():
    sdk=Path(os.environ.get('ProgramFiles(x86)','C:/Program Files (x86)'))/'Windows Kits/10/bin'
    choices=list(sdk.glob('*/x64/signtool.exe'))
    if not choices: raise SystemExit('Install the Windows SDK signing tools.')
    return max(choices,key=lambda p:tuple(map(int,re.findall(r'\d+',p.parent.parent.name))))

def checksum(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('package',type=Path)
    cli.add_argument('--thumbprint',help='Certificate thumbprint in the Windows Personal certificate store')
    cli.add_argument('--machine',action='store_true')
    cli.add_argument('--tsa',help='Trusted RFC 3161 timestamp endpoint, HTTPS')
    cli.add_argument('--installer',action='store_true',help='Also create a signed setup program')
    cli.add_argument('--out',type=Path)
    args=cli.parse_args()
    src=args.package.resolve(strict=True)
    digest=checksum(src)
    sums=src.with_name('SHA256SUMS.txt')
    if digest+'  '+src.name not in sums.read_text('utf-8-sig').splitlines():raise SystemExit('Checksum mismatch')
    sig=tool()
    binaries=['Huhu-Live/Huhu-Live.exe','Huhu-Live/Huhu.Store.exe']
    with zipfile.ZipFile(src) as z:
        names=z.namelist()
        if z.testzip() or len(set(n.lower() for n in names))!=len(names):raise SystemExit('Bad archive')
        if sorted(n for n in names if n.lower().endswith(('.exe','.dll','.msi'))) != binaries:raise SystemExit('Unexpected binary list')
        for name in names:
            if not name.startswith('Huhu-Live/') or '..' in name or '\\' in name or ':' in name:raise SystemExit('Unexpected path')
        if not all('Huhu-Live/'+x in names for x in ['LICENSE','ASSETS-LICENSE.md','NOTICE.md']):raise SystemExit('Missing license')
        print('Package OK',digest,'SignTool',sig)
        if not args.thumbprint:
            print('Check only. No files signed or uploaded.');return
        thumb=args.thumbprint.strip().replace(' ','')
        if not re.fullmatch('[a-fA-F0-9]{40}',thumb):raise SystemExit('Invalid certificate selector')
        if not args.tsa or not args.tsa.startswith('https://'):raise SystemExit('Provide the trusted timestamp service URL')
        dest=(args.out or src.parent/'signed').resolve()
        if dest.exists():raise SystemExit('Output already exists. Use an empty new path.')
        def sign(file):
            subprocess.run([str(sig),'sign','/fd','SHA256','/s','My',*(['/sm'] if args.machine else []),'/sha1',thumb,'/tr',args.tsa,'/td','SHA256',str(file)],check=True)
            subprocess.run([str(sig),'verify','/pa','/all','/tw','/v',str(file)],check=True)
        with tempfile.TemporaryDirectory(dir=dest.parent) as td:
            tmp=Path(td)
            product=tmp/'output';product.mkdir()
            changed={}
            for name in binaries:
                file=tmp/Path(name).name
                file.write_bytes(z.read(name))
                sign(file)
                changed[name]=file.read_bytes()
            readme='Huhu-Live/使用说明.txt'
            if readme in names:
                changed[readme]=z.read(readme).replace('程序未签名。'.encode(),'本包两个 EXE 均附有发布者数字签名。'.encode()).replace(b'This preview is unsigned.',b'Both executables carry publisher signatures.')
            archive=product/src.name
            with zipfile.ZipFile(archive,'w',zipfile.ZIP_DEFLATED,compresslevel=5) as out:
                for n in names:out.writestr(n,changed[n] if n in changed else z.read(n))
            with zipfile.ZipFile(archive) as final:
                if final.testzip() or any(final.read(n)!=v for n,v in changed.items()):raise SystemExit('ZIP verification failed')
            files=[archive]
            if args.installer:
                installer=product/'Huhu-Live-Setup.exe'
                compile_app('build/Setup.cs',installer,['/r:Microsoft.CSharp.dll','/resource:'+str(archive)+',portable.zip'],True)
                sign(installer)
                test=tmp/'verify'
                subprocess.run([str(installer),'--verify',str(test)],check=True)
                for n in binaries:
                    if (test/Path(n).name).read_bytes()!=changed[n]:raise SystemExit('Installer mismatch')
                files.append(installer)
            (product/'SHA256SUMS.txt').write_text(''.join(checksum(f)+'  '+f.name+'\n' for f in files),'ascii')
            notes=src.with_name('release-notes.md')
            if notes.is_file():
                (product/notes.name).write_text(notes.read_text('utf8').replace('本版没有数字签名','本包两个 EXE 均已签名'),'utf8')
            product.rename(dest)
            print('Signed package verified:',dest)
if __name__=='__main__':main()
