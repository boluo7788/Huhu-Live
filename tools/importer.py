"""Local chroma-key pipeline. Raw video remains untouched. A manifest is the commit point."""
from pathlib import Path
import hashlib,json,sys,subprocess as sp,time,os,shutil,traceback
import cv2 as cv
import numpy as np
sys.path.insert(0,str(Path(__file__).resolve().parent))
APP=Path(__file__).resolve().parents[1]
BASE=Path(os.environ.get('HUHU_PET',APP/'pets/huhu')).resolve()
PROFILE=json.loads((BASE/'manifest.json').read_bytes())
FF=os.environ.get('HUHU_FFMPEG','ffmpeg')
LIB=BASE/'library'
WORK=BASE/'work'
IN=BASE/'inbox'
for p in (LIB,WORK,IN):p.mkdir(exist_ok=True)
cv.setNumThreads(2)
def tr(zh,en):
    return en if os.environ.get('HUHU_LANG')=='en' else zh
def rows():
    shots=[r.split('|') for r in (APP/tr('tools/shots.txt','tools/shots.en.txt')).read_text('utf8').splitlines() if r.strip()]
    for i,a in enumerate(PROFILE['custom']):
        shots.append([str(i+32),a['id'],a['title'],tr('自定义','Custom'),str(a['seconds']),a['route'],a['story']])
    return shots
def say(s):
    print(s,flush=True)
    with (WORK/'import.log').open('a',encoding='utf8') as f:f.write(time.strftime('%m-%d %H:%M:%S ')+s+'\n')
def run(cmd,**kw):
    return sp.run(cmd,check=True,creationflags=getattr(sp,'CREATE_NO_WINDOW',0),**kw)
def read(path):
    return cv.imdecode(np.fromfile(str(path),np.uint8),cv.IMREAD_COLOR)
MATTE_VERSION=4
SIZE=640
def border(channel):
    return np.concatenate((channel[:8].ravel(),channel[-8:].ravel(),
                           channel[:,:8].ravel(),channel[:,-8:].ravel()))

def matte(img):
    # Soft color difference key. Match the green level of the border independently on every frame.
    b,g,r=cv.split(img.astype(np.float32))
    edge=g-np.maximum(b,r)
    level=float(np.median(border(edge)))
    if level<50:raise ValueError(tr('画面边缘不是绿幕，请检查首尾帧和背景','Check keyframes and background. No green screen at the edges.'))
    a=np.clip((level*.94-edge)/max(30,level*.91),0,1)
    # Compression and generative afterimages can lower G and raise B together
    # while R is still almost absent. Real white strands lift BOTH R and B.
    # Compare the second colour difference to the screen, with a soft ramp.
    # Use absolute differences so dark contact shadows can still be translucent.
    chroma=g-np.minimum(b,r)
    screen=float(np.median(border(chroma)))
    limit=np.clip((.86-chroma/screen)*3.2,0,1)
    # Keep saturated non-green objects (e.g. yellow fur or blue toys).
    limit=np.maximum(limit,np.clip(2-edge*(4/level),0,1))
    a=np.minimum(a,limit)
    a=cv.GaussianBlur(a,(3,3),0.48)
    # Decontaminate the soft fringe without tinting the blue iris or pink nose.
    g=np.minimum(g,(r+b)*.5+4)
    coef=np.maximum(.15,a)
    bg=img[:8].reshape(-1,3).mean(0)
    b=np.clip((b-bg[0]*(1-a))/coef,0,255)
    r=np.clip((r-bg[2]*(1-a))/coef,0,255)
    g=np.where(a<.99,(r+b)*.5,g)
    out=np.stack((b,g,r,a*255+.5),-1).clip(0,255).astype(np.uint8)
    out[a<.02]=0
    return out
def resize_alpha(rgba,size):
    # Interpolate coverage and covered colour together to avoid grey outlines.
    if rgba.shape[:2]==(size,size):return rgba
    f=rgba.astype(np.float32)
    f[:,:,:3]*=f[:,:,3:]/255
    f=cv.resize(f,(size,size),interpolation=cv.INTER_AREA if len(rgba)>size else cv.INTER_LINEAR)
    f[:,:,:3]*=255/np.maximum(f[:,:,3:],1)
    return np.clip(f+.5,0,255).astype(np.uint8)

def clean_airborne(rgba):
    # Thin white speed lines can touch the tail, so connectivity alone fails.
    # Protect solid shapes and their soft fringes; leave the head untouched.
    a=rgba[:,:,3]
    r=max(3,round(len(rgba)*6/640));d=max(2,round(len(rgba)*4/640))
    core=cv.morphologyEx((a>=128).astype(np.uint8),cv.MORPH_OPEN,
                         cv.getStructuringElement(cv.MORPH_ELLIPSE,(2*r+1,2*r+1)))
    _,y,_,h=cv.boundingRect(core)
    if not h:return
    lower=y+round(.55*h)
    keep=cv.dilate(core,cv.getStructuringElement(cv.MORPH_ELLIPSE,(2*d+1,2*d+1)))
    fade=cv.GaussianBlur(keep.astype(np.float32),(5,5),.9)
    a[lower:]=np.rint(a[lower:]*fade[lower:]).astype(np.uint8)
    rgba[a==0]=0

def render(frame,key):
    # Key before final reduction. Bound work on 4K sources.
    side=min(max(frame.shape[:2]),max(SIZE,960))
    if frame.shape[:2]!=(side,side):frame=cv.resize(frame,(side,side),interpolation=cv.INTER_AREA)
    rgba=resize_alpha(matte(frame),SIZE)
    if key=='hang':clean_airborne(rgba)
    return rgba

def webp(path,img,q=93):
    ok,buf=cv.imencode('.webp',img,[cv.IMWRITE_WEBP_QUALITY,q])
    if not ok:raise ValueError(tr('WebP 编码失败','WebP encoding failed'))
    buf.tofile(str(path))
def ref(key):
    p=BASE/'poses'/(key+'.webp')
    if not p.exists():p=BASE/'poses/A.webp'
    im=cv.imdecode(np.fromfile(str(p),np.uint8),cv.IMREAD_UNCHANGED)
    if im is None:raise ValueError(tr('基础姿态图损坏','Base pose is damaged'))
    if im.shape[2]==3:im=cv.cvtColor(im,cv.COLOR_BGR2BGRA)
    return resize_alpha(im,SIZE)
def mini(x):
    y=cv.resize(x,(72,72),interpolation=cv.INTER_AREA).astype(np.float32)
    return y[:,:,:3]*y[:,:,3:]/255
def eco_copy(path,key):
    if key in ('lift','hang','land'):return
    try:
        from eco import make
        make(path)
    except Exception as e:
        say(tr('节能副本生成失败，仍可使用高清成片 · ','Eco copy failed. HD is still available · ')+str(e))
def encode(src,job,lib=LIB,*,keep_legacy=False):
    num,key,title,group,secs,route,_=job
    raw_hash=hashlib.sha256(src.read_bytes()).hexdigest()
    global SIZE
    manifest=lib/(key+'.json')
    if keep_legacy and manifest.exists():
        old=json.loads(manifest.read_bytes())
        if old.get('hash')==raw_hash and all((lib/n).exists() for n in [old['video'],old['thumb'],*old['pages']]):
            return tr('已导入，跳过重复文件','Already imported. Skipping duplicate.')
    choices=PROFILE.get('quality',{})
    opts=choices.get(key,choices.get('default',{'mode':'hd'}))
    mode=opts.get('mode','hd')
    rate,crf=24,16
    SIZE=640
    if mode=='custom':
        SIZE,rate,crf=int(opts['size']),int(opts['fps']),int(opts['crf'])
        if SIZE not in [384,640,720,960,1280] or rate not in [12,24,30] or crf not in [12,16,24]:raise ValueError(tr('自定义规格无效','Invalid custom format'))
    stem=key+'-'+raw_hash[:12]+'-'+os.urandom(5).hex()
    target=lib/(stem+'.webm')
    temp=lib/(stem+'.part.webm')
    cap=cv.VideoCapture(str(src))
    fps=cap.get(cv.CAP_PROP_FPS); count=int(cap.get(cv.CAP_PROP_FRAME_COUNT))
    w,h=cap.get(cv.CAP_PROP_FRAME_WIDTH),cap.get(cv.CAP_PROP_FRAME_HEIGHT)
    if not cap.isOpened() or not 1<=fps<=160 or count<=0:raise ValueError(tr('文件未完成或无法解码','File incomplete or unsupported'))
    if abs(w/h-1)>.04:raise ValueError(tr('需要正方形视频，请按 1:1 生成，不能裁掉尾巴','Generate a square 1:1 video with the full tail in frame.'))
    if abs(count/fps-int(secs))>1.15:raise ValueError(tr(f'需要 {secs} 秒，实际 {count/fps:.1f} 秒，请核对编号',f'Expected {secs} seconds, got {count/fps:.1f}. Check the action number.'))
    if mode=='native':
        if w!=h or w>1920 or w<128 or int(w)%2:raise ValueError(tr('原画模式需要 128 至 1920 的偶数边长正方形视频','Original requires a square video with even sides of 128 to 1920 pixels.'))
        SIZE=int(w)
    n=max(2,round(count/fps*rate))
    if key in ['lift','land']:n=rate//2
    flags=getattr(sp,'CREATE_NO_WINDOW',0)
    cmd=[FF,'-y','-v','error','-f','rawvideo','-pix_fmt','bgra','-video_size',f'{SIZE}x{SIZE}','-framerate',str(rate),'-i','pipe:0','-an','-c:v','libvpx-vp9','-pix_fmt','yuva420p','-auto-alt-ref','0','-b:v','0','-crf',str(crf),'-deadline','realtime','-cpu-used','5','-threads','3',str(temp)]
    start,end=map(ref,route)
    a0,a1=mini(start),mini(end)
    pages=[];scores=[];edge_count=0;drift=[];best=-1;idx=-1;thumb=None
    size=SIZE
    with (WORK/'ffmpeg.log').open('ab') as err:
        proc=sp.Popen(cmd,stdin=sp.PIPE,stderr=err,creationflags=flags)
        try:
            for i in range(n):
                ix=round(i*(count-1)/(n-1))
                while idx<ix:
                    if not cap.grab():raise ValueError(tr('读到破损帧','Damaged frame'))
                    idx+=1
                ok,frame=cap.retrieve()
                if not ok:raise ValueError(tr('不能解码','Decoding failed'))
                rgba=render(frame,key)
                alpha=rgba[:,:,3]
                area=np.mean(alpha>128)
                if not .012<area<.8:raise ValueError(tr('前景面积异常，检查绿幕是否完整、主角是否消失','Check the green background and keep the subject in frame.'))
                edge_count+=int(any(x.max()>128 for x in [alpha[:2],alpha[-2:],alpha[:,:2],alpha[:,-2:]]))
                if i in (0,n-1):
                    expected=start if not i else end
                    box=lambda im: np.array(cv.boundingRect((im[:,:,3]>128).astype('uint8')))
                    drift.append(int(abs(box(expected)-box(rgba)).max()))
                # Do not superimpose poses on moving source frames.
                small=mini(rgba)
                delta=float(np.abs(a0-small).mean())
                scores.append(round(delta,3))
                if delta>best and i>=1:
                    best=delta;thumb=rgba.copy()
                proc.stdin.write(rgba.tobytes())
                j=i%16
                if j==0:sheet=np.zeros((size*min(4,(n-i+3)//4),size*4,4),np.uint8)
                y,x=divmod(j,4)
                sheet[y*size:(y+1)*size,x*size:(x+1)*size]=rgba
                if j==15 or i==n-1:
                    name=f'{stem}-{len(pages)}.webp';webp(lib/name,sheet,94);pages.append(name)
                if i%48==0:say(tr(f'{num} {title} · {i+1}/{n} 帧',f'{num} {title} · {i+1}/{n} frames'))
        finally:
            cap.release()
            try:proc.stdin.close()
            finally:status=proc.wait()
    if status or temp.stat().st_size<128:raise ValueError(tr('VP9 编码失败，查看 work/ffmpeg.log','VP9 encoding failed. See work/ffmpeg.log'))
    if edge_count>n*.2:raise ValueError(tr('主体持续触边，可能出画或带有角标','Subject touches edges repeatedly. Check cropping and overlays.'))
    checks=[f'{SIZE} × {SIZE}']
    if edge_count:checks.append(tr(f'触边 {edge_count} 帧',f'Touches edge in {edge_count} frames'))
    if max(drift)>18:checks.append(tr('首尾与参考图位置偏差较大','Keyframes differ from reference positions'))
    if best<.45:checks.append(tr('动作幅度很小，请检查','Very little motion detected'))
    if min(w,h)<SIZE:checks.append(tr(f'原视频仅 {int(w)}×{int(h)}，建议使用 720p 以上素材',f'Source {int(w)}×{int(h)}. Try 720p or higher.'))
    name=stem+'-thumb.webp';webp(lib/name,resize_alpha(thumb,256))
    os.replace(temp,target)
    if mode=='eco':eco_copy(target,key)
    data=dict(matte_version=MATTE_VERSION,id=key,video=target.name,thumb=name,pages=pages,size=size,frames=n,fps=rate,hash=raw_hash,drift=drift,checks=checks,
              exits=[min(range(i,min(n,i+20)),key=scores.__getitem__) for i in range(0,n,20)])
    tmp=manifest.with_suffix('.tmp');tmp.write_text(json.dumps(data,ensure_ascii=False,indent=2),'utf8')
    if manifest.exists():shutil.copyfile(manifest,lib/(key+'.previous'))
    os.replace(tmp,manifest)
    return tr('完成 ','Done ')+ ' '.join(checks)
def main():
    select=sys.argv[1] if len(sys.argv)>1 else 'all'
    if select=='restore' and len(sys.argv)>2:
        code=sys.argv[2]
        if code not in [r[1] for r in rows()]:raise ValueError(tr('未知动作','Unknown action'))
        os.replace(LIB/(code+'.previous'),LIB/(code+'.json'));return
    total=errors=0
    for row in rows():
        no,key,title=row[:3]
        if select not in ('all',key,no):continue
        options=[IN/(n+'.mp4') for n in [key,no,no+'-'+key]]
        found=[p for p in options if p.is_file()]
        if not found:continue
        total+=1
        try:
            msg=encode(max(found,key=lambda f:f.stat().st_mtime_ns),row,keep_legacy=select=='all')
            say(f'{no} {title} · {msg}')
        except Exception as e:
            errors+=1;say(tr(f'{no} {title} · 失败 · {e}',f'{no} {title} · Failed · {e}'))
            with (WORK/'import.log').open('a',encoding='utf8') as f:traceback.print_exc(file=f)
    if not total:say(tr('没有匹配的视频。请放入 inbox 文件夹，使用两位编号，例如 01.mp4','No matching clips. Use two-digit names such as 01.mp4 in inbox.'));sys.exit(2)
    say(tr(f'检查 {total} 条 · 成功或已存在 {total-errors} 条 · 失败 {errors} 条',f'Checked {total} · Ready {total-errors} · Failed {errors}'))
    sys.exit(int(errors>0))
if __name__=='__main__':main()
