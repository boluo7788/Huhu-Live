"""Prepare an isolated offline creator runtime from the build machine. Windows x64."""
from pathlib import Path as P
import sys,os,zipfile,hashlib,shutil,subprocess
b=P(__file__).resolve().parents[1]
d=b/'release';d.mkdir(exist_ok=True)
out=d/'Huhu-Creator-Tools.zip'
home=P(sys.base_prefix)
v='python%d%d'%sys.version_info[:2]
ff=P(os.environ.get('HUHU_FFMPEG',P.home()/'scoop/apps/ffmpeg/current/bin/ffmpeg.exe'))
if not ff.exists():ff=P(shutil.which('ffmpeg'))
assert ff.is_file()
files={}
for name in ['python.exe','python3.dll',v+'.dll','vcruntime140.dll','vcruntime140_1.dll','LICENSE.txt']:
 if (home/name).is_file():files[name]=home/name
for sub in ['Lib','DLLs']:
 for f in (home/sub).rglob('*'):
  rel=f.relative_to(home)
  if not f.is_file() or any(x in rel.parts for x in ['__pycache__','tests','test','idlelib','ensurepip','tkinter','turtledemo','site-packages','venv','distutils']):continue
  if f.suffix.lower() in ['.py','.pyd','.dll','.txt','.pem','.cat'] and not f.name.startswith('_test'):files[rel.as_posix()]=f
site=home/'Lib/site-packages'
for pkg in ['numpy','numpy.libs','cv2','PIL','numpy-*.dist-info','opencv_python-*.dist-info','pillow-*.dist-info']:
 for folder in site.glob(pkg):
  if not folder.is_dir():continue
  for f in folder.rglob('*'):
   if f.is_file() and not any(s in f.parts for s in ['__pycache__','tests','test']) and f.suffix not in ['.pyc','.pdb']:
    files['Lib/site-packages/'+f.relative_to(site).as_posix()]=f
files['ffmpeg.exe']=ff
for f in ff.parent.glob('*.dll'):files[f.name]=f
for f in ff.parent.parent.glob('LICENSE*'):
 if f.is_file():files['licenses/ffmpeg-'+f.name]=f
with zipfile.ZipFile(out.with_suffix('.zip.part'),'w',zipfile.ZIP_DEFLATED,compresslevel=2) as z:
 for name,f in files.items():z.write(f,name)
 z.writestr(v+'._pth','.\nLib\nDLLs\nLib/site-packages\n')
 z.writestr('ffmpeg-build.txt',subprocess.check_output([str(ff),'-version']))
 z.writestr('ffmpeg-license.txt',subprocess.check_output([str(ff),'-L'],stderr=subprocess.STDOUT))
out.with_suffix('.zip.part').replace(out)
(b/'creator.sha256').write_text(hashlib.sha256(out.read_bytes()).hexdigest(),'ascii')
print(out,len(files),out.stat().st_size)
