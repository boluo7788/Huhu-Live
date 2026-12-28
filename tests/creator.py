from pathlib import Path as P
import sys,subprocess as sp,json,tempfile,os,shutil
b=P(__file__).resolve().parents[1]
local=b/'work/test-creator'
assert local.is_dir()
ff=local/'ffmpeg.exe'
with tempfile.TemporaryDirectory(dir=b/'work') as tmp:
 p=P(tmp);(p/'inbox').mkdir();shutil.copytree(b/'pets/huhu/poses',p/'poses')
 profile=json.loads((b/'pets/huhu/manifest.json').read_bytes())
 profile['custom']=[dict(id='x_jump',title='弹跳',seconds=2,route='AA',story='跳起来')]
 v=p/'inbox/x_jump.mp4'
 sp.run([str(ff),'-v','error','-f','lavfi','-i','color=c=0x00cc30:s=720x720:r=24:d=2','-vf','drawbox=x=200:y=150:w=250:h=420:c=white:t=fill','-c:v','libx264','-preset','ultrafast',str(v)],check=True)
 for opt,size,n in [({'mode':'native'},720,48),({'mode':'custom','size':384,'fps':12,'crf':16},384,24),({'mode':'eco'},640,48)]:
  profile['quality']={'x_jump':opt}
  (p/'manifest.json').write_text(json.dumps(profile),'utf8')
  sp.run([str(local/'python.exe'),'-X','utf8','tools/importer.py','x_jump'],cwd=b,env=dict(os.environ,HUHU_PET=str(p),HUHU_FFMPEG=str(ff)),check=True)
  m=json.loads((p/'library/x_jump.json').read_bytes())
  assert m['size']==size and m['frames']==n
  if opt['mode']=='eco':
   assert (p/'library/x_jump.previous').exists()
   assert (p/'library'/m['video'].replace('.webm','-eco.webm')).exists()
 print('CREATOR PASS')
