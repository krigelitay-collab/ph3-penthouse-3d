# Builds the two environment maps: real city panorama + sky, sun turned to the true west. Run inside Blender.
import bpy, numpy as np, os, math
R=os.path.abspath('../ph3-penthouse-3d/assets')
W,H=8192,4096
def load(p,lin=False):
    im=bpy.data.images.load(p); 
    if lin: im.colorspace_settings.name='Non-Color'
    a=np.empty(im.size[0]*im.size[1]*4,np.float32); im.pixels.foreach_get(a); a=a.reshape(im.size[1],im.size[0],4); print(p[-30:],a.shape,a[...,:3].max()); return a
def lin(c): return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
city=load(R+'/pano_city.webp',True); city[...,:3]=lin(city[...,:3]); lights=load(R+'/pano_lights.webp',True)[...,:3]
Hp,Wp=city.shape[:2]
phi=((np.arange(W)+.5)/W-.5)*2*np.pi; el=((np.arange(H)+.5)/H-.5)*np.pi
tx=np.cos(phi); tz=np.sin(phi)              # Blender's equirect: centre = +x, blender y = -z(plan)
az=np.arctan2((tx+tz)*.70710678,(tx-tz)*.70710678)
top,bot=math.radians(6.33),math.radians(-45)
j0=int(np.searchsorted(el,bot)); j1=int(np.searchsorted(el,top))
uu=np.mod(az/(2*np.pi)-.75,1.)*Wp-.5; vv=(el[j0:j1]-bot)/(top-bot)*Hp-.5
def samp(a):
    x0=np.floor(uu).astype(int); fx=(uu-x0)[None,:,None]; y0=np.clip(np.floor(vv).astype(int),0,Hp-2); fy=np.clip(vv-y0,0,1)[:,None,None]
    g=lambda y,x:a[y][:,np.mod(x,Wp)]
    return ((g(y0,x0)*(1-fx)+g(y0,x0+1)*fx)*(1-fy)+(g(y0+1,x0)*(1-fx)+g(y0+1,x0+1)*fx)*fy).astype(np.float32)
C=samp(city); L=samp(lights); A=C[...,3:4]; A=np.clip((A-.6)/.38,0,1)
EL=el[j0:j1][:,None]; AZ=az[None,:]
def sst(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
fr=lambda x:x-np.floor(x)
def rnd(a,b): return fr(np.sin(a*12.9898+b*78.233)*43758.5453)
def windows(amount):
    # street glow and real lit windows, broken into small panes, and homes lit floor by floor in the far towers
    w=L**2
    q1,q2=AZ/.0030,EL/.0024; i1,i2=np.floor(q1),np.floor(q2); f1,f2=q1-i1,q2-i2; r=rnd(i1,i2)
    w=w*((r>.34)*(.8+1.5*fr(r*31.7))*sst(0,.2,f1)*sst(1,.76,f1)*sst(0,.26,f2)*sst(1,.72,f2))[...,None]
    q1,q2=AZ/.0040,EL/.0031; i1,i2=np.floor(q1),np.floor(q2); f1,f2=q1-i1,q2-i2; r=rnd(i1*1.7,i2*2.3); tw=fr(np.sin(np.floor(AZ/.05)*91.7)*4375.85)
    lit=(r<.10+.2*tw)*(f1>.16)*(f1<.84)*(f2>.3)*(f2<.8)*sst(.004,.012,EL)
    col=np.where((fr(r*57.31)>.72)[...,None],np.array([.95,.9,.82]),np.array([1.,.62,.3]))
    w=w+lit[...,None]*col*(.25+.5*fr(r*57.31))[...,None]
    return (w*amount*A).astype(np.float32)
def save(a,name):
    im=bpy.data.images.new(name,W,H,float_buffer=True,alpha=False); im.colorspace_settings.name='Linear Rec.709'
    f=np.ones((H,W,4),np.float32); f[...,:3]=a; im.pixels.foreach_set(f.ravel()); im.file_format='OPEN_EXR'; im.filepath_raw=os.path.abspath(f'hdri/{name}.exr'); im.save(); print(name,a.mean((0,1)))
def sky(name,sunaz):
    s=load(os.path.abspath(f'hdri/{name}.hdr'))[...,:3]; h,w=s.shape[:2]
    lum=s.mean(2); lum[:h//2]=0; k=np.unravel_index(lum.argmax(),lum.shape); print('sun px',k,'el',(k[0]/h-.5)*180,'peak',lum.max())
    # wanted direction (plan): azimuth sunaz measured from north to east
    a=math.radians(sunaz); dx=(math.cos(a)+math.sin(a))*.7071; dz=(-math.cos(a)+math.sin(a))*.7071   # x,z plan
    ph=math.atan2(dz,dx); want=(ph/(2*math.pi)+.5)*w; s=np.roll(s,int(round(want-k[1])),1)
    print('sun dir plan',dx,dz)
    yi=np.clip(((np.arange(H)+.5)/H*h-.5),0,h-1.001); xi=((np.arange(W)+.5)/W*w-.5); y0=yi.astype(int); x0=np.floor(xi).astype(int); fy=(yi-y0)[:,None,None]; fx=(xi-x0)[None,:,None]
    g=lambda y,x:s[y][:,np.mod(x,w)]
    return ((g(y0,x0)*(1-fx)+g(y0,x0+1)*fx)*(1-fy)+(g(y0+1,x0)*(1-fx)+g(y0+1,x0+1)*fx)*fy).astype(np.float32)
# --- sunset
S=sky('belfast_sunset_puresky',262)
hz=S[H//2+int(H*1.2/180)]; 
k=901; ker=np.hanning(k); ker/=ker.sum(); hz=np.stack([np.convolve(np.r_[hz[-k:,i],hz[:,i],hz[:k,i]],ker,'same')[k:-k] for i in range(3)],-1)   # horizon colour by direction
m=float(np.median(hz.mean(1))); hl=hz/(1+hz.mean(1,keepdims=True)/(m*5)); print('m',m,'hl',hl.mean(1).min(),hl.mean(1).max())
g=S.mean(2,keepdims=True); S=np.clip(g+(S-g)*1.5,0,None); mx=S.max(2); ylw=sst(.35,.05,S[...,2]/np.maximum(mx,1e-5)); S[...,1]*=1-.30*ylw; S[...,2]=np.maximum(S[...,2],(.16+.10*ylw)*mx); S=S.astype(np.float32)*np.array([1.08,.94,1.0],np.float32); S[H//2-20:H//2+14]=(hl[None]*np.array([1.1,.86,.84])).astype(np.float32)*.9      # richer evening colour
sunv=np.cos(AZ-math.radians(262)); back=.55+.45*sst(.95,-.3,sunv)          # towards the sun the houses are in shade
cit=C[...,:3]*np.array([1.12,.80,.72])*m*1.3*back[...,None]
haze=(.03+.60*np.exp(-np.abs(EL)/.030))[...,None]; cit=cit*(1-haze)+hl[None]*haze*.8*np.array([1.08,.93,.92])
cit=cit+windows(m*1.8)
out=S.copy(); out[:j0]=m*.12; out[j0:j1]=S[j0:j1]*(1-A)+cit*A
below=(EL[:,0]<0); out[j0:j1][below]=np.where(A[below]>.5,out[j0:j1][below],cit[below])
save(out,'w_sunset')
# --- day
D=sky('kloofendal_48d_partly_cloudy_puresky',232); md=float(np.median(D[H//2+40:H//2+400].mean(2))); print('day sky level',md)
D=np.minimum(D,md*9); hzd=D[H//2+30:H//2+60].mean((0,1)); hk=(.02+.42*np.exp(-np.abs(EL)/.035))[...,None]
cit=C[...,:3]*np.array([1.05,1.,.95])*md*1.5; cit=cit*(1-hk)+hzd*hk*.95
D[:j0]=md*.25; D[j0:j1]=D[j0:j1]*(1-A)+cit*A; D[j0:j1][below]=cit[below]; D/=md; save(D,'w_day'); day=D[H//2-700:H//2+900:2,::4].copy(); del D
# --- blue hour
t=np.clip(el/(np.pi/2),0,1)[:,None,None]
W2=np.array([.020,.034,.105]); Z2=np.array([.0035,.0085,.040]); N=(W2*(1-t**.42)+Z2*t**.42)
glow=(sst(.2,1,np.cos(az-math.radians(268))))[None,:,None]*np.exp(-np.clip(el,0,2)/.10)[:,None,None]*np.array([.085,.040,.034])
N=(N+glow).astype(np.float32)*np.ones((H,W,1),np.float32)
lp=(C[...,:3]@np.array([.3,.55,.15]))[...,None]; near=np.exp(-np.abs(EL)/.05)[...,None]
cit=lp*np.array([.030,.036,.062])+near*np.array([.016,.014,.028])*.8+windows(1.5)*np.array([1.,.78,.55])
N[:j0]=.001; N[j0:j1]=N[j0:j1]*(1-A)+cit*A; b=EL[:,0]<0; N[j0:j1][b]=cit[b]
save(N,'w_night')
# small previews
for n,a,e in(('w_day',None,.5),('w_sunset',out,1.0/max(m,1e-6)*.35),('w_night',N,6.)):
    p=np.clip((day if a is None else a[H//2-700:H//2+900:2,::4])*e,0,None); p=(p/(1+p))**(1/2.2); im=bpy.data.images.new('p'+n,p.shape[1],p.shape[0]); f=np.ones((*p.shape[:2],4),np.float32); f[...,:3]=p; im.pixels.foreach_set(f.ravel()); im.file_format='JPEG'; im.filepath_raw=os.path.abspath(f'prev_{n}.jpg'); im.save()
print('horizon mean',m)
