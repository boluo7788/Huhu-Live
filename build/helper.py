from pathlib import Path as P
import os,sys,subprocess as sp
b=P(__file__).resolve().parents[1]
def compile_app(source,out,extra=(),gui=False):
 csc=P(os.environ['WINDIR'])/'Microsoft.NET/Framework64/v4.0.30319/csc.exe'
 sp.run([str(csc),'/nologo','/codepage:65001','/optimize+','/target:'+('winexe' if gui else 'exe'),'/r:System.Web.Extensions.dll','/r:System.IO.Compression.dll','/r:System.IO.Compression.FileSystem.dll','/r:System.Windows.Forms.dll','/r:System.Drawing.dll','/out:'+str(out),*extra,str(b/source)],check=True,cwd=b)
if __name__=='__main__':compile_app('native/Store.cs','Huhu.Store.exe')
