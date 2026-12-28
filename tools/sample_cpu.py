"""Total CPU time of an isolated test app and its WebView2 descendants, normalized to machine capacity."""
import sys, time, psutil, json, os
p=psutil.Process(int(sys.argv[1]))
def measure():
    result={}
    for proc in [p,*p.children(recursive=True)]:
        try:
            ct=proc.cpu_times()
            result[proc.pid]=ct.user+ct.system
        except psutil.NoSuchProcess:
            pass
    return time.monotonic(),result
values=[]
t,last=measure()
for i in range(int(sys.argv[2])):
    time.sleep(1)
    now,reading=measure()
    values.append(round(100*sum(max(0,v-last.get(k,0)) for k,v in reading.items())/os.cpu_count()/(now-t),3))
    last,t=reading,now
print(json.dumps(dict(mean=round(sum(values)/len(values),2),peak=max(values),samples=values,processes=len(last),threads=os.cpu_count())))
