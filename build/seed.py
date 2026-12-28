"""Install a locally supplied default role in an empty source checkout."""
from pathlib import Path as P
import sys,os,json,subprocess as sp,shutil
from helper import compile_app
b=P(__file__).resolve().parents[1]
src=P(sys.argv[1]).resolve()
os.chdir(b)
pets=P('pets');pets.mkdir(exist_ok=True)
target=pets/'huhu'
if target.exists():raise SystemExit('已有默认宠物，未覆盖 / Default pet already exists. No changes made.')
if src.suffix.lower()=='.webp':
 if src.read_bytes()[8:12]!=b'WEBP':raise ValueError('需要有效的透明 WebP / Provide a valid transparent WebP.')
 (target/'poses').mkdir(parents=True)
 shutil.copy2(src,target/'poses/A.webp')
 (target/'manifest.json').write_text(json.dumps(dict(schema=1,name='Partner',species='Pet',description='',author='',license='',custom=[],behavior=dict(weights={},activity='normal',interaction='normal'),quality={},favorite=True)),'utf8')
else:
 compile_app('native/Store.cs','Huhu.Store.exe')
 before=set(pets.iterdir())
 sp.run([str(b/'Huhu.Store.exe'),'import',str(src)],input=b'{}',check=True)
 new=set(pets.iterdir())-before
 if len(new)!=1:raise RuntimeError('未导入角色 / Could not import pet.')
 new.pop().rename(target)
print('Default role ready.')
