# Границы товара на светлом фоне: по уменьшенной копии (225 px шириной) ищем пиксели заметно темнее фона.
# Вывод: x y w h фон W H  (или NONE фон)
import sys,subprocess
f=sys.argv[1]; w=225
raw=subprocess.run(['ffmpeg','-v','error','-i',f,'-vf',f'scale={w}:-2:flags=area,format=gray','-f','rawvideo','-'],capture_output=True).stdout
info=subprocess.run(['ffprobe','-v','error','-select_streams','v','-show_entries','stream=width,height','-of','csv=p=0',f],capture_output=True,text=True).stdout.strip().split(',')
W,H=int(info[0]),int(info[1]); h=len(raw)//w
bg=sorted([raw[0],raw[w-1],raw[(h-1)*w],raw[h*w-1]])[1]; thr=bg-7
cols=[0]*w; rows=[0]*h
for y in range(h):
    row=raw[y*w:(y+1)*w]
    for x in range(w):
        if row[x]<thr: cols[x]+=1; rows[y]+=1
xs=[i for i,c in enumerate(cols) if c>=2]; ys=[i for i,c in enumerate(rows) if c>=2]
if not xs or not ys: print(f'NONE {bg}'); sys.exit()
k=W/w; x0,x1,y0,y1=int(xs[0]*k),int((xs[-1]+1)*k),int(ys[0]*H/h),int((ys[-1]+1)*H/h)
print(f'{x0} {y0} {x1-x0} {y1-y0} {bg} {W} {H}')
