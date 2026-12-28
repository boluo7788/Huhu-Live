"""Build optional low-power desktop clips. No modification of the full-quality originals."""
from pathlib import Path
import json,subprocess as sp,os,tempfile
def make(video):
    if not video.is_file():return False
    target=video.with_name(video.stem+'-eco.webm')
    if target.is_file() and target.stat().st_size>128 and target.stat().st_mtime_ns>=video.stat().st_mtime_ns:return True
    # Force libvpx on input too, since the native VP9 decoder can drop the alpha plane.
    temp=target.with_suffix('.'+str(os.getpid())+'.part.webm')
    flags=getattr(sp,'CREATE_NO_WINDOW',0)
    try:
        sp.run([os.environ.get('HUHU_FFMPEG','ffmpeg'),'-v','error','-y','-threads','2','-c:v','libvpx-vp9','-i',str(video),
            '-an','-vf','fps=12,scale=384:384:flags=area','-c:v','libvpx-vp9','-pix_fmt','yuva420p',
            '-auto-alt-ref','0','-crf','17','-b:v','0','-deadline','realtime','-cpu-used','6','-threads','2',str(temp)],
            check=True,creationflags=flags,timeout=180)
        alpha=sp.check_output([os.environ.get('HUHU_FFMPEG','ffmpeg'),'-v','error','-c:v','libvpx-vp9','-i',str(temp),'-frames:v','1','-vf','alphaextract','-f','rawvideo','-pix_fmt','gray','pipe:1'],creationflags=flags,timeout=25)
        if len(alpha)!=384*384 or max(alpha)<224 or alpha.count(0)<4096:raise ValueError('Eco transparency check failed' if os.getenv('HUHU_LANG')=='en' else '节能版透明度校验失败')
        temp.replace(target)
        return True
    finally:
        if temp.exists():temp.unlink()
