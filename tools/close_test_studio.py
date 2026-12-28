import ctypes as c,sys
from ctypes import wintypes as w
u=c.windll.user32
@c.WINFUNCTYPE(w.BOOL,w.HWND,w.LPARAM)
def visit(hwnd,_):
    pid=w.DWORD()
    u.GetWindowThreadProcessId(w.HWND(hwnd),c.byref(pid))
    if pid.value==int(sys.argv[1]):
        title=c.create_unicode_buffer(512)
        u.GetWindowTextW(w.HWND(hwnd),title,512)
        if any(k in title.value for k in ('工坊','宠物之家','Pet Home')):
            u.PostMessageW(w.HWND(hwnd),16,0,0)
            print('Closed test workshop')
    return 1
u.EnumWindows(visit,0)
