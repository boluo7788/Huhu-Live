"""Audit release separation and test a fresh source tree with the supplied public pet."""
from pathlib import Path as P
import shutil,subprocess as sp,sys,os,hashlib,json,zipfile,tempfile
b=P(__file__).resolve().parents[1]
root=b/'release'
for line in (root/'SHA256SUMS.txt').read_text('utf8').splitlines():
 h,s=line.split('  ',1);assert hashlib.sha256((root/s).read_bytes()).hexdigest()==h
assert (b/'creator.sha256').read_text().strip()==hashlib.sha256((root/'Huhu-Creator-Tools.zip').read_bytes()).hexdigest()
with zipfile.ZipFile(root/'Huhu.huhupet') as z:
 ids=sorted(x for x in z.namelist() if x.startswith('library/') and x.endswith('.json'))
 assert len(ids)==31 and json.loads(z.read('library/hang.json'))['size']==960
 for name in ids:
  m=json.loads(z.read(name))
  for f in [m['video'],m['thumb'],*m['pages']]:assert z.read('library/'+f)==(b/'pets/huhu/library'/f).read_bytes()
 print('31 actions match, hang 960')
with zipfile.ZipFile(root/'Huhu-Live-Portable.zip') as p,zipfile.ZipFile(root/'Huhu-Live-Source.zip') as src:
 guides={n for n in src.namelist() if n.startswith('Huhu-Live/docs/')}
 assert guides=={'Huhu-Live/docs/'+x for x in ('development.md','development.en.md','user-guide.md','user-guide.en.md','macos.md','macos.en.md')}
 for archive in (src,p):
  assert all('Huhu-Live/'+n in archive.namelist() for n in ('README.md','README.en.md','examples/osmanthus.json'))
 for name in p.namelist()+src.namelist():
  assert not name.lower().endswith(('.mp4','.jpeg','.jpg','settings.json','organizer.json','.previous','.log')) and '/references/' not in name,name
 for name in src.namelist():
  assert not name.endswith(('.webm','.webp','.exe','.ico','.png')),name
 assert p.read('Huhu-Live/Huhu-Live.exe')==(b/'native/target/release/huhu-live.exe').read_bytes()
 print('private file checks OK')
 with tempfile.TemporaryDirectory(dir=b/'work') as tmp:
  src.extractall(tmp)
  d=P(tmp)/'Huhu-Live'
  sp.run([sys.executable,'-X','utf8','build/seed.py',str(root/'Huhu.huhupet')],cwd=d,check=True)
  assert len(list((d/'pets/huhu/library').glob('*.json')))==31
  env=dict(os.environ,CARGO_TARGET_DIR=str(b/'native/target'),CARGO_NET_OFFLINE='true')
  # Rebuild the independent source tree using a local dependency cache.
  env['CARGO_TARGET_DIR']=str(d/'native/target')
  shutil.copytree(b/'native/target',d/'native/target',ignore=shutil.ignore_patterns('debug','incremental'))
  sp.run([sys.executable,'-X','utf8','build/release.py','--compile-only'],cwd=d,env=env,check=True)
  print('SOURCE COMPILE PASS')
