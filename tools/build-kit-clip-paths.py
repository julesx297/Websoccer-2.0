from pathlib import Path
import numpy as np
from scipy import ndimage as ndi
from PIL import Image
# Read RGB original product shots, derive vector display geometry only.
# No source image is modified. CSS clip-path trims only the exterior.
def contour(mask):
 h,w=mask.shape;edges={}
 def add(a,b):
  edges.setdefault(a,[]).append(b)
 for y,x in zip(*np.where(mask&~np.roll(mask,1,axis=0))):add((int(x),int(y)),(int(x+1),int(y)))
 for y,x in zip(*np.where(mask&~np.roll(mask,-1,axis=1))):add((int(x+1),int(y)),(int(x+1),int(y+1)))
 for y,x in zip(*np.where(mask&~np.roll(mask,-1,axis=0))):add((int(x+1),int(y+1)),(int(x),int(y+1)))
 for y,x in zip(*np.where(mask&~np.roll(mask,1,axis=1))):add((int(x),int(y+1)),(int(x),int(y)))
 loops=[]
 while edges:
  start=next(iter(edges));cur=start;pts=[start]
  for _ in range(sum(len(x) for x in edges.values())+1):
   if cur not in edges:break
   to=edges[cur].pop()
   if not edges[cur]:del edges[cur]
   pts.append(to);cur=to
   if cur==start:break
  if len(pts)>3 and pts[-1]==pts[0]:loops.append(pts)
 assert loops
 return np.array(max(loops,key=len),dtype=float)
def rdp(p,tol=0.7):
 if len(p)<3:return p
 v=p[-1]-p[0];den=v@v
 if den<1e-8:d=np.linalg.norm(p-p[0],axis=1)
 else:
  z=np.clip((p-p[0])@v/den,0,1)
  d=np.linalg.norm(p-p[0]-z[:,None]*v,axis=1)
 i=np.argmax(d)
 if d[i]<=tol or i==0 or i==len(p)-1:return p[[0,-1]]
 return np.r_[rdp(p[:i+1],tol)[:-1],rdp(p[i:],tol)]
for p in sorted(Path('img/trikots').glob('*.webp')):
 im=Image.open(p)
 if im.mode!='RGB':continue
 a=np.asarray(im).astype(np.int16);h,w=a.shape[:2]
 left=a[:,:10,:];right=a[:,-10:,:];sides=np.concatenate([left,right],axis=1);bg=np.median(sides,axis=1)
 bg=ndi.median_filter(bg,size=(9,1))
 d=np.max(np.abs(a-bg[:,None,:]),axis=2)
 edge=np.concatenate([d[:,:8].reshape(-1),d[:,-8:].reshape(-1),d[:8,:].reshape(-1),d[-8:,:].reshape(-1)])
 threshold=max(5,min(14,int(np.percentile(edge,97)+3)))
 raw=d>threshold
 raw[:1,:]=False;raw[-1:,:]=False;raw[:,:1]=False;raw[:,-1:]=False
 raw=ndi.binary_closing(raw,iterations=2)
 labels,num=ndi.label(raw)
 n=np.bincount(labels.ravel());n[0]=0
 mask=labels==np.argmax(n)
 mask=ndi.binary_fill_holes(mask)
 # Remove isolated wisps while preserving the original contour.
 mask=ndi.binary_opening(mask,iterations=1)
 # Trim the photograph's edge halo, not the garment design.
 mask=ndi.binary_erosion(mask,iterations=2 if np.median(a[mask])<172 else 1)
 pts=rdp(contour(mask),1.6)
 # Browser cropping uses a square image box matching the source dimensions.
 xy=','.join(f'{100*x/w:.2f}% {100*y/h:.2f}%' for x,y in pts[:-1])
 print(f'.hc-kit-photo[data-kit="{p.stem}"]{{clip-path:polygon({xy})}}')
 print(f'{p.stem}: {len(pts)} points, filled={mask.sum()/(w*h):.2f}',file=__import__('sys').stderr)
