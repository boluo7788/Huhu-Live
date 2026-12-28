from pathlib import Path as P
import tempfile,sys,subprocess as sp,json,base64,shutil,zipfile
root=P(__file__).resolve().parents[1]
with tempfile.TemporaryDirectory(dir=root/'work') as tmp:
 t=P(tmp)
 shutil.copy2(root/'Huhu.Store.exe',t)
 shutil.copytree(root/'pets/huhu',t/'pets/huhu')
 def run(cmd,data=None,file=None,fail=False):
  r=sp.run([str(t/'Huhu.Store.exe'),cmd]+([str(file)] if file else []),input=json.dumps(data or {},ensure_ascii=False).encode(),stdout=sp.PIPE,cwd=t)
  msg=r.stdout.decode('utf8-sig' if False else 'utf-8-sig')
  print(cmd,r.returncode,msg,flush=True)
  assert (r.returncode!=0)==fail,msg
  return msg
 f=t/run('share')
 with zipfile.ZipFile(f) as z:
  assert not any(n.endswith('.mp4') or n.startswith('references/') for n in z.namelist())
  assert len([n for n in z.namelist() if n.startswith('library/') and n.endswith('.json')])==31
  assert json.loads(z.read('library/hang.json'))['size']==960
 run('import',file=f)
 assert len(list((t/'pets').iterdir()))==2
 profile=json.loads((t/'pets/huhu/manifest.json').read_bytes());profile['name']='测试小鹿';profile['species']='鹿'
 run('create',dict(profile=profile,image=base64.b64encode((t/'pets/huhu/poses/A.webp').read_bytes()).decode()))
 key=(t/'active.txt').read_text()
 assert key!='huhu'
 run('photo',dict(key=key,name='ref-test',image=base64.b64encode((t/'pets/huhu/poses/A.webp').read_bytes()).decode()))
 for fmt in ['share','project']:
  out=t/run(fmt)
  with zipfile.ZipFile(out) as z:assert ('references/ref-test.webp' in z.namelist())==(fmt=='project')
  run('import',file=out)
 run('remove',dict(key=key))
 assert (t/'active.txt').read_text()=='huhu'
 bad=t/'bad.huhupet'
 for name in ('../other.txt','library/item.exe','manifest.json'):
  with zipfile.ZipFile(bad,'w') as z:z.writestr(name,'{}')
  run('import',file=bad,fail=True)
 run('remove',dict(key='huhu'),fail=True)
 print('STORE PASS')
