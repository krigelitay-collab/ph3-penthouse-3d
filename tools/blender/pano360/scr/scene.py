import sys, os; sys.path.insert(0,os.path.join(os.getcwd(),os.environ.get('SCR','scr')))
from lib import *
MODE=os.environ.get('MODE','night'); NIGHT=MODE=='night'; DAY=MODE=='day'
bpy.ops.wm.read_factory_settings(use_empty=True); random.seed(4)
P=json.load(open('plan.json')); H=2.95; DC=2.80
ROOM=os.environ.get('ROOM','')   # a room of the private wing, or '' for the public space
K=1.0 if NIGHT else (((.8 if DAY else .95)*{'bed3':2.1,'mamad':1.9}.get(ROOM,1)) if ROOM not in('','entry','hall') else ((1.15 if DAY else 1.2) if ROOM=='hall' else (.5 if DAY else .55)))       # lamps are on in the evening too, a little lower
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
for i,w in enumerate(P['walls']):
    if w[5]=='low': continue
    x1,z1,x2,z2,t=w[:5]; hor=abs(x2-x1)>abs(z2-z1); a,b=(x1,x2) if hor else (z1,z2); mat=LIMEWALLS.get(i,PLAS)
    ops=sorted([o for o in P['openings'] if o[0]==i],key=lambda o:o[1]); cur=a
    for _,u0,u1,ty,s,h in ops:
        if u0>cur: wallbox(w,cur,u0,0,H,mat)
        if s>0.03: wallbox(w,u0,u1,0,s,mat)
        else: wallbox(w,u0,u1,-.05,.012,BLK)
        wallbox(w,u0,u1,h,H,mat); cur=u1
        if ty in('win','slide'): frame(w,u0,u1,max(s,.012),h,ty)
        elif ty in('door','entry','steel'):
            c=z1 if hor else x1
            if hor: box(u0,u1,c-.022,c+.022,.006,h,WAL,.002,'door'); [box(u,v,c-t/2-.006,c+t/2+.006,0,h+.05,WAL,.002) for u,v in((u0-.05,u0),(u1,u1+.05))]; box(u0-.05,u1+.05,c-t/2-.006,c+t/2+.006,h,h+.05,WAL,.002); [tube([(u1-.10,c+s*.035,.85),(u1-.10,c+s*.035,1.25 if ty!='entry' else 1.9)],.008,BRASS) for s in(-1,1)]
            else: box(c-.022,c+.022,u0,u1,.006,h,WAL,.002,'door'); [box(c-t/2-.006,c+t/2+.006,u,v,0,h+.05,WAL,.002) for u,v in((u0-.05,u0),(u1,u1+.05))]; box(c-t/2-.006,c+t/2+.006,u0-.05,u1+.05,h,h+.05,WAL,.002); tube([(c-.035,u1-.10,.85),(c-.035,u1-.10,1.25)],.008,BRASS)
    if b>cur: wallbox(w,cur,b,0,H,mat)
[box(*r,-.3,0,LIME,name='floor') for r in((-.25,2.95,1.39,8.38),(2.95,9.57,-.25,8.38),(9.57,22.34,-.75,8.38))]; box(14.6,22.3,8.38,11.5,-.3,-.01,CONC)
[box(*r,H,H+.3,CEIL,name='roof') for r in((-.25,3.2,1.39,8.38),(2.95,9.57,-.25,8.38),(9.45,22.34,-.75,8.38))]
SHELL={o.name for o in bpy.data.objects}
# lowered ceiling: perimeter slot by the glass, oval over the lounge
OC=(5.55,6.15,1.95,1.38)
outer=[(.24,1.88),(3.44,1.88),(3.44,.24),(9.505,.24),(9.505,3.375),(18.8,3.375),(18.8,4.355),(12.99,4.355),(12.99,6.255),(7.975,6.255),(7.975,7.89),(.24,7.89)]
OVAL=STYLE in('','noir'); HR=(3.65,7.45,4.85,7.35); slab(outer,[list(reversed(ell(*OC,128,2.5)))] if OVAL else ([[(HR[0],HR[2]),(HR[0],HR[3]),(HR[1],HR[3]),(HR[1],HR[2])]] if STYLE=='jap' else []),DC,DC+.03,CEIL,0,'dropceil')
def strip(pts,y,r=.007,m=None,cyc=False): return tube([(x,z,y) for x,z in pts],r,m or LED,'ledstrip',cyc,2)
if OVAL: strip(ell(OC[0],OC[1],OC[2]+.05,OC[3]+.05,128,2.5),DC+.045,cyc=True); slab(ell(OC[0],OC[1],OC[2]+.2,OC[3]+.2,128,2.5),[],H-.02,H-.008,BRZ,0,'oval')
if STYLE=='jap':
    strip([(HR[0]-.04,HR[2]-.04),(HR[1]+.04,HR[2]-.04),(HR[1]+.04,HR[3]+.04),(HR[0]-.04,HR[3]+.04)],DC+.05,cyc=True); box(HR[0]-.1,HR[1]+.1,HR[2]-.1,HR[3]+.1,H-.02,H-.008,BRZ); _n=25
    for i in range(_n): z=HR[2]+(HR[3]-HR[2])*(i+.5)/_n; box(HR[0]-.02,HR[1]+.02,z-.021,z+.021,DC+.045,DC+.095,WAL,.002,'slat')
strip([(.27,7.86),(.27,1.91),(3.47,1.91),(3.47,.27),(8.9,.27)],DC+.045); strip([(.3,7.86),(4.3,7.86)],DC+.045)
# round trim on the oval edge
if OVAL: tube([(x,z,DC+.004) for x,z in ell(OC[0],OC[1],OC[2]+.004,OC[3]+.004,128,2.5)],.011,CEIL,'trim',True,4)
# downlights
def down(x,z,e=22,ang=62,y=DC):
    x=snap(x)
    o=lathe([(.036,0),(.036,-.002),(.026,-.002),(.022,.018)],BLK,(x,z,y),24); d=mesh('dot',[V(x+.021*math.cos(t),z+.021*math.sin(t),y-.0032) for t in [i/16*2*math.pi for i in range(16)]],[tuple(range(16))],DOT)
    d.visible_diffuse=False; d.visible_glossy=True; spot(x,z,y-.01,(x,z,0),e,ang)
def spot(x,z,y,to,e,ang=60,col=(1,.80,.58),r=.03,blend=.6):
    x=snap(x) if y>2.68 else x
    l=bpy.data.lights.new('s','SPOT'); l.energy=e*K; l.spot_size=math.radians(ang); l.spot_blend=blend; l.shadow_soft_size=r; l.color=col; o=link(bpy.data.objects.new('s',l)); o.location=V(x,z,y); o.rotation_euler=(V(*to)-V(x,z,y)).to_track_quat('-Z','Y').to_euler(); return o
def point(x,z,y,e,r=.06,col=(1,.79,.56)):
    l=bpy.data.lights.new('p','POINT'); l.energy=e*K; l.shadow_soft_size=r; l.color=col; o=link(bpy.data.objects.new('p',l)); o.location=V(x,z,y); o.visible_glossy=False; o.visible_camera=False; return o
CORD=cord('cordseat','#c9ad7c',120) if STYLE else None
if STYLE: exec(open(os.path.join(os.environ.get('SCR','scr'),'forms.py')).read())
else: snap=lambda x:x
if STYLE=='med': beams(.24,3.44,1.88,7.89,DC); beams(3.44,4.45,.24,7.89,DC); beams(4.45,7.975,.24,7.72,DC); beams(7.975,8.85,.24,6.255,DC); beams(8.85,9.505,3.30,6.255,DC); beams(9.505,12.99,3.375,6.255,DC); beams(12.99,18.8,3.375,4.355,DC); beams(-.84,5.99,8.38,14.9,H-.05,.16,.12)
for x,z in((1.0,2.35),(3.6,2.6),(4.9,2.9),(6.2,3.45),(7.6,3.45),(9.0,3.9),(1.5,4.6),(3.0,4.5),(.9,7.3),(2.6,7.4),(5.0,1.0),(6.4,1.0),(7.8,1.0),(9.1,4.9),(10.6,4.9),(12.0,4.9),(14.0,3.86),(16,3.86)): down(x,z,40 if x>13 else 22)
# ---------- fire wall (south), 4.45..7.98
fx0,fx1,fz=4.5,7.98,7.72
box(fx0,fx1,fz,8.13,0,.50,EMPE,.004); box(fx0,fx1,fz,8.13,.86,DC+.1,EMPE,.004); (battens(fx0,fx1,fz,.93,DC,WAL,s=-1) if STYLE=='jap' else None); (box(fx0+.30,fx1-.30,fz-.20,fz,1.14,1.27,WALH,.016,'mantel',3) if STYLE=='med' else None); box(fx0,5.1,fz,8.13,.50,.86,EMPE,.0); box(7.4,fx1,fz,8.13,.50,.86,EMPE,.0)
box(5.1,7.4,8.05,8.13,.5,.86,DGL); box(5.1,7.4,fz+.03,8.05,.50,.505,BLK)
box(fx0-.25,fx1,fz-.36,fz,.22,.34,TRAV,.012,'hearth'); strip([(fx0-.2,fz-.06),(fx1-.05,fz-.06)],.20,.006)
for s in(5.1,7.4): box(s-.012,s+.012,fz-.004,fz+.05,.49,.87,BRASS)
for s in(.495,.865): box(5.09,7.41,fz-.004,fz+.05,s-.008,s+.008,BRASS)
for i in range(46):  # pebbles
    x=5.2+random.random()*2.1; z=7.80+random.random()*.16; r=.018+random.random()*.022; lathe([(0,-r*.6),(r*.8,-r*.4),(r,0),(r*.8,r*.4),(0,r*.6)],random.choice([CERD,CONC,DARKW]),(x,z,.515),12,'peb')
def flame():
    m=bpy.data.materials.new('flame'); m.use_nodes=True; N,L=m.node_tree.nodes,m.node_tree.links; N.clear(); uv=N.new('ShaderNodeTexCoord'); sp=N.new('ShaderNodeSeparateXYZ'); L.new(uv.outputs['Object'],sp.inputs[0])
    y=math_(N,L,'DIVIDE',math_(N,L,'SUBTRACT',sp.outputs[2],.51),.30); mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(9,1,3.2); L.new(uv.outputs['Object'],mp.inputs[0]); n=noise(N,L,mp.outputs[0],1.0,4,1.6)
    f=math_(N,L,'SUBTRACT',math_(N,L,'MULTIPLY',n,1.75),math_(N,L,'ADD',math_(N,L,'MULTIPLY',y,.95),.42)); a=math_(N,L,'MINIMUM',math_(N,L,'MAXIMUM',math_(N,L,'MULTIPLY',f,3.2),0.),1.)
    r=ramp(N,[(0,'#c92a00'),(.45,'#ff7a14'),(1,'#ffd27a')]); L.new(a,r.inputs[0]); e=N.new('ShaderNodeEmission'); L.new(r.outputs[0],e.inputs[0]); e.inputs[1].default_value=(1.5 if NIGHT else 2.6); t=N.new('ShaderNodeBsdfTransparent'); mx=N.new('ShaderNodeMixShader'); o=N.new('ShaderNodeOutputMaterial'); L.new(a,mx.inputs[0]); L.new(t.outputs[0],mx.inputs[1]); L.new(e.outputs[0],mx.inputs[2]); L.new(mx.outputs[0],o.inputs[0]); return m
FL=flame()
for k,z in enumerate((7.84,7.88,7.92)): mesh('flame',[V(5.22,z,.51),V(7.28,z,.51),V(7.28,z,.82),V(5.22,z,.82)],[(0,1,2,3)],FL).location.y-=k*.0
for x in(5.6,6.25,6.9): l=point(x,7.80,.64,7/K,.08,(1,.42,.12))
for x in(5.0,6.24,7.5): spot(x,7.35,DC+.0,(x,7.75,1.2),26,48)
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
ys=shelf(7.978,6.40,7.70,.0,DC,.30,6)
books(7.82,6.46,6.95,ys[1],seed=1); vase('ceramic_vase_02',7.80,7.35,ys[1],.95,CERD); vase('ceramic_vase_01',7.80,6.72,ys[2],.9,CER); books(7.82,7.1,7.6,ys[2],seed=2); books(7.82,6.46,7.15,ys[3],seed=3); vase('ceramic_vase_04',7.8,7.42,ys[3],.95,CLAY); vase('ceramic_vase_02',7.8,6.75,ys[4],.9,CLAY); stack(7.8,7.3,ys[4],3,1.5,2); inst('marble_bust_01','marble_bust_01',7.82,7.05,ys[0],-math.pi/2,.72)
# ---------- kitchen
KX0,KX1=3.38,8.86; KIT=plain('kit','#7d8766',.5,bump=(30,.08,.002)) if STYLE=='med' else WAL
box(KX0,KX1,.05,.60,.0,.10,BLK); n=9
for i in range(n): a=KX0+(KX1-KX0)*i/n; b=KX0+(KX1-KX0)*(i+1)/n; box(a+.0015,b-.0015,.56,.605,.10,.87,KIT,.002); 
box(KX0,KX1,.02,.56,.1,.87,DARKW); box(KX0,KX1,.57,.60,.872,.89,BLK); box(KX0,KX1,.0,.63,.89,.93,CALA,.004,'counter'); box(KX0,KX1,.0,.02,.93,1.0,CALA,.001)
strip([(KX0+.05,.565),(KX1-.05,.565)],.882,.004,LEDS)
box(4.9,5.6,.14,.50,.9315,.932,DGL); spline([(5.25,.09,.93),(5.25,.09,1.22),(5.25,.17,1.30),(5.25,.28,1.26),(5.25,.29,1.20)],.012,BRASS)
# tall walnut wall, x 9.51
TX=8.88
for i in range(5):
    z0=.02+(3.25-.02)*i/5; z1=.02+(3.25-.02)*(i+1)/5
    if i in(2,): 
        box(TX,9.5,z0,z1,.10,.88,WAL,.002); box(TX,9.5,z0,z1,2.1,DC,WAL,.002); box(9.3,9.5,z0,z1,.88,2.1,CALA); box(TX,9.5,z0,z1,.88,.92,CALA,.003); strip([(9.0,z0+.03),(9.0,z1-.03)],2.085,.005,LEDS)
        vase('ceramic_vase_04',9.12,z0+.2,.92,.9,CER); inst('tea_set_01','tea_set_01_teapot_01',9.1,z0+.43,.92,1.9,1)
    elif i==3: box(TX,9.5,z0+.0015,z1-.0015,.10,.60,WAL,.002); box(TX,9.5,z0+.0015,z1-.0015,1.86,DC,WAL,.002); box(TX-.004,9.5,z0+.01,z1-.01,.605,1.21,DGL,.004); box(TX-.004,9.5,z0+.01,z1-.01,1.225,1.85,DGL,.004); [tube([(TX-.03,z0+.08,y),(TX-.03,z1-.08,y)],.007,BRASS) for y in(1.14,1.78)]
    else:
        m=(z0+z1)/2; box(TX,9.5,z0+.0015,m-.0015,.10,DC,WAL,.002); box(TX,9.5,m+.0015,z1-.0015,.10,DC,WAL,.002); [tube([(TX-.028,z,.95),(TX-.028,z,1.55)],.007,BRASS) for z in(m-.04,m+.04)]
box(TX+.03,9.5,.02,3.25,0,.10,BLK); box(TX,9.5,3.25,3.252,0,DC,WAL)
# island
IX0,IX1,IZ0,IZ1=5.15,7.75,1.98,2.98
box(IX0,IX1,IZ0,IZ1,.90,.955,CALA,.005,'islandtop',3); box(IX0,IX0+.055,IZ0,IZ1,0,.90,CALA,.004); box(IX1-.055,IX1,IZ0,IZ1,0,.90,CALA,.004); box(IX0+.055,IX1-.055,IZ0+.02,IZ1-.32,.02,.90,DARKW)
def flutes(x0,x1,z,y0,y1,mat,p=.032,s=1):
    v=[];f=[];n=int((x1-x0)/p); k=6
    for i in range(n):
        for j in range(k+1):
            t=j/k*math.pi; x=x0+(i+.5)*p-math.cos(t)*p*.47; zz=z+s*math.sin(t)*p*.42; v+= [V(x,zz,y0),V(x,zz,y1)]
            if i or j: q=len(v); f.append((q-4,q-2,q-1,q-3) if s>0 else (q-4,q-3,q-1,q-2))
    return mesh('flutes',v,f,mat,True)
if STYLE in('jap','med'): flutes=battens
if STYLE=='med': ZEL=tiles('zel',['#1f4f66','#2b6480','#3c7892','#23586f'],.10,.10,'xz',grout='#9db0b6',vary=.16,wob=.9,coat=.5); box(IX0+.055,IX1-.055,IZ1-.33,IZ1-.315,.02,.90,ZEL); box(IX0+.055,IX1-.055,IZ0+.008,IZ0+.02,.02,.90,KIT)
else: flutes(IX0+.06,IX1-.06,IZ1-.32,.02,.90,EMPE if STYLE=='noir' else WAL,**({'p':.055} if STYLE=='noir' else {})); flutes(IX0+.06,IX1-.06,IZ0+.02,.02,.90,WAL,s=-1)
strip([(IX0+.08,IZ1-.27),(IX1-.08,IZ1-.27)],.893,.004,LEDS)
box(5.45,6.2,2.2,2.72,.9555,.9575,DGL,.001)
inst('wooden_cutting_board','wooden_cutting_board',6.75,2.62,.955,.25,1.05); inst('lemon','lemon',6.68,2.58,.998,.8,.85,tilt=(1.5,0)); inst('lemon','lemon',6.80,2.64,.998,2.1,.85,tilt=(1.5,0))
inst('wooden_bowl_01','wooden_bowl_01',7.25,2.35,.955,.4,1.15); [inst('food_pomegranate_01','food_pomegranate_01',7.25+dx,2.35+dz,1.0+dy,r,.8) for dx,dz,dy,r in((-.05,.03,0,0),(.06,.02,.0,2),(.0,-.06,.004,4),(.01,.01,.075,1))]
inst('wine_bottles_01','wine_bottles_01_bordeaux',7.5,2.72,.955); inst('wine_bottles_01','wine_bottles_01_burgundy',7.6,2.80,.955)
def stool(x,z,rot):
    M=Matrix.Translation(V(x,z,0))@Matrix.Rotation(rot,4,'Z')
    o=soft(.44,.42,.10,.045,LEA,(.015,0),(10,10,3)); o.matrix_world=M@Matrix.Translation((0,0,.67))
    b=soft(.62,.055,.20,.026,LEA,(0,.006),(18,2,6),warp=lambda p:(math.sin(p[0]/.235)*(.235-p[1]),-math.cos(p[0]/.235)*(.235-p[1])*-1*-1,p[2])); b.matrix_world=M@Matrix.Translation((0,0,.85))
    for sx in(-1,1):
        for sy in(-1,1): t=tube([(0,0,0),(0,0,1)],.011,BRASS); t.data.splines[0].points[0].co=(sx*.20,sy*.19,0,1); t.data.splines[0].points[1].co=(sx*.15,sy*.15,.64,1); t.matrix_world=M
    t=tube([(0,0,0)]*4,.008,BRASS,cyclic=True); 
    for p,c in zip(t.data.splines[0].points,((-.187,-.18),(.187,-.18),(.187,.18),(-.187,.18))): p.co=(*c,.22,1)
    t.matrix_world=M
for x in(5.65,6.45,7.25): stool(x,3.12,0+random.uniform(-.12,.12))
# pendants over the island: slim brass cones with an opal lens
if STYLE=='jap':
    box(5.30,7.60,2.455,2.505,1.785,1.835,WAL,.004,'bar'); box(5.33,7.57,2.463,2.497,1.776,1.786,OPAL); [tube([(x,2.48,1.835),(x,2.48,DC)],.0022,BLK) for x in(5.6,7.3)]; [spot(x,2.48,1.77,(x,2.48,0),16,110) for x in(5.7,6.45,7.2)]
if STYLE=='med':
    for x in(5.7,6.45,7.2): lathe([(.02,.21),(.05,.20),(.11,.14),(.145,.05),(.15,0),(.143,.002),(.137,.05),(.10,.13),(.02,.18)],CLAY,(x,2.48,1.74),64,'bell'); lathe([(0,-.045)]+[(.045*math.sin(t),-.045*math.cos(t)) for t in [i/14*math.pi for i in range(1,14)]]+[(0,.045)],OPAL,(x,2.48,1.79),32); tube([(x,2.48,1.94),(x,2.48,DC)],.003,BLK); cyl(x,2.48,.04,DC-.02,DC,CLAY); spot(x,2.48,1.735,(x,2.48,0),16,120)
for x in(5.7,6.45,7.2) if OVAL else ():
    lathe([(.018,.30),(.022,.29),(.075,.02),(.078,0),(.070,.004),(.018,.27)],BRASS,(x,2.48,1.72),48,'cone'); lathe([(0,-.004),(.066,-.002),(.066,.006),(0,.006)],OPAL,(x,2.48,1.73),32); tube([(x,2.48,2.0),(x,2.48,DC)],.0025,BLK); cyl(x,2.48,.04,DC-.02,DC,BRASS); spot(x,2.48,1.70,(x,2.48,0),16,100)
# ---------- dining, corner wing
TX0,TZ0=1.78,3.12
def stad(cx,cz,L,D,n=24): r=D/2; c=L/2-r; return [(cx+c+r*math.sin(t),cz-r*math.cos(t)) for t in [i/n*math.pi for i in range(n+1)]]+[(cx-c-r*math.sin(t),cz+r*math.cos(t)) for t in [i/n*math.pi for i in range(n+1)]]
def rr4(x0,x1,z0,z1,r,n=8): return [(cx+r*math.cos(math.radians(a+90*i/n)),cz+r*math.sin(math.radians(a+90*i/n))) for cx,cz,a in((x1-r,z0+r,-90),(x1-r,z1-r,0),(x0+r,z1-r,90),(x0+r,z0+r,180)) for i in range(n+1)]
if OVAL: slab(stad(TX0,TZ0,2.7,1.12),[],.715,.755,CALA if STYLE=='noir' else WALT,.012,'tabletop')
else:
    _t=.038 if STYLE=='jap' else .062; slab(rr4(TX0-1.35,TX0+1.35,TZ0-.52,TZ0+.52,.06 if STYLE=='jap' else .03),[],.755-_t,.755,WALT,.008,'tabletop'); box(TX0-1.15,TX0+1.15,TZ0-.40,TZ0+.40,.755-_t-.055,.755-_t,WALT,.004)
    for sx in(-1,1):
        for sz in(-1,1):
            if STYLE=='jap': lathe([(.017,0),(.030,.70)],WAL,(TX0+sx*1.16,TZ0+sz*.38,0),32)
            else: lathe([(.030,0),(.040,.03),(.030,.09),(.045,.20),(.056,.36),(.042,.48),(.034,.52),(.050,.55),(.052,.70)],WAL,(TX0+sx*1.14,TZ0+sz*.37,0),40)
for s in(-.72,.72) if OVAL else ():
    c=(TX0+s,TZ0); n=44; prof=[]
    v=[];f=[]
    for i in range(n*6): t=i/(n*6)*2*math.pi; r=.235+.012*abs(math.sin(t*n/2)); v+=[V(c[0]+r*math.cos(t),c[1]+r*math.sin(t),.0),V(c[0]+r*math.cos(t),c[1]+r*math.sin(t),.716)]
    m=len(v); f=[(i,i+1,(i+3)%m,(i+2)%m) for i in range(0,m,2)]; mesh('ped',v,f,WAL,True); cyl(c[0],c[1],.25,0,.012,BRASS)
def chair(x,z,rot,mat=BOU,leg=WAL,s=1.):
    """barrel dining chair, back towards local +y"""
    M=Matrix.Translation(V(x,z,0))@Matrix.Rotation(rot,4,'Z')@Matrix.Scale(s,4)
    o=soft(.50,.50,.13,.055,mat,(.02,.01),(10,10,3),warp=lambda p:(p[0]*(1-.10*max(0,p[1]/.25)),p[1],p[2]),wr=.0015); o.matrix_world=M@Matrix.Translation((0,-.01,.415))
    R=.275; b=soft(R*3.5,.075,.40,.036,mat,(.0,.012),(40,3,10),warp=lambda p:(math.sin(p[0]/R)*(R+p[1]),math.cos(p[0]/R)*(R+p[1]),p[2]*(1-.33*min(1,abs(p[0]/R)/1.75)**2)-.07*min(1,abs(p[0]/R)/1.75)**2),wr=.001,seed=3); b.matrix_world=M@Matrix.Translation((0,-.02,.60))
    for sx in(-1,1):
        for sy in(-1,1):
            l=lathe([(.011,0),(.019,.36)],leg,(0,0,0),16); l.matrix_world=M@Matrix.Translation((sx*.19,sy*.17,0))@Matrix.Rotation(sx*.06,4,'Y')@Matrix.Rotation(-sy*.06,4,'X')
if not OVAL: chair=wchair
for i,x in enumerate((.98,1.52,2.06,2.60)):
    chair(x,2.36,0+random.uniform(-.06,.06)); chair(x,3.88,math.pi+random.uniform(-.06,.06))
chair(3.42,3.12,-math.pi/2+.05); 
chair(.30+.1,3.12,math.pi/2) if False else None
# table setting
vase('ceramic_vase_02',1.95,3.1,.755,.95,CERD)
def branch(x,z,y,h,n,seed,mat,sp=.5,leaf=.035):
    r=random.Random(seed)
    for k in range(n):
        a=r.uniform(0,6.28); t=r.uniform(.25,1)*sp; pts=[(x,z,y),(x+math.cos(a)*t*.3,z+math.sin(a)*t*.3,y+h*.5),(x+math.cos(a)*t,z+math.sin(a)*t,y+h*r.uniform(.8,1.05))]; spline(pts,.0022,DKW)
        v=[];f=[]
        for i in range(34):
            u=.35+.65*i/34; q=[(1-u)**2*a_+2*u*(1-u)*b_+u*u*c_ for a_,b_,c_ in zip(*pts)]; b=r.uniform(0,6.28); e=r.uniform(-.3,.9); d=Vector((math.cos(b)*math.cos(e),math.sin(b)*math.cos(e),math.sin(e))); sd=d.cross(Vector((0,0,1))).normalized()*leaf*.19; l=leaf*r.uniform(.7,1.2); o=V(*q); j=len(v); v+=[o,o+d*l*.5+sd,o+d*l,o+d*l*.5-sd]; f.append((j,j+1,j+2,j+3))
        mesh('leaf',v,f,mat)
DKW=plain('twig','#4a3b2c',.8); OLL=plain('oliveleaf','#6d7350',.55,Subsurface_Weight=.0)
branch(1.95,3.1,.98,.62,7,5,OLL,.42,.05)
inst('wooden_bowl_02','wooden_bowl_02',1.35,3.16,.755,0,1.5); [inst('food_pears_asian_01',f'food_pears_asian_01_{k}',1.35+dx,3.16+dz,.80,r,1.5) for k,dx,dz,r in(('a',-.02,0,0),('b',.05,.03,1),('c',.01,-.05,2))]
for x,h in((2.5,.16),(2.6,.24)): cyl(x,3.12,.035,.755,.765,BRASS); cyl(x,3.12,.006,.765,.755+h,BRASS); cyl(x,3.12,.011,.755+h,.755+h+.16,CER); lathe([(0,0),(.005,.008),(.0035,.02),(0,.034)],CAND,(x,3.12,.755+h+.165),12)
# dining lights: cluster of small opal globes on brass stems
def globe(x,z,y,r):
    lathe([(0,-r)]+[(r*math.sin(t),-r*math.cos(t)) for t in [i/24*math.pi for i in range(1,23)]]+[(r*.2,r*.97)],OPAL,(x,z,y),48,'globe'); lathe([(r*.34,-.012),(r*.34,.01),(.008,.03),(.008,.05)],BRASS,(x,z,y+r*.95),32); tube([(x,z,y+r+.03),(x,z,DC)],.0025,BLK); p=point(x,z,y,9*(r/.1)**2*.6,r*1.02); return p
if STYLE=='jap': lantern(TX0,TZ0,1.92,.36,.56,DC,1.1,2.0,.95); point(TX0-.35,TZ0,1.9,7,.25); point(TX0+.35,TZ0,1.9,7,.25)
elif STYLE=='med': dome(TX0-.58,TZ0,1.66,.29,.30,DC,1.0); dome(TX0+.58,TZ0,1.66,.29,.30,DC,1.0)
else:
    slab(stad(TX0,TZ0,1.5,.10),[],DC-.02,DC,BRASS,.002)
    for x,y,r in((1.18,1.86,.085),(1.58,1.68,.12),(2.0,1.92,.085),(2.4,1.74,.105)): globe(x,TZ0,y,r)
# ---------- lounge
SC=(5.55,6.55); 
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
if OVAL: sofa(SC,1.42,math.radians(-14),math.radians(128),5,BOU)
else: sofa2(5.85,5.05,3.0,0,BOU,3,(1,0)); sofa2(6.86,6.28,1.48,-math.pi/2,BOU,2,(0,1)); putm_=soft(.84,.24,.44,.095,BOU,(0,.03),(18,5,10),seed=8); putm_.matrix_world=Matrix.Translation(V(7.19,5.16,.62))@Matrix.Rotation(-math.pi/2,4,'Z')@Matrix.Rotation(-.13,4,'X')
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
if not OVAL: [pillow(a,0,s_,m_,seed=i+1,tw=t_,y=.70,at=q) for i,(a,s_,m_,t_,q) in enumerate(((90,.50,TERR,.12,(4.84,4.98)),(90,.42,LIN,-.15,(5.10,5.08)),(90,.50,LIN,.1,(6.18,4.98)),(0,.50,OLV,-.12,(6.94,5.75)),(0,.44,TERR,.18,(6.90,6.58))))]
if OVAL: pillow(-3,1.50,.50,TERR,seed=1,tw=.2); pillow(14,1.47,.44,LIN,seed=2,tw=-.1); pillow(66,1.5,.50,LIN,seed=3); pillow(80,1.46,.42,OLV,seed=4,tw=.15); pillow(118,1.5,.50,TERR,seed=5,tw=-.25); pillow(104,1.46,.44,LIN,seed=6)
# rug
RUG=fabric('rug','#d9ccb8'); rg=lathe([(0,0),(1.0,.016),(1.96,.016),(2.0,.008),(2.0,0)],RUG,(5.35,6.15,0),128,'rug') if OVAL else slab(rr4(3.72,6.95,4.92,7.28,.02),[],.0,.016,RUG,.006,'rug'); rg.scale=(1.12,.80,1) if OVAL else (1,1,1)
# coffee tables: two pebbles
def pebble(x,z,y0,y1,a,b,rot,mat,n=72,w=.08):
    v=[];f=[]; prof=[(.80,0),(.86,.03),(.93,.35),(1,.80),(1,.93),(.97,.985),(.90,1)]
    for r,h in prof:
        for i in range(n): t=i/n*2*math.pi; q=r*(1+w*math.cos(2*t+.6)+w*.5*math.cos(3*t)); v.append(V(x,z,0)+Matrix.Rotation(rot,3,'Z')@Vector((a*q*math.cos(t),b*q*math.sin(t),y0+(y1-y0)*h)))
    for j in range(len(prof)-1):
        for i in range(n): f.append((j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i))
    f.append(tuple((len(prof)-1)*n+i for i in range(n))); o=mesh('pebble',v,f,mat,True); o.data.set_sharp_from_angle(angle=.9); return o
if STYLE=='jap': box(4.72,5.88,6.26,6.94,.27,.33,WALT,.008,'ctable',3); [box(x,x+.06,6.32,6.88,.016,.27,WAL,.004) for x in(4.86,5.68)]; cyl(6.02,6.98,.24,.016,.43,CERD,96,.01)
else: pebble(5.30,6.60,.016,.33,.56,.42,.3,TRAV); pebble(6.02 if OVAL else 6.0,6.98,.016,.43,.30,.27,1.1,BRASS if STYLE=='noir' else (WALT if STYLE=='med' else EMPE))
yy=stack(5.45,6.52,.33,2,.5,0); vase('ceramic_vase_01',5.08,6.5,.33,.62,CERD); branch(5.08,6.5,.52,.34,4,11,OLL,.22,.04); inst('tea_set_01','tea_set_01_cup_small_01',5.33,6.86,.33,.5,1); inst('tea_set_01','tea_set_01_saucer_circular_04',5.33,6.86,.33); 
cyl(6.0,6.95,.045,.43,.53,CLAY); lathe([(0,0),(.006,.008),(.004,.022),(0,.038)],CAND,(6.0,6.95,.53),12)
if STYLE=='med': vase('ceramic_vase_02',5.1,7.62,1.27,.9,CERD); vase('ceramic_vase_04',5.42,7.62,1.27,.75,CLAY); vase('ceramic_vase_01',7.25,7.62,1.27,.95,CER); stack(6.9,7.62,1.27,2,.1,3)
# lounge chair with side table and floor lamp
(inst('modern_arm_chair_01','modern_arm_chair_01',3.62,6.95,0,math.radians(62),1.0) if STYLE in('jap','med') else inst('mid_century_lounge_chair','mid_century_lounge_chair',3.62,6.95,0,math.radians(62),.94))
cyl(3.05,7.35,.19,.44,.46,TRAV,64,.006); cyl(3.05,7.35,.018,.02,.44,BRASS); cyl(3.05,7.35,.14,0,.015,BRASS); stack(3.03,7.33,.46,1,.9,4)
cyl(3.02,7.72,.14,0,.018,BLK); spline([(3.02,7.72,.0),(3.02,7.72,1.1),(3.12,7.66,1.62),(3.32,7.50,1.72)],.009,BRASS); lathe([(.15,-.11),(.155,-.105),(.06,.05),(.02,.06)],BRASS,(3.34,7.48,1.68),48); lathe([(0,-.1),(.13,-.1),(.05,.03),(0,.03)],OPAL,(3.34,7.48,1.685),32); spot(3.34,7.48,1.56,(3.45,7.2,0),14,110)
# pebble chandelier under the oval
rr=random.Random(12)
if STYLE=='jap': lantern(5.10,6.25,2.16,.40,.60,H-.02,1.0); lantern(5.95,6.62,2.02,.25,.80,H-.02,.8); lantern(6.05,5.62,2.36,.20,.85,H-.02,.7)
elif STYLE=='med': dome(5.15,6.30,1.98,.42,.40,DC,1.3); dome(6.02,6.55,1.90,.27,.28,DC,.9)
elif STYLE=='noir': ringlamp(5.45,6.20,2.20,.74,H-.02,14,.048); ringlamp(5.45,6.20,2.46,.42,H-.02,9,.040,.6)
else: cyl(OC[0]-.1,OC[1]+.1,.22,H-.06,H-.02,BRZ)
for i in range(13) if not STYLE else ():
    a=i*2.4; r=.16+.20*math.sqrt(i); x=OC[0]-.1+r*math.cos(a)*1.25; z=OC[1]+.1+r*math.sin(a)*.8; y=2.06+.42*rr.random(); s=.075+.045*rr.random()
    o=lathe([(0,-.022)]+[(s*math.sin(t),-.022*math.cos(t)) for t in [k/14*math.pi for k in range(1,14)]]+[(0,.022)],OPAL,(x,z,y),40,'petal'); o.rotation_euler=(rr.uniform(-.35,.35),rr.uniform(-.35,.35),0); o.scale=(1.35,1,1); spline([(x,z,y+.02),(x*.6+(OC[0]-.1)*.4,z*.6+(OC[1]+.1)*.4,y*.45+1.62),(OC[0]-.1+.12*math.cos(a),OC[1]+.1+.12*math.sin(a),H-.05)],.0016,BRASS)
(point(OC[0]-.1,OC[1]+.1,2.2,30,.45) if not STYLE else None)
# ---------- olive tree in a stone bowl by the west glass
OX,OZ=.98,5.45
lathe([(.30,0),(.40,.03),(.50,.22),(.52,.40),(.50,.43),(.46,.43),(.45,.36),(0,.36)],TRAV,(OX,OZ,0),96,'planter'); lathe([(0,.045),(.2,.04),(.455,0)],SOIL,(OX,OZ,.37),48)
tree=inst('island_tree_01','island_tree_01_LOD1',OX,OZ,.39,1.9,.455,names=['island_tree_01_LOD1'])
for a,k in((.3,'c'),(2.5,'d'),(4.4,'a')): inst('fern_02',f'fern_02_{k}',OX+.27*math.cos(a),OZ+.27*math.sin(a),.39,a,.42)
for dx,dz in((-.30,.25),(.33,.12),(.02,-.36)): spot(OX+dx,OZ+dz,.46,(OX,OZ,2.1),16,95)
for x,z in((2.3,4.7),(2.2,6.3)): spot(x,z,DC-.01,(OX,OZ,1.75),75,52)
for x,z in((1.3,2.5),(2.3,3.75)): spot(x,z,DC-.01,(TX0,TZ0,.8),20,70)
# tall plants
def pach(k,x,z,y,rot,s):
    for p in('leaves','bark'): inst('pachira_aquatica_01',f'pachira_aquatica_01_{p}_{k}',x,z,y,rot,s)
def pot(x,z,r,h,mat): lathe([(r*.72,0),(r*.80,.01),(r,h*.92),(r,h),(r*.9,h),(r*.88,h*.9),(0,h*.9)],mat,(x,z,0),64); lathe([(0,.01),(r*.88,0)],SOIL,(x,z,h*.91),32)
pot(3.98,7.70,.18,.38,CERD); pach('d',3.98,7.70,.34,.7,.92)
pot(11.3,5.95,.20,.42,CLAY); pach('d',11.3,5.95,.38,2.6,.9)
pot(3.55,1.02,.16,.36,CER); pach('c',3.55,1.02,.32,1.,.95)
# ---------- hall: console, art, lit bookcase at the end
box(8.75,9.35,5.93,6.25,.72,.78,TRAV,.01); [box(x,x+.07,5.97,6.22,0,.72,TRAV,.01) for x in(8.80,9.23)]
lathe([(.07,0),(.11,.06),(.12,.14),(.06,.24),(.02,.27),(.018,.34)],CERD,(8.92,6.08,.78),48); SHD=plain('shade','#f2e3cb',.9,emit=1.0*K); lathe([(.15,0),(.11,.2)],SHD,(8.92,6.08,1.1),48); point(8.92,6.08,1.2,7,.05); vase('ceramic_vase_01',9.2,6.08,.78,.8,CER)
def art(x0,x1,y0,y1,z,s,cols,seed):   # z plane, facing s
    r=random.Random(seed); box(x0,x1,z,z+s*.035,y0,y1,WAL,.002); box(x0+.02,x1-.02,z+s*.030,z+s*.037,y0+.02,y1-.02,plain('cv','#e9dfcf',.9,bump=(200,.3,.001)))
    for i,c in enumerate(cols):
        c=ARTC.get(c,c); cx=x0+(x1-x0)*r.uniform(.32,.68); cy=y0+(y1-y0)*r.uniform(.28,.72); a=(x1-x0)*r.uniform(.14,.27); b=(y1-y0)*r.uniform(.12,.26); n=60; ph_=r.random()*6
        v=[V(cx+a*(1+.13*math.sin(2*t+ph_)+.06*math.sin(5*t))*math.cos(t),z+s*(.0375+i*.0003),cy+b*(1+.11*math.cos(3*t+ph_))*math.sin(t)) for t in [k/n*2*math.pi for k in range(n)]]; mesh('blob',v,[tuple(range(n))],plain(f'pt{i}{seed}',c,.85,bump=(60,.3,.002)))
art(8.35+.35,9.42-.02,1.25,2.25,6.258,-1,['#a5532f','#2a221d','#c79a5b'],3)
ys=shelf(12.985,4.46,6.22,0,DC,.34,6)
for k,(a,b) in enumerate(((4.55,5.15),(5.35,6.1),(4.55,5.5),(5.0,6.1),(4.6,5.3))): books(12.80,a,b,ys[k+1],seed=20+k)
vase('ceramic_vase_02',12.8,5.95,ys[3],.95,CERD); vase('ceramic_vase_04',12.8,4.75,ys[2],.95,CLAY); vase('ceramic_vase_01',12.8,4.75,ys[4],.8,CER); vase('ceramic_vase_02',12.8,5.8,ys[1]*1,.9,CER); vase('ceramic_vase_02',12.8,5.2,ys[0],1.05,CLAY)
rn=box(9.8,12.3,4.45,5.75,0,.012,fabric('runner','#8c5a3f'),.005)
# ---------- curtains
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
curtain(.13,2.66,.80,'z',SH,seed=1); curtain(.13,6.55,.95,'z',SH,seed=2); curtain(2.52,1.77,.62,'x',SH,seed=3); curtain(.08,8.0,.55,'x',SH,seed=4); curtain(3.95,8.0,.50,'x',SH,seed=5)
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
strip([(5.95,8.5),(5.95,14.8)],H-.08,.008); strip([(-.8,14.86),(5.9,14.86)],H-.08,.008); flutes(-.8,5.95,14.9,0,H-.06,WAL,p=.09,s=-1); [spot(x,14.55,.05,(x,14.9,1.9),40,70) for x in(.2,1.8,3.4,5.0)]; point(2.6,11.4,1.35,60,.6)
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
if ROOM: exec(open(os.path.join(os.environ.get('SCR','scr'),'rooms.py')).read())
# ---------- world
sc=bpy.context.scene; w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; N,L=w.node_tree.nodes,w.node_tree.links; N.clear(); o=N.new('ShaderNodeOutputWorld'); bg=N.new('ShaderNodeBackground'); e=N.new('ShaderNodeTexEnvironment'); e.image=bpy.data.images.load(os.path.abspath(f'hdri/w_{MODE}.exr')); e.interpolation='Cubic'
lp=N.new('ShaderNodeLightPath'); mr=N.new('ShaderNodeMapRange'); L.new(lp.outputs['Is Camera Ray'],mr.inputs[0]); amb,cam=(1.5,1.0) if NIGHT else ((3.6,.78) if DAY else (2.0,.52)); amb*=float(os.environ.get('AMB',1)); mr.inputs['To Min'].default_value=amb; mr.inputs['To Max'].default_value=cam; L.new(mr.outputs[0],bg.inputs[1]); L.new(e.outputs[0],bg.inputs[0]); L.new(bg.outputs[0],o.inputs[0])
if not NIGHT:
    l=bpy.data.lights.new('sun','SUN'); l.energy=float(os.environ.get('SUN',8 if DAY else 7)); l.angle=math.radians(.6 if DAY else 1.2); l.color=(1,.90,.78) if DAY else (1,.52,.27); so=link(bpy.data.objects.new('sun',l)); a_=math.radians(232 if DAY else 262); d=V((math.cos(a_)+math.sin(a_))*.7071,(-math.cos(a_)+math.sin(a_))*.7071,math.tan(math.radians(33 if DAY else 9))); so.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler()
# ---------- render
sc.render.engine='CYCLES'; cy=sc.cycles; pf=bpy.context.preferences.addons['cycles'].preferences; pf.compute_device_type='METAL'; pf.get_devices()
for d in pf.devices: d.use=d.type=='METAL'
cy.device='GPU'; cy.samples=int(os.environ.get('SPP',64)); cy.use_adaptive_sampling=True; cy.adaptive_threshold=float(os.environ.get('THR',.03)); cy.use_denoising=True; cy.denoiser='OPENIMAGEDENOISE'; cy.denoising_input_passes='RGB_ALBEDO_NORMAL'
cy.max_bounces=9; cy.diffuse_bounces=4; cy.glossy_bounces=5; cy.transmission_bounces=6; cy.transparent_max_bounces=24; cy.caustics_reflective=False; cy.caustics_refractive=False; cy.sample_clamp_indirect=6; cy.sample_clamp_direct=0; cy.use_light_tree=True; cy.blur_glossy=.5
sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'; sc.view_settings.exposure=float(os.environ.get('EXP',1.8 if NIGHT else (.75 if DAY else .7)))+({'noir':.55,'med':.08}.get(STYLE,0)+(.35 if STYLE=='noir' and ROOM in('entry','hall') else 0)); sc.view_settings.use_white_balance=True; sc.view_settings.white_balance_temperature=float(os.environ.get('WB',4700 if NIGHT else (5900 if DAY else 5600))); sc.view_settings.white_balance_tint=10
cam=bpy.data.cameras.new('c'); co=link(bpy.data.objects.new('c',cam)); sc.camera=co; cam.clip_start=.02; cam.clip_end=500
CP=tuple(float(v) for v in os.environ.get('CAM','3.35,4.75,1.5').split(','))
co.location=V(*CP); out=os.environ.get('OUT','out'); os.makedirs(out,exist_ok=True); sc.render.image_settings.media_type='IMAGE' if hasattr(sc.render.image_settings,'media_type') else None
