import sys, os; sys.path.insert(0,os.path.join(os.getcwd(),os.environ.get('SCR','scr')))
from lib import *
MODE=os.environ.get('MODE','night'); NIGHT=MODE=='night'; DAY=MODE=='day'
bpy.ops.wm.read_factory_settings(use_empty=True); random.seed(4)
P=json.load(open('plan2.json')); H=2.95; DC=2.80
ROOM=os.environ.get('ROOM','')   # a room of the private wing, or '' for the public space
K=1.0 if NIGHT else (((.8 if DAY else .95)*{'dress':1.5,'msuite':1.9,'master':.9}.get(ROOM,1)) if ROOM not in('','entry','hall') else ((1.15 if DAY else 1.2) if ROOM=='hall' else (.5 if DAY else .55)))       # lamps are on in the evening too, a little lower
# ---------- materials
LIME=stone('lime',('#b9a88f','#c8b99f','#d3c6ae'),('#a08d72','#e0d5c0'),tile=(1.2,1.2,'xy'),rough=(.13,.26),scale=.9,grout='#9c8c74',vmix=(.35,.35))
LIMEWX=stone('limewx',('#bfae94','#ccbda3','#d8cbb4'),('#a59376','#e5dbc8'),tile=(1.45,.72,'xz'),rough=(.45,.62),scale=.8,grout='#8d7d66',vmix=(.4,.35))
LIMEWZ=stone('limewz',('#bfae94','#ccbda3','#d8cbb4'),('#a59376','#e5dbc8'),tile=(1.45,.72,'yz'),rough=(.45,.62),scale=.8,grout='#8d7d66',vmix=(.4,.35))
CALA=stone('cala',('#e4dfd7','#efebe4','#f6f3ee'),('#8c8073','#b9a68a'),rough=(.07,.14),scale=.9,veinw=(.030,.008),vmix=(.75,.45))
EMPE=stone('empe',('#1d1512','#2c201a','#3d2c22'),('#c79d6e','#8e6a4b'),rough=(.07,.16),scale=1.15,veinw=(.012,.006),vmix=(.85,.7))
TRAV=stone('trav',('#b39c7f','#c4af92','#d5c3a8'),('#927a5c','#e3d5bd'),rough=(.28,.42),scale=2.2)
WAL=pbr('walnut','walnut_veneer',1.6,tint='#eccbab',sat=.88,val=.95,gamma=1.15,rough=(.22,.52),coat=.12)
WALH=pbr('walnuth','walnut_veneer',1.6,rot=(0,math.pi/2,0),tint='#eccbab',sat=.88,val=.95,gamma=1.15,rough=(.22,.50),coat=.15)
WALT=pbr('walnutt','walnut_veneer_02',1.4,tint='#eecdac',sat=.88,val=1.0,gamma=1.12,rough=(.18,.42),coat=.25)
PLAS=pbr('plaster','plastered_wall',2.2,tint='#fff2e0',sat=.35,val=1.45,rough=(.7,.95),**({'nor':.45,'flat':0 if ROOM=='entry' else .62} if ROOM else {}))
CEIL=plain('ceil','#efe7dc',.9,bump=(14,.05,.002)); BRZ=plain('bronzepl','#8a5f45',.38,metal=.55,bump=(9,.12,.003))
BLK=plain('blk','#14120f',.38,metal=.6); BRASS=plain('brass','#c79a5b',.22,metal=1); DGL=plain('dglass','#050505',.06,coat=1); CHR=plain('steel','#b9b4ac',.25,metal=1)
BOU=fabric('boucle','#e6dccb'); BOU2=fabric('boucle2','#d6c7b0'); TERR=fabric('terr','#a5532f','linen'); LIN=fabric('linen','#cdbda4','linen'); OLV=fabric('olive','#6b6747','linen'); DKF=fabric('dkf','#4a3a2e','linen')
LEA=pbr('cognac','fabric_leather_02',.9,sat=1.05,val=.95,rough=(.3,.6)); SOIL=plain('soil','#21170f',.95,bump=(40,1,.02)); CER=plain('cer','#ded3c3',.55,bump=(30,.12,.003)); CERD=plain('cerd','#2a221d',.42,bump=(24,.2,.004)); CLAY=plain('clay','#a86443',.7,bump=(28,.2,.004))
GLS=glass('glass'); GLT=glass('glasstable',(.97,.985,.98,1),-.02); RGL=glass('railglass',(.975,.985,.98,1),-.03,.32)
DECK=pbr('deck','wood_floor_deck',2.4,tint='#e9c9a4',sat=.52,val=1.05,rough=(.55,.9)); CONC=plain('conc','#8c8378',.7,bump=(12,.2,.004)); DARKW=plain('darkw','#1b1a19',.6)
def opal(name,col,st,cam):   # milk glass: bright heart, softer rim
    m=emission(name,col,st,cam); N,L=m.node_tree.nodes,m.node_tree.links; lw=N.new('ShaderNodeLayerWeight'); lw.inputs[0].default_value=.5; e=next(n for n in N if n.type=='EMISSION'); mr=next(n for n in N if n.type=='MAP_RANGE'); k=math_(N,L,'SUBTRACT',1.15,math_(N,L,'MULTIPLY',lw.outputs['Facing'],.75)); L.new(math_(N,L,'MULTIPLY',mr.outputs[0],k),e.inputs[1]); return m
K*=1.35 if STYLE=='noir' else 1.
LED=emission('led','#ffc890',26*K); LEDS=emission('leds','#ffc890',16*K); DOT=emission('dot','#ffd7a6',60*K,9); OPAL=opal('opal','#ffd6a4',2.6*K,.62 if NIGHT else 1.0); CAND=emission('cand','#ff9a3d',30)

# ---------- shell
def side(k): return 'x' if k else 'z'
LIMEWALLS={0:LIMEWZ,2:LIMEWZ,8:LIMEWX,9:LIMEWZ}
def wallbox(w,a,b,y0,y1,mat):
    x1,z1,x2,z2,t=w[:5]
    if abs(x2-x1)>abs(z2-z1): box(a,b,z1-t/2,z1+t/2,y0,y1,mat,name='wall')
    else: box(x1-t/2,x1+t/2,a,b,y0,y1,mat,name='wall')
def frame(w,a,b,y0,y1,kind):
    x1,z1,x2,z2,t=w[:5]; hor=abs(x2-x1)>abs(z2-z1); c=z1 if hor else x1; f=.055; d=.045
    def bx(u0,u1,v0,v1,off=0,dd=d,m=BLK):
        if hor: return box(u0,u1,c-dd+off,c+dd+off,v0,v1,m,.003,'frame')
        return box(c-dd+off,c+dd+off,u0,u1,v0,v1,m,.003,'frame')
    bx(a,b,y0,y0+f*.6); bx(a,b,y1-f,y1); bx(a,a+f,y0,y1); bx(b-f,b,y0,y1)
    n=max(1,round((b-a)/1.55)); 
    for i in range(1,n): u=a+(b-a)*i/n; bx(u-f*.55,u+f*.55,y0,y1,0)
    if hor: o=mesh('glass',[V(a,c,y0),V(b,c,y0),V(b,c,y1),V(a,c,y1)],[(0,1,2,3)],GLS)
    else: o=mesh('glass',[V(c,a,y0),V(c,b,y0),V(c,b,y1),V(c,a,y1)],[(0,1,2,3)],GLS)
# helpers that the mouldings need
def spot(x,z,y,to,e,ang=60,col=(1,.80,.58),r=.03,blend=.6):
    pass
    l=bpy.data.lights.new('s','SPOT'); l.energy=e*K; l.spot_size=math.radians(ang); l.spot_blend=blend; l.shadow_soft_size=r; l.color=col; o=link(bpy.data.objects.new('s',l)); o.location=V(x,z,y); o.rotation_euler=(V(*to)-V(x,z,y)).to_track_quat('-Z','Y').to_euler(); return o
def point(x,z,y,e,r=.06,col=(1,.79,.56)):
    l=bpy.data.lights.new('p','POINT'); l.energy=e*K; l.shadow_soft_size=r; l.color=col; o=link(bpy.data.objects.new('p',l)); o.location=V(x,z,y); o.visible_glossy=False; o.visible_camera=False; return o
exec(open(os.path.join(os.environ['SCR'],'klas.py')).read())
# walls
DOORM={18:('steel',PNT),10:('entry',INKP)}
for i,w in enumerate(P['walls']):
    if w[5]=='low': continue
    x1,z1,x2,z2,t=w[:5]; hor=abs(x2-x1)>abs(z2-z1); a,b=(x1,x2) if hor else (z1,z2); mat=LIMEWALLS.get(i,PLAS)
    ops=sorted([o for o in P['openings'] if o[0]==i],key=lambda o:o[1]); cur=a
    for _,u0,u1,ty,s,h in ops:
        if u0>cur: wallbox(w,cur,u0,0,H,mat)
        if s>0.03: wallbox(w,u0,u1,0,s,mat)
        elif ty in('win','slide'): wallbox(w,u0,u1,-.05,.012,BLK)
        wallbox(w,u0,u1,h,H,mat); cur=u1; c=z1 if hor else x1; m=(u0+u1)/2
        if ty in('win','slide'): frame(w,u0,u1,max(s,.012),h,ty); continue
        kind,dm=DOORM.get(i,('door',PNT)); sides=((m,z1+t/2,NO),(m,z1-t/2,SO)) if hor else ((x1+t/2,m,WE),(x1-t/2,m,EA))
        if ty!='open': (box(u0,u1,c-.022,c+.022,.006,h,dm,.002,'door') if hor else box(c-.022,c+.022,u0,u1,.006,h,dm,.002,'door'))
        for q in sides:
            with G(*q): (casing(-(u1-u0)/2,(u1-u0)/2,h) if ty=='open' else doorface(u1-u0,h,dm,t,kind))
    if b>cur: wallbox(w,cur,b,0,H,mat)

[box(*r,-.3,0,LIME,name='floor') for r in((-.25,2.95,1.39,8.38),(2.95,9.57,-.25,8.38),(9.57,22.34,-.75,8.38))]; box(14.6,22.3,8.38,11.5,-.3,-.01,CONC)
[box(*r,H,H+.3,CEIL,name='roof') for r in((-.25,2.95,1.39,8.38),(2.95,9.57,-.25,8.38),(9.57,22.34,-.75,8.38))]
SHELL={o.name for o in bpy.data.objects}
def strip(pts,y,r=.007,m=None,cyc=False): return tube([(x,z,y) for x,z in pts],r,m or LED,'ledstrip',cyc,2)
def down(x,z,e=22,ang=62,y=DC):
    pass
    o=lathe([(.036,0),(.036,-.002),(.026,-.002),(.022,.018)],BLK,(x,z,y),24); d=mesh('dot',[V(x+.021*math.cos(t),z+.021*math.sin(t),y-.0032) for t in [i/16*2*math.pi for i in range(16)]],[tuple(range(16))],DOT)
    d.visible_diffuse=False; d.visible_glossy=True; spot(x,z,y-.01,(x,z,0),e,ang)
CORD=cord('cordseat','#c9ad7c',120) if STYLE else None
exec(open(os.path.join(os.environ['SCR'],'forms.py')).read())
def flame():
    m=bpy.data.materials.new('flame'); m.use_nodes=True; N,L=m.node_tree.nodes,m.node_tree.links; N.clear(); uv=N.new('ShaderNodeTexCoord'); sp=N.new('ShaderNodeSeparateXYZ'); L.new(uv.outputs['Object'],sp.inputs[0])
    y=math_(N,L,'DIVIDE',math_(N,L,'SUBTRACT',sp.outputs[2],.51),.30); mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(9,1,3.2); L.new(uv.outputs['Object'],mp.inputs[0]); n=noise(N,L,mp.outputs[0],1.0,4,1.6)
    f=math_(N,L,'SUBTRACT',math_(N,L,'MULTIPLY',n,1.75),math_(N,L,'ADD',math_(N,L,'MULTIPLY',y,.95),.42)); a=math_(N,L,'MINIMUM',math_(N,L,'MAXIMUM',math_(N,L,'MULTIPLY',f,3.2),0.),1.)
    r=ramp(N,[(0,'#c92a00'),(.45,'#ff7a14'),(1,'#ffd27a')]); L.new(a,r.inputs[0]); e=N.new('ShaderNodeEmission'); L.new(r.outputs[0],e.inputs[0]); e.inputs[1].default_value=(1.5 if NIGHT else 2.6); t=N.new('ShaderNodeBsdfTransparent'); mx=N.new('ShaderNodeMixShader'); o=N.new('ShaderNodeOutputMaterial'); L.new(a,mx.inputs[0]); L.new(t.outputs[0],mx.inputs[1]); L.new(e.outputs[0],mx.inputs[2]); L.new(mx.outputs[0],o.inputs[0]); return m
FL=flame()
# lit walnut niche wall east of the lounge (x 7.98, z 6.38..7.7)
def shelf(x,z0,z1,y0,y1,dx,n,mat=WAL):   # shelf unit against a wall at x, opening towards -x
    box(x-dx,x,z0,z0+.03,y0,y1,mat,.002); box(x-dx,x,z1-.03,z1,y0,y1,mat,.002); box(x-.02,x,z0,z1,y0,y1,mat); box(x-dx,x,z0,z1,y1-.03,y1,mat,.002); ys=[]
    for i in range(n+1):
        y=y0+(y1-.03-y0)*i/n; 
        if i<n: box(x-dx,x,z0,z1,y,y+.03,mat,.002); ys.append(y+.03)
        if i>0: strip([(x-.04,z0+.05),(x-.04,z1-.05)],y-.004,.004,LEDS)
    return ys
def books(x,z0,z1,y,dep=.17,seed=0,lay=False):
    t=ph('decorative_book_set_01'); r=random.Random(seed); ks=sorted(k for k in t if 'book_' in k and 'cover' in k); z=z0
    while z<z1:
        o0=t[r.choice(ks)]; w=max(.02,min(.05,o0.bound_box[6][0]-o0.bound_box[0][0])); o=o0.copy(); link(o); s=.95+r.random()*.22
        for m in o.modifiers: m.show_viewport=m.show_render=m.type!='SUBSURF' and m.type!='DISPLACE'
        o.location=V(x,z+w*s/2,y); o.rotation_euler=(0,0,-math.pi/2); o.scale=(s,s,s); z+=w*s+.003
def stack(x,z,y,n,rot=.2,seed=1):
    t=ph('decorative_book_set_01'); r=random.Random(seed); ks=sorted(k for k in t if 'catalogue_hard' in k)
    for i in range(n):
        o=t[ks[(i+seed)%len(ks)]].copy(); link(o); w=.025
        for m in o.modifiers: m.show_viewport=m.show_render=m.type not in('SUBSURF','DISPLACE')
        o.rotation_euler=Euler((0,math.pi/2,rot+r.uniform(-.25,.25))); bpy.context.view_layer.update(); c=[o.rotation_euler.to_matrix()@Vector(b) for b in o.bound_box]; lo=min(v.z for v in c); hi=max(v.z for v in c); cx=sum(v.x for v in c)/8; cy=sum(v.y for v in c)/8
        o.location=V(x,z,y)-Vector((cx,cy,lo)); y+=hi-lo+.001
    return y
def vase(k,x,z,y,s=1,mat=None,rot=0):
    o=inst(k,k,x,z,y,rot,s)
    if mat: o.data=o.data.copy(); o.data.materials.clear(); o.data.materials.append(mat)
    return o
def flutes(x0,x1,z,y0,y1,mat,p=.032,s=1):
    v=[];f=[];n=int((x1-x0)/p); k=6
    for i in range(n):
        for j in range(k+1):
            t=j/k*math.pi; x=x0+(i+.5)*p-math.cos(t)*p*.47; zz=z+s*math.sin(t)*p*.42; v+= [V(x,zz,y0),V(x,zz,y1)]
            if i or j: q=len(v); f.append((q-4,q-2,q-1,q-3) if s>0 else (q-4,q-3,q-1,q-2))
    return mesh('flutes',v,f,mat,True)
def stool(x,z,rot):
    M=Matrix.Translation(V(x,z,0))@Matrix.Rotation(rot,4,'Z')
    o=soft(.44,.42,.10,.045,LEA,(.015,0),(10,10,3)); o.matrix_world=M@Matrix.Translation((0,0,.67))
    b=soft(.62,.055,.20,.026,LEA,(0,.006),(18,2,6),warp=lambda p:(math.sin(p[0]/.235)*(.235-p[1]),-math.cos(p[0]/.235)*(.235-p[1])*-1*-1,p[2])); b.matrix_world=M@Matrix.Translation((0,0,.85))
    for sx in(-1,1):
        for sy in(-1,1): t=tube([(0,0,0),(0,0,1)],.011,BRASS); t.data.splines[0].points[0].co=(sx*.20,sy*.19,0,1); t.data.splines[0].points[1].co=(sx*.15,sy*.15,.64,1); t.matrix_world=M
    t=tube([(0,0,0)]*4,.008,BRASS,cyclic=True); 
    for p,c in zip(t.data.splines[0].points,((-.187,-.18),(.187,-.18),(.187,.18),(-.187,.18))): p.co=(*c,.22,1)
    t.matrix_world=M
def stad(cx,cz,L,D,n=24): r=D/2; c=L/2-r; return [(cx+c+r*math.sin(t),cz-r*math.cos(t)) for t in [i/n*math.pi for i in range(n+1)]]+[(cx-c-r*math.sin(t),cz+r*math.cos(t)) for t in [i/n*math.pi for i in range(n+1)]]
def rr4(x0,x1,z0,z1,r,n=8): return [(cx+r*math.cos(math.radians(a+90*i/n)),cz+r*math.sin(math.radians(a+90*i/n))) for cx,cz,a in((x1-r,z0+r,-90),(x1-r,z1-r,0),(x0+r,z1-r,90),(x0+r,z0+r,180)) for i in range(n+1)]
def chair(x,z,rot,mat=BOU,leg=WAL,s=1.):
    """barrel dining chair, back towards local +y"""
    M=Matrix.Translation(V(x,z,0))@Matrix.Rotation(rot,4,'Z')@Matrix.Scale(s,4)
    o=soft(.50,.50,.13,.055,mat,(.02,.01),(10,10,3),warp=lambda p:(p[0]*(1-.10*max(0,p[1]/.25)),p[1],p[2]),wr=.0015); o.matrix_world=M@Matrix.Translation((0,-.01,.415))
    R=.275; b=soft(R*3.5,.075,.40,.036,mat,(.0,.012),(40,3,10),warp=lambda p:(math.sin(p[0]/R)*(R+p[1]),math.cos(p[0]/R)*(R+p[1]),p[2]*(1-.33*min(1,abs(p[0]/R)/1.75)**2)-.07*min(1,abs(p[0]/R)/1.75)**2),wr=.001,seed=3); b.matrix_world=M@Matrix.Translation((0,-.02,.60))
    for sx in(-1,1):
        for sy in(-1,1):
            l=lathe([(.011,0),(.019,.36)],leg,(0,0,0),16); l.matrix_world=M@Matrix.Translation((sx*.19,sy*.17,0))@Matrix.Rotation(sx*.06,4,'Y')@Matrix.Rotation(-sy*.06,4,'X')
def branch(x,z,y,h,n,seed,mat,sp=.5,leaf=.035):
    r=random.Random(seed)
    for k in range(n):
        a=r.uniform(0,6.28); t=r.uniform(.25,1)*sp; pts=[(x,z,y),(x+math.cos(a)*t*.3,z+math.sin(a)*t*.3,y+h*.5),(x+math.cos(a)*t,z+math.sin(a)*t,y+h*r.uniform(.8,1.05))]; spline(pts,.0022,DKW)
        v=[];f=[]
        for i in range(34):
            u=.35+.65*i/34; q=[(1-u)**2*a_+2*u*(1-u)*b_+u*u*c_ for a_,b_,c_ in zip(*pts)]; b=r.uniform(0,6.28); e=r.uniform(-.3,.9); d=Vector((math.cos(b)*math.cos(e),math.sin(b)*math.cos(e),math.sin(e))); sd=d.cross(Vector((0,0,1))).normalized()*leaf*.19; l=leaf*r.uniform(.7,1.2); o=V(*q); j=len(v); v+=[o,o+d*l*.5+sd,o+d*l,o+d*l*.5-sd]; f.append((j,j+1,j+2,j+3))
        mesh('leaf',v,f,mat)
DKW=plain('twig','#4a3b2c',.8); OLL=plain('oliveleaf','#6d7350',.55,Subsurface_Weight=.0)
def globe(x,z,y,r):
    lathe([(0,-r)]+[(r*math.sin(t),-r*math.cos(t)) for t in [i/24*math.pi for i in range(1,23)]]+[(r*.2,r*.97)],OPAL,(x,z,y),48,'globe'); lathe([(r*.34,-.012),(r*.34,.01),(.008,.03),(.008,.05)],BRASS,(x,z,y+r*.95),32); tube([(x,z,y+r+.03),(x,z,DC)],.0025,BLK); p=point(x,z,y,9*(r/.1)**2*.6,r*1.02); return p
SC=(5.55,6.55)
def arcw(c,R): return lambda p:(c[0]+(R+p[1])*math.cos(A0+p[0]/R),-c[1]-(-1)*(R+p[1])*math.sin(A0+p[0]/R),p[2])
def sofa(c,R,a0,a1,n,mat):
    global A0   # angles in blender plane: 0 = +x (east), 90 = north (up the plan)
    L=(a1-a0)*R; e=L/n
    for i in range(n):
        A0=a0+(i+.5)*(a1-a0)/n
        soft(e-.006,.80,.20,.075,mat,(.022,.01),(18,16,4),warp=lambda p,A=A0:(c[0]+(R+p[1])*math.cos(A+p[0]/R),-c[1]+(R+p[1])*math.sin(A+p[0]/R),p[2]+.345),wr=.0022,seed=i,name='seat')
        soft(e*1.25-.01,.24,.44,.10,mat,(.0,.022),(22,5,10),warp=lambda p,A=A0:(c[0]+(R+.36+p[1]+p[2]*.10)*math.cos(A+p[0]/(R+.36)),-c[1]+(R+.36+p[1]+p[2]*.10)*math.sin(A+p[0]/(R+.36)),p[2]+.60),wr=.002,seed=i+9,name='back')
    A0=(a0+a1)/2
    soft(L*1.0,.92,.19,.06,mat,(0,.01),(70,6,4),warp=lambda p,A=A0:(c[0]+(R+.03+p[1])*math.cos(A+p[0]/R),-c[1]+(R+.03+p[1])*math.sin(A+p[0]/R),p[2]+.155),name='base')
    soft(L*.97,.74,.06,.01,DARKW,(0,0),(60,2,1),warp=lambda p,A=A0:(c[0]+(R+.03+p[1])*math.cos(A+p[0]/R),-c[1]+(R+.03+p[1])*math.sin(A+p[0]/R),p[2]+.03),name='plinth')
def pillow(a,R,s,mat,lean=.38,seed=0,y=.66,tw=0,at=None):
    a=math.radians(a); x=SC[0]+R*math.cos(a); z=SC[1]-R*math.sin(a)
    if at: x,z=at
    n=18; v=[]; f=[]
    for sd in(-1,1):
        for i in range(n+1):
            for j in range(n+1):
                u,w=-1+2*i/n,-1+2*j/n; t=.012+.085*((1-u**4)*(1-w**4))**.55; k=1-.075*(1-abs(u*w)**1.5)*(max(abs(u),abs(w))**3); g=.006*math.sin(u*5+seed)*math.cos(w*4+seed*2)
                v.append((s/2*u*k,sd*t+g,s/2*w*k))
    q=(n+1)**2; I=lambda sd,i,j:(0 if sd<0 else q)+i*(n+1)+j
    for i in range(n):
        for j in range(n): f.append((I(-1,i,j),I(-1,i+1,j),I(-1,i+1,j+1),I(-1,i,j+1))); f.append((I(1,i,j),I(1,i,j+1),I(1,i+1,j+1),I(1,i+1,j)))
    for i in range(n): f+= [(I(-1,i,0),I(1,i,0),I(1,i+1,0),I(-1,i+1,0)),(I(-1,i,n),I(-1,i+1,n),I(1,i+1,n),I(1,i,n)),(I(-1,0,i),I(-1,0,i+1),I(1,0,i+1),I(1,0,i)),(I(-1,n,i),I(1,n,i),I(1,n,i+1),I(-1,n,i+1))]
    o=mesh('pillow',v,f,mat,True); o.matrix_world=Matrix.Translation(V(x,z,y))@Matrix.Rotation(a-math.pi/2+tw,4,'Z')@Matrix.Rotation(-lean,4,'X')
RUG=fabric('rug','#d9ccb8')
def pebble(x,z,y0,y1,a,b,rot,mat,n=72,w=.08):
    v=[];f=[]; prof=[(.80,0),(.86,.03),(.93,.35),(1,.80),(1,.93),(.97,.985),(.90,1)]
    for r,h in prof:
        for i in range(n): t=i/n*2*math.pi; q=r*(1+w*math.cos(2*t+.6)+w*.5*math.cos(3*t)); v.append(V(x,z,0)+Matrix.Rotation(rot,3,'Z')@Vector((a*q*math.cos(t),b*q*math.sin(t),y0+(y1-y0)*h)))
    for j in range(len(prof)-1):
        for i in range(n): f.append((j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i))
    f.append(tuple((len(prof)-1)*n+i for i in range(n))); o=mesh('pebble',v,f,mat,True); o.data.set_sharp_from_angle(angle=.9); return o
def pach(k,x,z,y,rot,s):
    for p in('leaves','bark'): inst('pachira_aquatica_01',f'pachira_aquatica_01_{p}_{k}',x,z,y,rot,s)
def pot(x,z,r,h,mat): lathe([(r*.72,0),(r*.80,.01),(r,h*.92),(r,h),(r*.9,h),(r*.88,h*.9),(0,h*.9)],mat,(x,z,0),64); lathe([(0,.01),(r*.88,0)],SOIL,(x,z,h*.91),32)
def art(x0,x1,y0,y1,z,s,cols,seed):   # z plane, facing s
    r=random.Random(seed); box(x0,x1,z,z+s*.035,y0,y1,WAL,.002); box(x0+.02,x1-.02,z+s*.030,z+s*.037,y0+.02,y1-.02,plain('cv','#e9dfcf',.9,bump=(200,.3,.001)))
    for i,c in enumerate(cols):
        c=ARTC.get(c,c); cx=x0+(x1-x0)*r.uniform(.32,.68); cy=y0+(y1-y0)*r.uniform(.28,.72); a=(x1-x0)*r.uniform(.14,.27); b=(y1-y0)*r.uniform(.12,.26); n=60; ph_=r.random()*6
        v=[V(cx+a*(1+.13*math.sin(2*t+ph_)+.06*math.sin(5*t))*math.cos(t),z+s*(.0375+i*.0003),cy+b*(1+.11*math.cos(3*t+ph_))*math.sin(t)) for t in [k/n*2*math.pi for k in range(n)]]; mesh('blob',v,[tuple(range(n))],plain(f'pt{i}{seed}',c,.85,bump=(60,.3,.002)))
def curtain(x,z,L,axis,mat,y1=DC+.1,amp=.045,p=.125,seed=0):
    r=random.Random(seed); n=int(L/p*14); rows=10; v=[];f=[]; ph_=[r.uniform(-.5,.5) for _ in range(int(L/p)+3)]
    for j in range(rows+1):
        h=j/rows; 
        for i in range(n+1):
            u=i/n*L; q=u/p; w=math.sin(q*2*math.pi+ph_[int(q)]*.5)*amp*(1-.35*h)+.008*math.sin(q*1.3+h*4); a=(x+u,z+w,.01+(y1-.01)*h) if axis=='x' else (x+w,z+u,.01+(y1-.01)*h); v.append(V(*a))
    for j in range(rows):
        for i in range(n): k=j*(n+1)+i; f.append((k,k+1,k+n+2,k+n+1))
    return mesh('curtain',v,f,mat,True)
def sheer():
    m,N,L,p=newmat('sheer'); N.remove(p); t=N.new('ShaderNodeBsdfTranslucent'); d=N.new('ShaderNodeBsdfDiffuse'); tr=N.new('ShaderNodeBsdfTransparent'); c=rgb('#efe6d8'); t.inputs[0].default_value=c; d.inputs[0].default_value=c; a=N.new('ShaderNodeMixShader'); a.inputs[0].default_value=.5; b=N.new('ShaderNodeMixShader'); b.inputs[0].default_value=.22; L.new(d.outputs[0],a.inputs[1]); L.new(t.outputs[0],a.inputs[2]); L.new(a.outputs[0],b.inputs[1]); L.new(tr.outputs[0],b.inputs[2]); o=next(n for n in N if n.type=='OUTPUT_MATERIAL'); L.new(b.outputs[0],o.inputs[0]); return m
SH=sheer()
SHD=plain('shade','#f2e3cb',.9,emit=1.0*K)
# ---------- the public rooms

# ceiling: lowered, with a lit tray over every group of furniture; the glass walls keep a pocket for the curtains
TR=[(4.62,7.86,3.72,7.10),(3.72,6.38,.74,2.72),(7.85,11.05,1.35,3.10),(8.75,12.35,4.25,5.45)]
slab([(.24,1.88),(3.44,1.88),(3.44,.24),(12.495,.24),(12.495,3.375),(18.875,3.375),(18.875,4.305),(13.0,4.305),(13.0,6.255),(7.975,6.255),(7.975,7.89),(.24,7.89)],[list(reversed(rect(*t))) for t in TR],DC,DC+.03,CEIL,0,'dropceil')
for a,b,c,d in TR: traymould(a,b,c,d,DC); strip([(a-.05,c-.05),(b+.05,c-.05),(b+.05,d+.05),(a-.05,d+.05)],DC+.055,cyc=True)
strip([(.27,7.86),(.27,1.91),(3.47,1.91),(3.47,.27),(8.25,.27)],DC+.045); strip([(.3,7.86),(4.3,7.86)],DC+.045)
crown([(12.49,3.37),(18.87,3.37),(18.87,4.30),(13.0,4.30),(13.0,5.66),(11.05,5.66),(11.05,6.26),(7.98,6.26),(7.98,7.78),(7.38,7.78),(7.38,7.62),(5.10,7.62),(5.10,7.78),(4.50,7.78),(4.50,8.13)],DC,False)
for x,z in((1.0,2.6),(2.6,2.4),(.9,4.6),(2.9,4.6),(2.9,6.6),(3.9,3.1),(5.0,3.1),(6.9,1.1),(6.9,2.4),(7.4,3.45),(8.5,3.75),(10.4,3.75),(11.5,3.75),(11.45,1.9),(11.45,2.8),(8.35,5.0),(14.0,3.86),(15.4,3.86),(16.8,3.86),(18.2,3.86)): down(x,z,38 if x>13 else 20)
# panelling
wall_('S',7.98,9.415,6.26); wall_('S',10.685,11.05,6.26,n=1); wall_('E',6.26,7.78,7.98); wall_('E',4.286,5.66,13.0)
for a,b in((13.0,13.735),(14.525,14.835),(15.785,17.465),(18.435,18.87)): wall_('S',a,b,4.30)
for a,b in((12.49,14.735),(15.705,16.715),(17.685,18.87)): wall_('N',a,b,3.37)
wall_('N',3.2,6.62,0,n=4,top=.975,rail=False,tiers=((.24,.86),)); box(3.2,6.62,0,.055,.955,.985,PNT,.006); wall_('W',1.35,1.64,3.2,n=1,rail=False)
wall_('E',3.37,4.30,18.87,n=1); wall_('S',4.20,4.50,8.13,n=1)
for s_,a,b,c,h in(('S',9.5,10.6,6.26,2.4),('S',13.82,14.44,4.30,2.25),('S',14.92,15.70,4.30,2.25),('S',17.55,18.35,4.31,2.25),('N',14.82,15.62,3.37,2.25),('N',16.8,17.6,3.37,2.25)): over(s_,a,b,c,h)
# ---------- the fireplace, on the axis of the lounge
FX,FZ=6.24,7.62
box(5.10,7.38,FZ,8.13,1.14,DC+.02,PNT); box(5.10,5.66,FZ,8.13,0,1.14,PNT); box(6.82,7.38,FZ,8.13,0,1.14,PNT); box(5.66,6.82,FZ,8.13,.80,1.14,PNT); box(5.66,6.82,8.08,8.13,0,.80,DARKW); box(5.66,6.82,FZ+.02,8.08,0,.045,DARKW)
HB_=stone('firebrick',('#2a2521','#332d28','#3d362f'),('#1c1815','#4a4239'),tile=(.23,.075,'xz'),rough=(.7,.9),scale=3.,grout='#15120f'); box(5.66,6.82,8.05,8.08,.045,.80,HB_)
with G(FX,FZ,SO):
    for s in(-1,1): box(min(s*.58,s*.66),max(s*.58,s*.66),0,.03,0,.80,EMPE,.002)
    box(-.66,.66,0,.03,.78,.88,EMPE,.002)
    for s in(-1,1):   # marble pilasters with a raised frame
        a,b=sorted((s*.66,s*.92)); box(a,b,0,.11,.0,1.08,CALA,.004); box(a-.012,b+.012,0,.125,0,.15,CALA,.006); frm(a+.045,b-.045,.22,.92,CALA,.11,.8); box(a-.012,b+.012,0,.13,1.0,1.045,CALA,.006)
    box(-.659,.659,0,.109,.86,1.08,CALA,.002); frm(-.60,.60,.915,1.035,CALA,.11,.7)
    sweep([(1.00,0),(1.00,.19),(-1.00,.19),(-1.00,0)],[(-.06,1.085),(-.055,1.10),(-.03,1.125),(0,1.135),(.012,1.150),(.012,1.185)],CALA,False,lambda a,b,c: V(a,b,c),'mantel') if 0 else None
    box(-.96,.96,0,.15,1.075,1.105,CALA,.008); box(-1.00,1.00,0,.185,1.105,1.135,CALA,.010); box(-1.04,1.04,0,.225,1.135,1.175,CALA,.008)
    wain(-1.14,1.14,1,DC,False,tiers=(),base=False) if 0 else None
    framed(-.56,.56,1.36,2.40,'mirror',arch_=True); [sconce(s*.84,1.80) for s in(-1,1)]; [frm(s*.84-.20,s*.84+.20,1.30,DC-.25,PNT,0) for s in(-1,1)]
    tlamp(-.86,.115,1.175,.62,CERD) if 0 else None
    vase('ceramic_vase_02',-.80,.11,1.175,.85,CERD); vase('ceramic_vase_01',-.58,.10,1.175,.9,CER); stack(.72,.11,1.175,2,.1,3); cyl(.50,.11,.032,1.175,1.25,CLAY); lathe([(0,0),(.006,.008),(.004,.022),(0,.038)],CAND,(.50,.11,1.25),12)
    for s in(-1,1):
        box(s*.50-.011,s*.50+.011,-.05,-.03,.05,.30,BRASS,.003); lathe([(0,-.02),(.018,-.008),(.018,.008),(0,.02)],BRASS,(s*.50,-.04,.32),24)
    box(-.50,.50,-.045,-.035,.15,.165,BRASS,.002)
box(5.655,5.68,FZ+.001,8.06,.0,.801,HB_); box(6.80,6.825,FZ+.001,8.06,.0,.801,HB_); box(5.66,6.82,FZ+.001,8.06,.785,.802,DARKW)
box(5.10,7.38,7.12,FZ,0,.022,CALA,.004,'hearth'); box(5.05,7.43,7.07,FZ,0,.012,EMPE,.002)
for i,(a,b,c,d,y) in enumerate(((5.86,7.80,6.60,7.86,.12),(5.92,7.92,6.66,7.80,.13),(5.98,7.84,6.48,7.90,.20))): tube([(a,b,y),(c,d,y+.02)],.045,DKF,'log')
for k,z in enumerate((7.80,7.85,7.90)):
    o=mesh('flame',[V(5.80,z,.51),V(6.68,z,.51),V(6.68,z,.82),V(5.80,z,.82)],[(0,1,2,3)],FL); o.scale=(1,1,1.35); o.location.z=-.53
for x in(5.95,6.24,6.53): point(x,7.82,.36,6/K,.07,(1,.42,.12))
for s in(-1,1):   # bookcases in the alcoves: closed below, lit shelves above
    with G(FX+s*1.44,8.13,SO):
        box(-.30,.30,0,.33,0,.80,PNTC); shk(-.30,0,.10,.80,.35,PNTC,pull='r'); shk(0,.30,.10,.80,.35,PNTC,pull='l'); box(-.30,.30,0,.335,0,.10,PNTC); box(-.30,.30,0,.365,.80,.835,WAL,.005); box(-.30,.30,0,.02,.835,DC,PNTD); [box(min(q*.27,q*.30),max(q*.27,q*.30),0,.33,.835,DC,PNTC) for q in(-1,1)]; box(-.30,.30,.30,.35,2.50,DC,PNTC)
        for j in range(4):
            y=1.22+j*.41
            if j<3 or 1: box(-.27,.27,.02,.31,y,y+.026,PNTC,.002) if y<2.45 else None; strip([(-.25,.05),(.25,.05)],min(y,2.50)-.005,.004,LEDS)
        t_=random.Random(5+s)
ysb=(.835,1.246,1.656,2.066)
def shb(x0,x1,z,y,seed):
    t=ph('decorative_book_set_01'); r=random.Random(seed); ks=sorted(k for k in t if 'book_' in k and 'cover' in k); x=x0
    while x<x1:
        o0=t[r.choice(ks)]; w=max(.02,min(.05,o0.bound_box[6][0]-o0.bound_box[0][0])); o=o0.copy(); link(o); s=.95+r.random()*.2
        for m in o.modifiers: m.show_viewport=m.show_render=m.type not in('SUBSURF','DISPLACE')
        o.location=V(x+w*s/2,z,y); o.rotation_euler=(0,0,0); o.scale=(s,s,s); x+=w*s+.003
with G(FX-1.44,8.13,SO): shb(-.25,.02,.17,ysb[0],71); vase('ceramic_vase_02',.15,.17,ysb[0],.9,CERD); stack(-.10,.17,ysb[1],3,.1,4); vase('ceramic_vase_01',.17,.17,ysb[1],.8,CER); shb(-.05,.22,.17,ysb[2],72); vase('ceramic_vase_04',-.16,.17,ysb[2],.7,CLAY); shb(-.25,.0,.17,ysb[3],73)
with G(FX+1.44,8.13,SO): vase('ceramic_vase_04',-.14,.17,ysb[0],.9,CLAY); shb(-.02,.22,.17,ysb[0],74); shb(-.25,.05,.17,ysb[1],75); stack(.10,.17,ysb[2],3,.2,8); vase('ceramic_vase_01',-.16,.17,ysb[2],.9,CERD); shb(-.02,.22,.17,ysb[3],76); vase('ceramic_vase_02',-.15,.17,ysb[3],.8,CER)
# ---------- the lounge: two sofas face each other across a marble table
RGB_=fabric('rugb','#5f7468'); slab(rr4(4.10,8.10,3.66,6.92,.02),[],0,.012,RGB_,.004,'rug'); slab(rr4(4.19,8.01,3.75,6.83,.02),[],0,.015,RUG,.003,'rug')
sofa2(4.76,5.10,2.34,math.pi/2,BOU,3); sofa2(7.70,5.02,2.30,-math.pi/2,BOU,3)
for i,(x,z,rot,s_,m_) in enumerate(((4.60,4.28,180,.48,VELB),(4.72,4.52,172,.42,VELC),(4.60,5.92,180,.48,VELG),(7.86,4.24,0,.48,VELG),(7.74,4.50,8,.42,VELC),(7.86,5.80,0,.48,VELB))): pillow(rot,0,s_,m_,seed=i+1,tw=(-1)**i*.10,y=.70,at=(x,z))
CTX,CTZ=6.22,5.05
slab(rr4(CTX-.36,CTX+.36,CTZ-.66,CTZ+.66,.03),[],.395,.425,CALA,.006,'ctop'); [box(CTX+a*.31-.014,CTX+a*.31+.014,CTZ+b*.60-.014,CTZ+b*.60+.014,.015,.395,BRASS,.002) for a in(-1,1) for b in(-1,1)]; box(CTX-.32,CTX+.32,CTZ-.61,CTZ+.61,.380,.396,BRASS,.002); slab(rr4(CTX-.31,CTX+.31,CTZ-.60,CTZ+.60,.01),[],.12,.135,WALT,.003,'cshelf')
stack(CTX-.05,CTZ+.36,.425,3,1.4,0); vase('ceramic_vase_01',CTX+.05,CTZ-.10,.425,.95,CERD); branch(CTX+.05,CTZ-.10,.57,.36,5,11,OLL,.24,.045); stack(CTX+.02,CTZ+.2,.135,2,1.5,6); inst('tea_set_01','tea_set_01_cup_small_01',CTX+.12,CTZ-.42,.425,.5,1); inst('tea_set_01','tea_set_01_saucer_circular_04',CTX+.12,CTZ-.42,.425)
drum(5.78,6.52,.25,.34,VELG); drum(6.68,6.52,.25,.34,VELG)
chand(6.24,5.40,2.18,.50,8,H-.02,1.25)
with G(8.20,5.02,WE): console(1.70,.30,.78,shelf=True); tlamp(-.62,.15,.78,.92,CERD); tlamp(.62,.15,.78,.92,CERD); stack(-.05,.15,.78,3,.1,5); vase('ceramic_vase_04',.25,.15,.78,.8,CER); [stack(q,.15,.165,2,.1,7+int(q*9)) for q in(-.35,.35)]
# ---------- by the glass: the piano and a pair of armchairs
piano(1.72,3.66,0)
slab(rr4(.45,3.45,4.72,7.10,.02),[],0,.012,fabric('rugp','#c6bba7'),.004,'rug')
club(1.25,5.22,math.pi/2-.32,VELG); club(1.25,6.62,math.pi/2+.32,VELG); cyl(1.02,5.92,.24,.50,.525,CALA,64,.006); lathe([(.17,0),(.17,.012),(.03,.03),(.018,.06),(.018,.44),(.05,.475),(.10,.48)],BRASS,(1.02,5.92,.02),48); stack(.98,5.96,.525,2,.3,2); vase('ceramic_vase_01',1.10,5.80,.525,.6,CER); flamp(.52,5.92,1.56)
club(2.95,5.95,-math.pi/2,VELC) if 0 else drum(2.35,5.92,.27,.36,VELC)
OX,OZ=.78,7.42
lathe([(.24,0),(.32,.03),(.40,.20),(.42,.36),(.40,.39),(.37,.39),(.36,.33),(0,.33)],TRAV,(OX,OZ,0),96,'planter'); lathe([(0,.045),(.2,.04),(.365,0)],SOIL,(OX,OZ,.335),48); inst('island_tree_01','island_tree_01_LOD1',OX,OZ,.355,1.9,.40,names=['island_tree_01_LOD1']); inst('fern_02','fern_02_c',OX+.2,OZ-.1,.355,.3,.36)
for dx,dz in((-.22,-.2),(.26,-.05)): spot(OX+dx,OZ+dz,.42,(OX,OZ,1.9),12,95)
# ---------- dining
DX,DZ=5.05,1.74
slab(rr4(DX-1.25,DX+1.25,DZ-.53,DZ+.53,.10,12),[],.722,.757,WALT,.010,'tabletop'); slab(rr4(DX-1.16,DX+1.16,DZ-.44,DZ+.44,.08,12),[],.66,.722,WALT,.004)
for s in(-.70,.70):
    lathe([(.050,0),(.060,.05),(.110,.16),(.120,.24),(.080,.34),(.055,.40),(.070,.44),(.060,.50),(.10,.58),(.14,.60)],WALT,(DX+s,DZ,.07),48); [box(DX+s-.045 if k else DX+s-.28,DX+s+.045 if k else DX+s+.28,DZ-.30 if k else DZ-.045,DZ+.30 if k else DZ+.045,.03,.085,WALT,.016,'foot',3) for k in(0,1)]; [cyl(DX+s+a,DZ+b,.03,0,.035,BRASS) for a,b in((-.25,0),(.25,0),(0,-.27),(0,.27))]
for i,x in enumerate((DX-.90,DX-.30,DX+.30,DX+.90)): lchair(x,DZ-.72,random.uniform(-.05,.05)); lchair(x,DZ+.72,math.pi+random.uniform(-.05,.05))
lchair(DX-1.45,DZ,math.pi/2,VELG); lchair(DX+1.47,DZ,-math.pi/2,VELG)
vase('ceramic_vase_02',DX,DZ,.757,1.0,CERD); branch(DX,DZ,.99,.50,8,5,OLL,.34,.05); [(cyl(DX+x,DZ,.036,.757,.768,BRASS),cyl(DX+x,DZ,.006,.768,.757+h,BRASS),cyl(DX+x,DZ,.011,.757+h,.757+h+.17,CER),lathe([(0,0),(.005,.008),(.0035,.02),(0,.034)],CAND,(DX+x,DZ,.757+h+.175),12)) for x,h in((-.42,.20),(-.54,.27),(.42,.20),(.54,.27))]
chand(DX-.55,DZ,2.02,.34,6,H-.02,.75,.95); chand(DX+.55,DZ,2.02,.34,6,H-.02,.75,.95,.3)
# ---------- kitchen: cream cabinets round a green island
KD=.63
box(8.32,9.52,0,.25,0,H,PNT)
with G(7.47,0,NO):   # under the long window: the sink
    box(-.85,.85,.05,.56,0,.10,DARKW); box(-.85,.85,0,.61,.10,.89,PNTC); shk(-.85,-.44,.10,.88,KD,PNTC,pull='r'); shk(-.44,0,.10,.63,KD,PNTC,pull='r'); shk(0,.44,.10,.63,KD,PNTC,pull='l'); shk(.44,.85,.10,.36,KD,PNTC,pull='h'); shk(.44,.85,.36,.62,KD,PNTC,pull='h'); shk(.44,.85,.62,.88,KD,PNTC,pull='h')
    [box(a,b,c,d,.89,.93,CALA,.005,'counter') for a,b,c,d in((-.87,-.42,0,.655),(.42,.85,0,.655),(-.42,.42,0,.13))]; box(-.87,.85,0,.02,.93,1.0,CALA,.002)
    [box(a,b,c,d,.66,.925,PORC,.010,'sink',3) for a,b,c,d in((-.42,.42,.605,.675),(-.42,-.385,.12,.64),(.385,.42,.12,.64),(-.42,.42,.12,.155))]; box(-.40,.40,.13,.63,.66,.69,PORC)
    for s in(-.10,.10): tube([(s,.075,.93),(s,.075,1.04)],.011,BRASS); tube([(s,.075,1.03),(s*1.75,.085,1.05)],.0055,BRASS)
    tube([(-.10,.075,1.02),(.10,.075,1.02)],.009,BRASS); spline([(0,.075,1.02),(0,.075,1.20),(0,.14,1.30),(0,.24,1.28),(0,.27,1.18)],.0115,BRASS)
    bottle_=lathe([(0,0),(.030,0),(.032,.10),(.014,.14),(.012,.17),(0,.17)],plain('amberk','#3a1c0c',.12,coat=.8),(.50,.10,.93),32); vase('ceramic_vase_04',-.68,.16,.93,.8,CER); inst('potted_plant_04','potted_plant_04',.70,.20,.93,0,1.) if 0 else None
with G(8.32+.0,.44,EA): box(-.19,.19,-.01,.0,0,.93,PNTC) if 0 else None
with G(9.45,.25,NO):   # the range wall
    a0,a1=-1.13,1.15
    box(a0,a1,.05,.56,0,.10,DARKW); [box(a,b,0,.61,.10,.89,PNTC) for a,b in((a0,-.56),(.56,a1))]
    for a,b in((a0,-.56),(.56,a1)): shk(a,b,.68,.88,KD,PNTC,pull='h'); m=(a+b)/2; shk(a,m,.10,.68,KD,PNTC,pull='r'); shk(m,b,.10,.68,KD,PNTC,pull='l'); box(a-(.02 if a<0 else 0),b+(.02 if b>0 and a>0 else 0),0,.655,.89,.93,CALA,.005,'counter')
    box(a0,a1,0,.018,.93,1.72,CALA,.001,'splash')
    box(-.55,.55,.02,.625,.10,.905,ENAM,.006); box(-.55,.55,.05,.57,0,.10,DARKW)
    for a,b in((-.535,-.005),(.005,.535)): box(a,b,.625,.648,.15,.69,ENAM,.008,'oven',3); box(a+.09,b-.09,.646,.650,.27,.55,DGL,.002); frm(a+.075,b-.075,.255,.565,BRASS,.648,.5); barp(a+.06,b-.06,.645,.648,.009)
    for i in range(7): x=-.45+i*.15; o=lathe([(.022,0),(.024,.01),(.019,.026),(.016,.030)],BRASS,(0,0,0),28); o.matrix_world=T(x,.625,.795)@Matrix.Rotation(math.pi/2,4,'X')
    box(-.55,.55,.02,.64,.905,.922,CHR,.003); tube([(-.55,.665,.895),(.55,.665,.895)],.009,BRASS); [tube([(s,.62,.895),(s,.665,.895)],.007,BRASS) for s in(-.52,0,.52)]
    for x in(-.38,0,.38):
        for z in(.20,.47): cyl(x,z,.045,.922,.938,BLK); cyl(x,z,.028,.938,.946,BRASS)
        for q in(-.15,-.05,.05,.15): box(x+q-.005,x+q+.005,.07,.60,.950,.962,BLK,.002)
        for z in(.08,.335,.59): box(x-.17,x+.17,z-.005,z+.005,.945,.962,BLK,.002)
    v=[];f=[]; n=14   # plaster hood, drawn in towards the ceiling
    for k in range(n+1): t=k/n; s_=math.sin(t*math.pi/2)**.8; w_=.66-.20*s_; d_=.52-.20*s_; y=1.86+(DC-1.86)*t; v+=[V(-w_,0,y),V(-w_,d_,y),V(w_,d_,y),V(w_,0,y)]
    for k in range(n): f+=[(k*4+j,k*4+j+1,k*4+j+5,k*4+j+4) for j in range(3)]
    o=mesh('hood',v,f,PNT,True); o.data.set_sharp_from_angle(angle=.6); box(-.72,.72,0,.57,1.72,1.79,PNT,.008); box(-.69,.69,0,.545,1.79,1.865,PNT,.018,'hood',4); box(-.60,.60,.06,.50,1.712,1.722,CHR); strip([(-.5,.30),(.5,.30)],1.708,.005,LEDS); crown([(-.46,.32),(.46,.32)],DC,False,.8,PNT) if 0 else None
    for a,b,pl in((a0,-.74,'r'),(.74,a1,'l')):
        box(a,b,0,.32,1.45,DC,PNTC); shk(a,b,1.45,DC-.15,.34,PNTC); knob(b-.03 if pl=='r' else a+.03,1.53,.34); crown([(a,.34),(b,.34)] if 1 else [],DC,False,.9,PNTC); strip([(a+.03,.20),(b-.03,.20)],1.444,.004,LEDS); box(a,b,.325,.345,DC-.15,DC,PNTC)
    vase('ceramic_vase_02',-.92,.22,.93,.9,CERD); inst('wooden_cutting_board','wooden_cutting_board',.90,.06,1.10,0,1.0,tilt=(1.45,0)) if 0 else None; stack(.86,.22,.93,3,.2,9); bw=inst('wooden_bowl_01','wooden_bowl_01',-.72,.40,.93,.4,.9)
with G(11.545,.25,NO):   # window seat under the low window
    box(-.945,.945,0,.53,0,.40,PNTC); [shk(-.945+i*.63,-.315+i*.63,.06,.395,.55,PNTC,pull='h') for i in range(3)]; box(-.945,.945,0,.57,.395,.42,WALT,.005); putm(soft(1.84,.53,.085,.035,VELG,(.010,.004),(34,10,3)),T(0,.285,.462)); wincase(-.645,.555,.452,2.60); box(-.95,.95,0,.012,2.66,DC,PNT); 
for i,(x,rot,s_,m_) in enumerate(((10.86,90,.44,BOU),(11.18,90,.38,VELB),(12.22,90,.44,BOU))): pillow(rot,0,s_,m_,seed=i+20,tw=(-1)**i*.12,y=.72,at=(x,.40))
with G(12.49,2.10,EA):   # tall cabinets: pantry, ovens, fridge
    a0,a1=-1.15,1.15; box(a0,a1,0,.60,.10,DC,PNTC); box(a0,a1,.0,.56,0,.10,DARKW)
    shk(a0,-.60,.10,2.50,.62,PNTC,pull='R'); shk(-.60,.0,.10,.58,.62,PNTC,pull='h'); shk(-.60,.0,1.76,2.50,.62,PNTC,pull='h'); box(-.585,-.015,.58,.622,.60,1.16,DGL,.004); box(-.585,-.015,.58,.622,1.18,1.74,DGL,.004); [barp(-.53,-.07,y,.622) for y in(1.09,1.67)]; shk(0,.575,.10,2.50,.62,PNTC,pull='R'); shk(.575,a1,.10,2.50,.62,PNTC,pull='L')
    box(a0,a1,.58,.615,2.50,DC,PNTC); crown([(a0,.615),(a1,.615)],DC,False,1.,PNTC)
with G(12.18,3.25,NO): box(-.31,.31,0,.012,0,DC,PNTC); [frm(-.25,.25,a,b,PNTC) for a,b in((.16,.88),(.98,2.50))]
with G(12.18,.95,SO): box(-.31,.31,0,.012,0,DC,PNTC); [frm(-.25,.25,a,b,PNTC) for a,b in((.56,2.50),)]
IX0,IX1,IZ0,IZ1=8.0,10.9,1.98,3.08; IC=(IX0+IX1)/2
box(IX0+.08,IX1-.08,IZ0+.06,IZ1-.36,.10,.90,PNTD); box(IX0+.10,IX1-.10,IZ0+.10,IZ1-.38,0,.10,DARKW); slab(rr4(IX0,IX1,IZ0,IZ1,.012,3),[],.90,.955,CALA,.010,'islandtop')
with G(IC,IZ0+.06,SO): [(shk(-1.37+i*.685,-1.37+(i+1)*.685,.66,.89,.02,PNTD,pull='h'),shk(-1.37+i*.685,-1.37+(i+.5)*.685,.10,.66,.02,PNTD,pull='r'),shk(-1.37+(i+.5)*.685,-1.37+(i+1)*.685,.10,.66,.02,PNTD,pull='l')) for i in range(4)]
with G(IC,IZ1-.36,NO): wain(-1.37,1.37,4,.90,False,PNTD,tiers=((.22,.80),))
for x,r_ in((IX0+.08,EA),(IX1-.08,WE)):
    with G(x,2.38,r_): wain(-.34,.34,1,.90,False,PNTD,tiers=((.22,.80),))
for x in(IX0+.10,IX1-.10): box(x-.045,x+.045,IZ1-.13,IZ1-.04,.70,.90,PNTD,.004); lathe([(.030,0),(.040,.03),(.030,.06),(.046,.20),(.050,.42),(.036,.58),(.030,.61),(.044,.64),(.044,.66)],PNTD,(x,IZ1-.085,.04),40); box(x-.042,x+.042,IZ1-.127,IZ1-.043,0,.05,PNTD,.004)
for i in range(4): stool(8.55+i*.60,3.20,random.uniform(-.10,.10))
inst('wooden_bowl_01','wooden_bowl_01',10.25,2.45,.955,.4,1.2); [inst('food_pomegranate_01','food_pomegranate_01',10.25+dx,2.45+dz,1.0+dy,r,.8) for dx,dz,dy,r in((-.05,.03,0,0),(.06,.02,.0,2),(.0,-.06,.004,4),(.01,.01,.075,1))]
vase('ceramic_vase_02',8.55,2.45,.955,1.05,CERD); branch(8.55,2.45,1.19,.48,8,17,OLL,.34,.05); inst('wooden_cutting_board','wooden_cutting_board',9.45,2.42,.955,.25,1.05); inst('lemon','lemon',9.38,2.38,.998,.8,.85,tilt=(1.5,0)); inst('lemon','lemon',9.50,2.44,.998,2.1,.85,tilt=(1.5,0)); stack(9.02,2.62,.955,1,.3,6)
for x in(8.60,9.45,10.30): school(x,2.45,1.96,H-.02,.135); spot(x,2.45,1.80,(x,2.45,0),12,110)
[spot(x,1.25,DC-.01,(x,.45,1.0),22,62) for x in(8.55,9.45,10.35)]; [spot(11.3,z,DC-.01,(11.9,z,1.4),12,62) for z in(1.5,2.6)]
# ---------- entrance hall
MFL=stone('mfl',('#e3dccf','#ece6db','#f3eee5'),('#a99f8d','#c8b08a'),rough=(.07,.15),scale=1.,vmix=(.5,.4)); MFD=stone('mfd',('#232a2a','#2c3434','#384140'),('#b9a684','#55605c'),rough=(.07,.15),scale=1.2,vmix=(.5,.4))
EX0,EX1,EZ0,EZ1=8.90,12.20,4.24,6.14
box(EX0,EX1,EZ0,EZ1,0,.004,MFD); box(EX0+.05,EX1-.05,EZ0+.05,EZ1-.05,0,.006,MFL); box(EX0+.17,EX1-.17,EZ0+.17,EZ1-.17,0,.0075,MFD); box(EX0+.19,EX1-.19,EZ0+.19,EZ1-.19,0,.009,MFL)
n_=6; m_=3; ax=EX0+.19; az=EZ0+.19; sx_=(EX1-EX0-.38)/n_; sz_=(EZ1-EZ0-.38)/m_
for i in range(n_+1): box(ax+i*sx_-.0010,ax+i*sx_+.0010,az,EZ1-.19,0,.0094,BLK) if 0<i<n_ else None
for j in range(1,m_): box(ax,EX1-.19,az+j*sz_-.0010,az+j*sz_+.0010,0,.0094,BLK)
for i in range(1,n_):
    for j in range(1,m_): x,z,r=ax+i*sx_,az+j*sz_,.085; mesh('cab',[V(x-r,z,.0104),V(x,z+r,.0104),V(x+r,z,.0104),V(x,z-r,.0104)],[(0,1,2,3)],MFD)
with G(8.66,6.26,SO): console(1.16,.34,.82); framed(-.36,.36,1.08,2.16,'mirror',arch_=True); tlamp(-.42,.17,.82,.86,CERD); vase('ceramic_vase_02',.40,.17,.82,.95,CER); branch(.40,.17,1.04,.40,6,23,OLL,.22,.045); stack(.02,.17,.82,2,.1,2); [bx_ for bx_ in(box(s-.16,s+.16,.06,.30,.166,.36,SNDB if 0 else LEA,.02) for s in(-.24,.24))]
with G(12.0,6.26,SO):   # the coat cupboard that used to be in the middle of the wing
    box(-.95,.95,0,.575,0,DC,PNT); [shk(-.95+i*.475,-.475+i*.475,.145,DC-.20,.60,PNT,.075,pull='R' if i%2==0 else 'L') for i in range(4)]; box(-.95,.95,.57,.60,DC-.20,DC,PNT); skirt(-.95,.95,PNT,.585)
with G(13.0,5.02,EA): framed(-.34,.34,1.22,2.14,'art',cols=['#6b6747','#2a221d','#c79a5b'],seed=8)
chand(10.5,4.85,2.14,.36,6,H-.02,1.1)
for x,z,to in((9.0,5.2,(9.0,6.2,1.6)),(12.2,4.95,(12.95,5.0,1.6)),(12.0,4.9,(12.0,5.7,1.4)),(10.05,4.9,(10.05,6.2,1.3))): spot(x,z,DC-.01,to,20,64)
# ---------- corridor
RNC=fabric('runnerc','#c9bda8'); box(13.3,18.4,3.53,4.14,0,.010,fabric('runner','#56685c'),.004); box(13.35,18.35,3.58,4.09,0,.012,RNC,.003)
with G(18.87,3.835,EA): console(.66,.26,.80,shelf=False); framed(-.24,.24,1.10,2.04,'mirror',arch_=True); vase('ceramic_vase_02',0,.13,.80,1.0,CERD); branch(0,.13,1.03,.34,6,29,OLL,.18,.045)
with G(13.60,3.37,NO): framed(-.50,.50,1.16,2.16,'art',cols=['#a5532f','#4a3a2e','#c79a5b'],seed=12)
with G(16.62,4.30,SO): framed(-.36,.36,1.16,2.10,'art',cols=['#6b6747','#c79a5b','#2a221d'],seed=31)
with G(16.21,3.37,NO): framed(-.24,.24,1.20,2.04,'art',cols=['#33383d','#c9b9a2'],seed=5)
for x,z,to in((13.6,3.9,(13.6,3.38,1.6)),(16.62,3.8,(16.62,4.3,1.6)),(18.2,3.84,(18.86,3.84,1.5)),(16.21,3.9,(16.21,3.38,1.6))): spot(x,z,DC-.01,to,20,60)
# ---------- curtains: lined drapes at the sides of every window, sheer behind
for x,z,L_,ax_,s in((.13,2.66,.80,'z',1),(.13,6.55,.62,'z',2),(2.52,1.77,.62,'x',3),(.06,8.0,.50,'x',4),(3.95,8.0,.50,'x',5),(.13,1.70,.30,'z',6),(3.33,.14,.34,'x',7)): curtain(x,z,L_,ax_,DRP,seed=s,amp=.05,p=.14)

# ---------- terrace
box(-5.46,5.99,8.38,14.9,-.3,-.02,DECK); box(-5.46,-.25,6.9,8.38,-.3,-.02,DECK); box(-.84,5.99,8.38,15,H-.05,H+.3,plain('soff','#9a7f66',.75)); box(-.84,5.99,14.9,15.0,0,H,DARKW); box(5.99,6.1,8.38,15,0,H,LIMEWZ)
for a,b,c,d in((-5.46,6.9,-5.46,14.9),(-5.46,6.9,-.25,6.9),(-5.46,14.9,-.84,14.9)): mesh('rail',[V(a,b,0),V(c,d,0),V(c,d,1.1),V(a,b,1.1)],[(0,1,2,3)],RGL); tube([(a,b,1.11),(c,d,1.11)],.018,BLK)
def osofa(x,z,L,rot):
    M=Matrix.Translation(V(x,z,0))@Matrix.Rotation(rot,4,'Z'); o=box(0,1,0,1,0,1,WALH,.01); o.matrix_world=M@Matrix.Translation((0,0,.2))@Matrix.Diagonal((L,.85,.08,1))
    n=round(L/.8)
    for i in range(n):
        q=soft(L/n-.01,.78,.17,.06,LIN,(.02,.0),(12,10,3)); q.matrix_world=M@Matrix.Translation(((i+.5)*L/n-L/2,-.02,.33)); q=soft(L/n-.02,.18,.42,.07,LIN,(0,.03),(12,3,8)); q.matrix_world=M@Matrix.Translation(((i+.5)*L/n-L/2,.30,.60))@Matrix.Rotation(-.2,4,'X')
osofa(2.3,13.9,3.2,math.pi); osofa(4.9,11.9,2.4,math.pi/2*3*-1+math.pi)
pebble(2.5,12.3,0,.34,.6,.6,0,CONC); pot(-.3,13.9,.3,.55,CERD); pach('d',-.3,13.9,.5,0,1.15); pot(-.72,7.35,.26,.5,CER); pach('c',-.72,7.35,.46,0,1.3); pot(5.4,8.9,.28,.55,CLAY); pach('d',5.4,8.9,.5,1,1.1); pot(-.45,8.95,.28,.55,CERD) if 0 else None
for x,z in((1,10.5),(3.5,10.5),(1,13),(3.5,13),(5.2,9.3)): down(x,z,60,95,H-.05)
for x,z in((-.5,8.75),(-5.1,8.9),(-5.1,14.5),(-2.4,14.6),(-1.2,13.9)): cyl(x,z,.07,-.02,.26,GLT,32); cyl(x,z,.034,-.02,.11,CER,24); setattr(lathe([(0,.115),(.011,.13),(.008,.155),(0,.18)],CAND,(x,z,0),12),'visible_glossy',False); point(x,z,.2,10,.05,(1,.62,.32))
strip([(5.95,8.5),(5.95,14.8)],H-.08,.008); strip([(-.8,14.86),(5.9,14.86)],H-.08,.008); wall_('S',-.8,5.95,14.9,n=6,top=H-.06,mat=PNTD); [spot(x,14.55,.05,(x,14.9,1.9),40,70) for x in(.2,1.8,3.4,5.0)]; point(2.6,11.4,1.35,60,.6)
# fire bowl with a curved outdoor sofa, open towards the skyline
FC=(-3.05,12.0); sofa(FC,1.30,math.radians(-78),math.radians(72),4,LIN)
lathe([(.34,0),(.40,.02),(.50,.30),(.50,.36),(.46,.36),(.42,.28),(0,.28)],CERD,(*FC,0),96,'bowl')
for i in range(70):
    a=random.random()*6.28; q=.38*math.sqrt(random.random()); r=.02+random.random()*.025; lathe([(0,-r*.6),(r*.8,-r*.4),(r,0),(r*.8,r*.4),(0,r*.6)],random.choice([CERD,CONC,DARKW]),(FC[0]+q*math.cos(a),FC[1]+q*math.sin(a),.30),10,'peb')
FB=FL.copy(); FB.name='flamebowl'; _N,_L=FB.node_tree.nodes,FB.node_tree.links   # same flames, narrowing towards the sides
_sp=next(n for n in _N if n.type=='SEPXYZ'); _mu=next(l.to_node for l in _L if l.from_node.type=='MATH' and l.from_node.operation=='MAXIMUM')
_mx=next(n for n in _N if n.type=='MATH' and n.operation=='MAXIMUM'); _src=_mx.inputs[0].links[0].from_socket
_ab=math_(_N,_L,'POWER',math_(_N,_L,'MULTIPLY',math_(_N,_L,'ABSOLUTE',_sp.outputs[0],0.),3.4),2.); _L.new(math_(_N,_L,'SUBTRACT',_src,math_(_N,_L,'MULTIPLY',_ab,3.2)),_mx.inputs[0])
for i in range(6):
    a=i*math.pi/6+.2; w=.30
    o=mesh('flame2',[Vector((-w,0,.49)),Vector((w,0,.49)),Vector((w,0,.90)),Vector((-w,0,.90))],[(0,1,2,3)],FB); o.location=V(FC[0]+.05*math.sin(a*5),FC[1]+.05*math.cos(a*7),-.20); o.rotation_euler=(0,0,a)
point(*FC,.55,26/K,.12,(1,.5,.2))
rg=lathe([(0,0),(1.0,.014),(1.96,.014),(2.0,.007),(2.0,0)],RUG,(FC[0]+.1,FC[1],-.018),96,'rug2'); rg.scale=(.95,.95,1)



if ROOM: exec(open(os.path.join(os.environ.get('SCR','scr'),'rooms_k.py')).read())
# ---------- world
sc=bpy.context.scene; w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; N,L=w.node_tree.nodes,w.node_tree.links; N.clear(); o=N.new('ShaderNodeOutputWorld'); bg=N.new('ShaderNodeBackground'); e=N.new('ShaderNodeTexEnvironment'); e.image=bpy.data.images.load(os.path.abspath(f'hdri/w_{MODE}.exr')); e.interpolation='Cubic'
lp=N.new('ShaderNodeLightPath'); mr=N.new('ShaderNodeMapRange'); L.new(lp.outputs['Is Camera Ray'],mr.inputs[0]); amb,cam=(1.5,1.0) if NIGHT else ((3.6,.78) if DAY else (2.0,.52)); amb*=float(os.environ.get('AMB',1)); mr.inputs['To Min'].default_value=amb; mr.inputs['To Max'].default_value=cam; L.new(mr.outputs[0],bg.inputs[1]); L.new(e.outputs[0],bg.inputs[0]); L.new(bg.outputs[0],o.inputs[0])
if not NIGHT:
    l=bpy.data.lights.new('sun','SUN'); l.energy=float(os.environ.get('SUN',8 if DAY else 7)); l.angle=math.radians(.6 if DAY else 1.2); l.color=(1,.90,.78) if DAY else (1,.52,.27); so=link(bpy.data.objects.new('sun',l)); a_=math.radians(232 if DAY else 262); d=V((math.cos(a_)+math.sin(a_))*.7071,(-math.cos(a_)+math.sin(a_))*.7071,math.tan(math.radians(33 if DAY else 9))); so.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler()
HALL=('hall',)
# ---------- render
sc.render.engine='CYCLES'; cy=sc.cycles; pf=bpy.context.preferences.addons['cycles'].preferences; pf.compute_device_type='METAL'; pf.get_devices()
for d in pf.devices: d.use=d.type=='METAL'
cy.device=os.environ.get('DEV','GPU'); cy.samples=int(os.environ.get('SPP',64)); cy.use_adaptive_sampling=True; cy.adaptive_threshold=float(os.environ.get('THR',.03)); cy.use_denoising=True; cy.denoiser='OPENIMAGEDENOISE'; cy.denoising_input_passes='RGB_ALBEDO_NORMAL'
cy.max_bounces=9; cy.diffuse_bounces=4; cy.glossy_bounces=5; cy.transmission_bounces=6; cy.transparent_max_bounces=24; cy.caustics_reflective=False; cy.caustics_refractive=False; cy.sample_clamp_indirect=6; cy.sample_clamp_direct=0; cy.use_light_tree=True; cy.blur_glossy=.5
sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'; sc.view_settings.exposure=float(os.environ.get('EXP',1.8 if NIGHT else (.75 if DAY else .7)))+(((-.55 if NIGHT else 0) if not os.environ.get("EXP") else 0)+(.35 if STYLE=='noir' and ROOM in('entry','hall') else 0)); sc.view_settings.use_white_balance=True; sc.view_settings.white_balance_temperature=float(os.environ.get('WB',4700 if NIGHT else ((5300 if ROOM in HALL else 5900) if DAY else (4900 if ROOM in HALL else 5350)))); sc.view_settings.white_balance_tint=float(os.environ.get('TINT',10 if NIGHT or ROOM in HALL else (5 if DAY else -6)))
cam=bpy.data.cameras.new('c'); co=link(bpy.data.objects.new('c',cam)); sc.camera=co; cam.clip_start=.02; cam.clip_end=500
CP=tuple(float(v) for v in os.environ.get('CAM','3.35,4.75,1.5').split(','))
co.location=V(*CP); out=os.environ.get('OUT','out'); os.makedirs(out,exist_ok=True); sc.render.image_settings.media_type='IMAGE' if hasattr(sc.render.image_settings,'media_type') else None
