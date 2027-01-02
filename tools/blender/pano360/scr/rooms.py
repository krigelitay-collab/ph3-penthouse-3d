# The private wing and the entrance hall. Runs inside scene.py; ROOM picks the room, so each picture carries only what it can see.
DC2=2.72; RX=ROOM not in('entry','hall')
if RX:
    for o in [o for o in bpy.context.scene.objects if o.name not in SHELL]: bpy.data.objects.remove(o)
OAK=pbr('oak','wood_floor',2.2,sat=.72,val=1.12,rough=(.32,.62),coat=.05); HERR=pbr('herr','herringbone_parquet',1.9,sat=.85,val=1.3,tint='#f6e3c9',rough=(.28,.55),coat=.08)
MIR=plain('mirror','#e9e7e2',.015,metal=1); PORC=plain('porc','#f1eee8',.09,coat=.6); BGL=glass('bronzeglass',(.84,.74,.63,1),.0,.55); WHT=plain('white','#ece5da',.45)

def cotton(name,col,sheen=.25):   # washed cotton: fine irregular weave, no regular lines that could shimmer
    m,N,L,p=newmat(name); tc=N.new('ShaderNodeTexCoord'); o=tc.outputs['Object']; n=noise(N,L,o,320,3); n2=noise(N,L,o,16,4); hs=N.new('ShaderNodeHueSaturation'); hs.inputs['Color'].default_value=rgb(col); L.new(math_(N,L,'ADD',.90,math_(N,L,'ADD',math_(N,L,'MULTIPLY',n,.10),math_(N,L,'MULTIPLY',n2,.08))),hs.inputs['Value']); L.new(hs.outputs[0],p.inputs['Base Color']); p.inputs['Roughness'].default_value=.9; p.inputs['Sheen Weight'].default_value=sheen; p.inputs['Sheen Roughness'].default_value=.45
    b=N.new('ShaderNodeBump'); b.inputs['Strength'].default_value=.25; b.inputs['Distance'].default_value=.0016; L.new(math_(N,L,'ADD',n,math_(N,L,'MULTIPLY',n2,2.)),b.inputs['Height']); L.new(b.outputs[0],p.inputs['Normal']); return m
if STYLE: cotton=styled(cotton)
DUV=cotton('duvet','#d3c6b3'); SHT=cotton('sheet','#ece5da'); PIL=cotton('pillowc','#ebe3d7'); SAGE=cotton('sage','#7c7f66'); CLAYF=cotton('clayf','#a87257'); SAND=cotton('sand','#b9a184'); INK=cotton('ink','#3a4046'); CARA=fabric('caramel','#9a6842'); OCH=cotton('ochre','#b08a52'); CREAMB=fabric('creamb','#e9dfcf')
TOW=plain('towel','#e7ddcf',.95,sheen=.5,bump=(420,.55,.003)); TOWC=plain('towelc','#a9683f',.95,sheen=.5,bump=(420,.55,.003)); AMB=plain('amber','#3a1c0c',.12,coat=.8)
def lime(name,col): return pbr(name,'plastered_wall',2.0,tint=col,sat=.25,val=1.55,rough=(.75,.95),nor=.6,flat=.5)
SW={}   # silk handles
class G:
    """everything made inside is designed against a wall to the north (wall at z 0, room towards +z) and then turned into place"""
    def __init__(s,x,z,rot=0,y=0): s.M=Matrix.Translation(V(x,z,y))@Matrix.Rotation(rot,4,'Z')
    def __enter__(s): s.b={o.name for o in bpy.data.objects}; return s
    def __exit__(s,*a):
        for o in bpy.data.objects:
            if o.name not in s.b and bpy.context.scene.objects.get(o.name): o.matrix_world=s.M@o.matrix_basis
NO,WE,SO,EA=0,math.pi/2,math.pi,-math.pi/2
def putm(o,M): o.matrix_world=M; return o
def T(x,z,y): return Matrix.Translation(V(x,z,y))
def rrect(x0,x1,z0,z1,r,n=8):
    o=[]
    for cx,cz,a in((x1-r,z0+r,-90),(x1-r,z1-r,0),(x0+r,z1-r,90),(x0+r,z0+r,180)): o+=[(cx+r*math.cos(math.radians(a+90*i/n)),cz+r*math.sin(math.radians(a+90*i/n))) for i in range(n+1)]
    return o
def rug(x0,x1,z0,z1,mat,r=.05): return slab(rrect(x0,x1,z0,z1,r),[],.008,.024,mat,.005,'rug')
def floorp(mat,*rs): [box(*r,0,.008,mat,name='fl') for r in rs]
def ceil(x0,x1,z0,z1,y=None,slots=''):
    """lowered ceiling with lit gaps along the named sides"""
    y=y or DC2; g=.13; (beams(x0+.1,x1-.1,z0,z1,y,.10,.09) if STYLE=='med' and ROOM not in('bath','shower','powder') else None); a,b,c,d=x0+(g if 'w' in slots else 0),x1-(g if 'e' in slots else 0),z0+(g if 'n' in slots else 0),z1-(g if 's' in slots else 0); box(a,b,c,d,y,y+.05,CEIL,.004,'ceil2'); q=y+.07
    if 'w' in slots: strip([(a+.03,z0+.02),(a+.03,z1-.02)],q,.008)
    if 'e' in slots: strip([(b-.03,z0+.02),(b-.03,z1-.02)],q,.008)
    if 'n' in slots: strip([(x0+.02,c+.03),(x1-.02,c+.03)],q,.008)
    if 's' in slots: strip([(x0+.02,d-.03),(x1-.02,d-.03)],q,.008)
def ball(x,z,y,r,e=1.,top=None,stem=None):
    lathe([(0,-r)]+[(r*math.sin(t),-r*math.cos(t)) for t in [i/24*math.pi for i in range(1,24)]]+[(0,r)],OPAL,(x,z,y),48,'globe'); p=point(x,z,y,6*(r/.1)**2*e,r*1.02)
    if top: lathe([(r*.34,-.012),(r*.34,.01),(.008,.03),(.008,.05)],BRASS,(x,z,y+r*.95),32); tube([(x,z,y+r+.03),(x,z,top)],.0025,BLK); cyl(x,z,.04,top-.02,top,BRASS)
    return p
if STYLE in('jap','med'): ball=ball_
def dl(x,z,e=16,ang=70,y=None): down(x,z,e,ang,y or DC2)
def wash(x,z,to,e=16,ang=60): spot(x,z,DC2-.01,to,e,ang)
# ---------- beds
BEDS={}
def bedding(w):
    k=int(round(w*100))
    if k not in BEDS:
        with bpy.data.libraries.load(os.path.join(ROOT,f'bed/bed_{k}.blend'),link=False) as (s,d): d.objects=list(s.objects)
        BEDS[k]={o.name.split('.')[0]:o for o in d.objects}
    return BEDS[k]
def bed(w,duv,sheet,thr,cush,base=None,y0=.0,side=0,thrown=True):
    """local frame: headboard wall at z 0. cush = list of (kind, x, z, lean, turn, material)"""
    B=bedding(w)
    def put(n,mat,M,sol=0):
        o=B[n].copy(); o.data=B[n].data.copy(); link(o); o.data.materials.clear(); o.data.materials.append(mat); o.modifiers.clear(); o.matrix_world=M
        if n in('duvet','throw'):   # calm the tight pleats where the cover turns the corner at the foot
            g=o.vertex_groups.new(name='c'); W=o.matrix_basis if 0 else B[n].matrix_basis; ss=lambda t:(lambda t:t*t*(3-2*t))(max(0,min(1,t)))
            for q in o.data.vertices:
                p=W@q.co; k=ss((.56-p.z)/.07)*ss((-p.y-1.72)/.16)*ss((abs(p.x)-(w/2-.24))/.16)
                if k>0: g.add([q.index],k,'REPLACE')
            a=o.modifiers.new('sm','SMOOTH'); a.factor=.5; a.iterations=70; a.vertex_group='c'
        if sol: s=o.modifiers.new('s','SOLIDIFY'); s.thickness=sol; s.offset=.8; u=o.modifiers.new('u','SUBSURF'); u.levels=u.render_levels=1
        return o
    Z=Matrix.Translation((0,-.02,0))
    m=put('mattress',sheet,Z@B['mattress'].matrix_basis@Matrix.Diagonal((.985,.985,.97,1))); Y=Z@Matrix.Diagonal((-1 if side else 1,1,1,1)); put('duvet',duv,Y@B['duvet'].matrix_basis,.03); put('fold',sheet,Y@B['fold'].matrix_basis,.016)
    if thrown: put('throw',thr,Y@B['throw'].matrix_basis,.009)
    b=soft(w+.08,2.08,.22,.045,base or BOU2,(0,.006),(30,34,4)); b.matrix_world=T(0,1.06,.20); box(-w/2+.08,w/2-.08,.1,1.98,0,.1,BLK)
    for k,x,z,lean,tw,mat in cush: 
        h={'pillow0':.21,'pillow1':.21,'pillow2':.235,'pillow3':.15}[k]; put(k,mat,Matrix.Translation((x,-z,.57+h*math.sin(lean)+.05))@Matrix.Rotation(tw,4,'Z')@Matrix.Rotation(lean,4,'X'))
def cush2(a,b,c):   # the made-up look for a double bed: two sleeping pillows, two in front, one long cushion
    return [('pillow0',-.39,.17,1.18,.03,a),('pillow0',.39,.17,1.18,-.04,a),('pillow1',-.36,.34,.98,-.06,b),('pillow1',.37,.35,.95,.07,b),('pillow3',.02,.55,.92,.05,c)]
def cush1(a,b,c): return [('pillow0',.0,.17,1.18,.03,a),('pillow1',.04,.34,.98,-.08,b),('pillow2',-.10,.52,.95,.16,c)]
def channels(x0,x1,y0,y1,mat,p=.15,d=.085):
    n=max(1,round((x1-x0)/p)); w=(x1-x0)/n
    for i in range(n): o=soft(w-.002,d,y1-y0,.038,mat,(0,.012),(6,3,16)); o.matrix_world=T(x0+(i+.5)*w,d/2,(y0+y1)/2)
if STYLE in('jap','med'): channels=channels_
def nightst(x0,x1,y=.42,d=.36,mat=None): box(x0,x1,0,d,y-.2,y,mat or WAL,.006); box(x0+.008,x1-.008,d-.004,d+.004,y-.192,y-.012,mat or WAL,.002); box(x0+.03,x1-.03,d,d+.012,y-.075,y-.069,BRASS)
def mushroom(x,z,y,s=1.):
    lathe([(.065*s,0),(.065*s,.008),(.016*s,.014),(.013*s,.20*s)],BRASS,(x,z,y),40); lathe([(.118*s,0),(.122*s,.006),(.108*s,.05*s),(.07*s,.085*s),(0,.10*s)],OPAL,(x,z,y+.165*s),48); point(x,z,y+.15*s,3.2*s,.05)
def frameart(x0,x1,y0,y1,cols,seed): art(x0,x1,y0,y1,0,1,cols,seed)
# ---------- storage
def wardrobe(w,d,h,n,mat=None,y0=.0,gap=.003,hand=True,m2=None):   # closed, local frame centred on x
    for s in(-w/2-.001,w/2-.017): box(s,s+.018,0,d-.002,0,h,mat or WAL,.001)
    mat=mat or WAL; box(-w/2,w/2,0,d-.03,.06,h,DARKW); box(-w/2+.01,w/2-.01,.02,d-.05,0,.07,BLK)
    for i in range(n):
        a=-w/2+w*i/n; b=-w/2+w*(i+1)/n; box(a+gap/2,b-gap/2,d-.028,d,.07,h-.005,mat,.002,'wd')
        if hand: q=b-.045 if i%2==0 else a+.045; tube([(q,d+.02,.85),(q,d+.02,1.45)],.007,BRASS); [tube([(q,d,y),(q,d+.02,y)],.005,BRASS) for y in(.88,1.42)]
def garment(x,zc,y,L,mat,r,W=.40):   # shirt, jacket or dress on a hanger: sloping shoulders, soft folds towards the hem, one sleeve in front
    n,k=44,22; v=[];f=[]; ph_=r.random()*6; tw=r.uniform(-.10,.10); fo=r.uniform(.006,.012)
    for j in range(k+1):
        t=j/k; th=.006+.021*min(1,t*5)**.6+.006*t; w=W/2*(.97+.07*t)
        for i in range(n):
            a=i/n*2*math.pi; c=math.cos(a); q=w*math.copysign(abs(c)**.75,c); u=th*math.sin(a)+fo*t*(math.sin(q*38+ph_)+.5*math.sin(q*71+ph_*2)); yy=-t*L-(1-t)*.075*abs(c)**1.6-(.012*math.sin(q*20+ph_) if j==k else 0); v.append(V(x+u*math.cos(tw)+q*math.sin(tw),zc+q*math.cos(tw)-u*math.sin(tw),y+yy))
    for j in range(k):
        for i in range(n): f.append((j*n+i,(j+1)*n+i,(j+1)*n+(i+1)%n,j*n+(i+1)%n))
    f.append(tuple(range(n))); mesh('cloth',v,f,mat,True); S=.52 if L<.95 else 0
    if S:
        v=[];f=[]; m=18
        for j in range(k+1):
            t=j/k; cz=zc+W/2-.030+.018*math.sin(t*2.2)+.004*math.sin(t*17+ph_); cx=x+math.sin(tw)*W/2+.006*math.sin(t*9+ph_); rr=(.030-.008*t)*(min(1,(t+.02)*9)**.5)
            for i in range(m): a=i/m*2*math.pi; v.append(V(cx+rr*.95*math.cos(a),cz+rr*1.25*math.sin(a)+.002*math.sin(t*40+a*2),y-.055-t*S))
        for j in range(k):
            for i in range(m): f.append((j*m+i,(j+1)*m+i,(j+1)*m+(i+1)%m,j*m+(i+1)%m))
        f.append(tuple(range(m))); mesh('sleeve',v,f,mat,True)
    tube([(x,zc,y+.055),(x,zc,y-.004)],.0022,BRASS); tube([(x+math.sin(tw)*-.17,zc-.17,y-.055),(x,zc,y-.008),(x+math.sin(tw)*.17,zc+.17,y-.055)],.006,WAL)
def glassrobe(w,d,h,n,seed=1):   # lit wardrobe behind bronze glass
    r=random.Random(seed); box(-w/2,w/2,0,.02,0,h,WAL); box(-w/2,w/2,0,d-.02,0,.08,WAL,.002); box(-w/2,w/2,0,d-.02,h-.03,h,WAL); cols=['#d8ccba','#8d6a4e','#2d2926','#a5532f','#6b6747','#c9b9a2','#4a3a2e','#e8e0d3']; cm=[fabric('cl'+c[1:],c,'linen') for c in cols]
    for i in range(n+1): a=-w/2+w*i/n; box(max(-w/2,a-.011),min(w/2,a+.011),0,d-.03,.08,h-.03,WAL,.001)
    for i in range(n):
        a=-w/2+w*i/n+.011; b=-w/2+w*(i+1)/n-.011; c=(a+b)/2; strip([(a+.02,d-.06),(a+.02,d-.0601)],.1,.004,LEDS); 
        for s in(a+.012,b-.012): tube([(s,d-.05,.1),(s,d-.05,h-.05)],.0018,LEDS)
        [point(c,d*.72,y,2.6,.04) for y in(h-.10,1.55,.62)]
        ys=[.95,h-.42] if i%2==0 else [.45,.80,1.15,h-.42]
        for y in ys: box(a,b,.02,d-.05,y,y+.022,WAL,.001)
        def hang(y,l,z0=0):
            tube([(a,d*.48,y),(b,d*.48,y)],.011,BRASS); x=a+.05
            while x<b-.05: garment(x,d*.45,y-.05,l*r.uniform(.80,1),r.choice(cm),r); x+=.064+r.random()*.022
        if i%2==0: hang(h-.52,1.0); [putm(soft((b-a)*.8,.34,.045,.018,r.choice(cm),(.004,.004),(8,6,2)),T(c,d*.45,.08+.03+k*.05)) for k in range(4)]; [putm(soft(.30,.34,.05,.02,r.choice(cm),(.004,.004),(8,6,2)),T(c,d*.45,h-.40+.03+k*.052)) for k in range(4)]
        else:
            hang(h-.52,.68)
            for y in(.47,.82): [putm(soft(.28,.34,.045,.018,r.choice(cm),(.004,.004),(8,6,2)),T(c-.17+q*.34*(1 if b-a>.66 else .0),d*.45,y+.028+k*.049)) for q in((0,1) if b-a>.66 else (0,)) for k in range(r.randint(3,5))]
            putm(soft(b-a-.14,.36,.20,.03,LEA,(.004,.004),(10,6,4)),T(c,d*.45,h-.395+.11))
        box(a-.011,b+.011,d-.012,d-.006,.085,h-.005,BGL); [box(s0,s1,d-.016,d+.002,.08,h,BRZ,.001) for s0,s1 in((a-.010,a+.004),(b-.004,b+.010))]; [box(a-.01,b+.01,d-.016,d+.002,y,y+.014,BRZ,.001) for y in(.08,h-.014)]; q=b-.03 if i%2==0 else a+.03; tube([(q,d+.018,.95),(q,d+.018,1.35)],.006,BRASS)
def flwall(x0,x1,y0,y1,mat=None,p=.045,d=.014): box(x0,x1,0,d,y0,y1,mat or WAL); flutes(x0,x1,d,y0,y1,mat or WAL,p)
def sil(x0,x1,z0,z1,y,mat,t=.03): box(x0,x1,z0,z1,y-t,y,mat,.004)
def shelfbooks(x0,x1,z,y,seed):   # books standing on a shelf along x
    t=ph('decorative_book_set_01'); r=random.Random(seed); ks=sorted(k for k in t if 'book_' in k and 'cover' in k); x=x0
    while x<x1:
        o0=t[r.choice(ks)]; w=max(.02,min(.05,o0.bound_box[6][0]-o0.bound_box[0][0])); o=o0.copy(); link(o); s=.95+r.random()*.2
        for m in o.modifiers: m.show_viewport=m.show_render=m.type not in('SUBSURF','DISPLACE')
        o.location=V(x+w*s/2,z,y); o.rotation_euler=(0,0,0); o.scale=(s,s,s); x+=w*s+.003
def caseN(w,d,y0,y1,n,mat=None,led=True):   # open bookcase, returns shelf heights
    mat=mat or WAL; box(-w/2,-w/2+.025,0,d,y0,y1,mat,.002); box(w/2-.025,w/2,0,d,y0,y1,mat,.002); box(-w/2,w/2,0,.015,y0,y1,mat); ys=[]
    for i in range(n+1):
        y=y0+(y1-.025-y0)*i/n; box(-w/2+.025,w/2-.025,.0,d,y,y+.025,mat,.002); ys.append(y+.025)
        if i and led: strip([(-w/2+.05,.03),(w/2-.05,.03)],y-.004,.004,LEDS)
    return ys[:-1]
# ---------- bathroom fittings
def dshape(w,l,n=40,z0=0.,k=1.): # D outline from the wall outwards
    o=[]; r=w/2
    for i in range(n+1): t=-math.pi/2+math.pi*i/n; o.append((r*k*math.copysign(abs(math.sin(t))**.9,math.sin(t)),z0+l-(l*.62)+(l*.62)*abs(math.cos(t))**.85))
    return [(-r*k,z0)]+o+[(r*k,z0)]
def toilet():
    v=[];f=[]; rows=[(.235,.30,.10),(.25,.34,.13),(.31,.45,.22),(.352,.525,.33),(.36,.54,.40),(.36,.54,.405),(.30,.47,.405)]; n=None
    for w,l,y in rows:
        ring=dshape(w,l); n=len(ring); v+=[V(x,z,y) for x,z in ring]
    for j in range(len(rows)-1):
        for i in range(n): f.append((j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i))
    f.append(tuple(reversed(range(n)))); f.append(tuple((len(rows)-1)*n+i for i in range(n))); o=mesh('wc',v,f,PORC,True); o.data.set_sharp_from_angle(angle=.8)
    slab(dshape(.365,.52,z0=.03),[],.410,.424,PORC,.004,'seat'); slab(dshape(.368,.525,z0=.028),[],.427,.445,PORC,.006,'lid'); box(-.12,.12,0,.012,.93,1.08,BRASS,.004); [box(-.11+q*.115,-.005+q*.115,.012,.016,.945,1.065,BRASS,.003) for q in(0,1)]
def basin(x,z,y,a=.24,b=.17,h=.13,mat=None):
    o=lathe([(.55,0),(.80,.012),(.97,h*.6/1),(1.0,h),(.955,h),(.90,h*.6),(.72,.03),(0,.022)],mat or PORC,(x,z,y),72,'basin'); o.scale=(a,b,1); cyl(x,z,.02,y+.022,y+.026,BRASS)
def tapwall(x,y,l=.20):   # wall spout and two levers, wall at z 0
    spline([(x,0,y),(x,l*.55,y),(x,l*.95,y-.004),(x,l,y-.035)],.0105,BRASS); [lathe([(.026,0),(.026,.008),(.014,.01)],BRASS,(x+q,0,y),32).__setattr__('rotation_euler',(-math.pi/2+math.pi,0,0)) for q in(-.11,0,.11)]
    for q in(-.11,.11): tube([(x+q,0,y),(x+q,.05,y)],.012,BRASS); tube([(x+q,.05,y),(x+q+(.05 if q>0 else -.05),.055,y+.012)],.005,BRASS)
def bottle(x,z,y,r,h,mat,pump=True):
    lathe([(0,0),(r*.96,0),(r,.004),(r,h*.72),(r*.85,h*.80),(r*.34,h*.84),(r*.34,h*.92),(0,h*.92)],mat,(x,z,y),32)
    if pump: cyl(x,z,.004,y+h*.9,y+h*1.08,BLK,16,.001); tube([(x,z,y+h*1.07),(x+r*.9,z+r*.3,y+h*1.06)],.0035,BLK)
def folded(x,z,y,w,d,n,mat,rot=0,t=.05):
    for i in range(n): o=soft(w*(1-.02*(i%2)),d,t,t*.48,mat,(.004,.004),(14,10,3),wr=.0025,seed=i+x*3); o.matrix_world=T(x,z,y+t/2+i*(t-.003))@Matrix.Rotation(rot+.03*math.sin(i*5),4,'Z')
def hungtowel(x,y,w,l,mat,z=.07):   # over a bar on the wall at z 0
    n,k=36,26; v=[];f=[]
    for j in range(k+1):
        for i in range(n+1):
            u=i/n; s=j/k*(l+l*.8); th=math.pi; r=.017
            if s<l: yy,zz=y-l+s,z+r
            elif s<l+r*th: a=(s-l)/r; yy,zz=y+r*math.sin(a),z+r*math.cos(a)
            else: yy,zz=y-(s-l-r*th),z-r
            d=max(0,(y-yy))/l; v.append(V(x+w*(u-.5)*(1-.05*d),zz+(1 if s<l else -.35)*(.010*math.sin(u*14)+.006*math.sin(u*31+1))*d,yy))
    for j in range(k):
        for i in range(n): q=j*(n+1)+i; f.append((q,q+1,q+n+2,q+n+1))
    o=mesh('towel',v,f,mat,True); m=o.modifiers.new('s','SOLIDIFY'); m.thickness=.008; m.offset=0; tube([(x-w/2-.06,z,y),(x+w/2+.06,z,y)],.008,BRASS); [tube([(x+q,0,y),(x+q,z,y)],.007,BRASS) for q in(-w/2-.05,w/2+.05)]; return o
def halo(shape,y,off=.02,led=True):   # mirror standing off the wall at z 0; shape = ring of (x, y)
    def sl(r,z0,z1,mat,grow=0):
        cx=sum(p[0] for p in r)/len(r); cy=sum(p[1] for p in r)/len(r); q=[(cx+(a-cx)*(1+grow),cy+(b-cy)*(1+grow)) for a,b in r]; v=[V(a,z1,b) for a,b in q]+[V(a,z0,b) for a,b in q]; n=len(r); return mesh('mir',v,[tuple(range(n)),tuple(reversed(range(n,2*n)))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)],mat)
    o=sl(shape,off+.012,off+.016,MIR); sl(shape,off,off+.0155,BRASS,.012); 
    if led: cx=sum(p[0] for p in shape)/len(shape); cy=sum(p[1] for p in shape)/len(shape); tube([(cx+(a-cx)*.94,off*.55,cy+(b-cy)*.94) for a,b in shape],.006,LED,'ledstrip',True,2)
def circ(cx,cy,r,n=72): return [(cx+r*math.cos(i/n*2*math.pi),cy+r*math.sin(i/n*2*math.pi)) for i in range(n)]
def pill(cx,y0,y1,w,n=24): r=w/2; return [(cx+r*math.cos(i/n*math.pi),y1-r+r*math.sin(i/n*math.pi)) for i in range(n+1)]+[(cx-r*math.cos(i/n*math.pi),y0+r-r*math.sin(i/n*math.pi)) for i in range(n+1)]
def arch(x0,x1,y0,y1,z0,z1,mat,n=32): 
    r=(x1-x0)/2; cx=(x0+x1)/2; ring=[(x0,y0),(x1,y0)]+[(cx+r*math.cos(i/n*math.pi),y1-r+r*math.sin(i/n*math.pi)) for i in range(n+1)]; k=len(ring); return mesh('arch',[V(a,z1,b) for a,b in ring]+[V(a,z0,b) for a,b in ring],[tuple(range(k))]+[(i,k+i,k+(i+1)%k,(i+1)%k) for i in range(k)],mat)
def bin(x,z,y,m=None): putm(soft(.34,.22,.20,.018,m or SAND,(.003,.004),(10,8,6)),T(x,z,y+.10)); box(x-.03,x+.03,z+.108,z+.116,y+.10,y+.145,LEA,.002)
def deskchair(x,z,rot,mat,leg=None): chair(x,z,rot,mat,leg or WAL,.98)
def plant(k,x,z,y,s=1,rot=0):   # the whole model: pot, soil and leaves
    M=Matrix.Translation(V(x,z,y))@Matrix.Rotation(rot,4,'Z')@Matrix.Diagonal((s,s,s,1))
    for o0 in ph(k).values(): o=o0.copy(); link(o); o.parent=None; o.hide_render=False; o.matrix_world=M@Matrix.Translation(o0.location)@o0.rotation_euler.to_matrix().to_4x4()
# ======================================================= the rooms
def sheers(wall,a,b,inner,zone):   # sheer at both ends of a window; wall 'x' = window in a wall that runs along x, inner = plane of the curtain
    for k,(u,l) in enumerate(zone): curtain(u,inner,l,'x',SH,y1=DC2+.02,seed=k+3) if wall=='x' else curtain(inner,u,l,'z',SH,y1=DC2+.02,seed=k+5)
if ROOM in('entry','hall'):
    # fluted walnut wall with a lit edge, round mirror and a bench opposite the front door
    with G(10.58,3.372,NO):
        flwall(-.93,.93,0,DC,p=.05); [tube([(s,.018,.05),(s,.018,DC-.02)],.0035,LEDS) for s in(-.945,.945)]
        halo(circ(0,1.62,.44),0,off=.07); box(-.62,.62,.10,.46,.40,.46,TRAV,.012); [box(s-.05,s+.05,.12,.44,.0,.40,TRAV,.01) for s in(-.48,.48)]; putm(soft(.50,.34,.055,.026,LEA,(.006,.003),(12,8,3)),T(-.24,.28,.487))
        vase('ceramic_vase_04',.42,.28,.46,.95,CERD)
    branch(11.0,3.652,.66,.55,6,21,OLL,.30,.05)
    for x in(13.5,14.6,15.7,16.8,17.9): down(x,3.86,34,64)
    for x,z,to in((9.9,4.4,(10.1,3.38,1.3)),(11.25,4.4,(11.2,3.38,1.3)),(11.4,5.4,(11.5,6.2,1.4)),(9.9,5.3,(10.05,6.25,1.2)),(12.1,4.9,(12.9,5.3,1.5)),(9.0,5.2,(9.05,6.2,1.7))): spot(x,z,DC-.01,to,30,64)
    [spot(x,3.95,DC-.01,(x,3.38,1.5),30,70) for x in(9.95,10.58,11.2)]
    with G(14.9,4.298,SO): frameart(-.55,.55,1.05,1.95,['#6b6747','#2a221d','#c79a5b'],8)
    with G(16.95,4.298,SO): frameart(-.30,.30,1.05,1.95,['#a5532f','#c9b9a2'],5)
    with G(13.7,3.372,NO): frameart(-.55,.55,1.05,1.95,['#a5532f','#4a3a2e','#c79a5b'],12)
    RN=fabric('runnerc','#b9a080'); rn.data.materials.clear(); rn.data.materials.append(RN); box(13.2,18.5,3.52,4.14,0,.011,RN,.004)
    with G(17.21,5.35,WE):   # the turn towards the study: a slim console with a lit picture
        box(-.55,.55,0,.24,.78,.82,TRAV,.008); box(-.55,.55,.0,.02,.60,.78,WAL); frameart(-.42,.42,1.15,2.15,['#a5532f','#c79a5b','#33383d'],61); vase('ceramic_vase_02',-.30,.12,.82,.9,CERD); stack(.22,.12,.82,2,.1,21); mushroom(.44,.13,.82,1.0)
    strip([(13.05,3.39),(18.84,3.39)],DC-.012,.006); strip([(17.225,4.45),(17.225,6.22)],DC-.012,.006)
    [down(18.05,z,30,64) for z in(4.9,5.8)]; spot(17.9,5.35,DC-.01,(17.22,5.35,1.6),26,62); spot(14.9,3.8,DC-.01,(14.9,4.3,1.5),20,60); spot(16.95,3.8,DC-.01,(16.95,4.3,1.5),20,60); spot(13.7,3.85,DC-.01,(13.7,3.38,1.5),20,60)
if ROOM=='master':
    floorp(HERR,(15.88,22.09,1.70,3.25),(18.94,22.09,-.5,1.70),(16.81,17.51,1.55,1.7)); ceil(18.94,22.09,-.5,3.25,slots='w'); box(15.88,18.94,1.7,3.25,DC2,DC2+.05,CEIL,.004)
    WP=pbr('walpanel','walnut_veneer_02',1.5,rot=(0,math.pi/2,0),tint='#e9d3bb',sat=.74,val=1.0,gamma=1.12,rough=(.25,.5),coat=.15)
    with G(18.94,.56,WE):
        for i in range(4): a=-1.06-.08+i*.557; box(a+.002,a+.555,0,.022,1.16,DC2,WP,.002)
        [box(-1.14+i*.557-.003,-1.14+i*.557+.003,.0,.026,1.16,DC2,BRASS) for i in(1,2,3)]; box(-1.13,1.06,0,.05,0,.20,WP); channels(-1.13,1.06,.20,1.14,CARA,.157,.095); box(-1.14,1.06,0,.11,1.14,1.165,WP,.004); strip([(-1.12,.05),(1.05,.05)],1.172,.006)
        with_y=.10
    with G(19.04,.56,WE):
        bed(1.6,DUV,SHT,CLAYF,cush2(SHT,PIL,LEA),base=CARA,side=1)
        nightst(-1.12,-.86,.50,.34); nightst(.86,1.05,.50,.34); ball(-.985,.20,1.28,.085,1.1,top=DC2); ball(.955,.20,1.28,.085,1.1,top=DC2); stack(-.985,.17,.50,2,.1,3); vase('ceramic_vase_01',.955,.15,.50,.42,CERD)
    rug(19.75,21.95,-.36,2.28,RUG,.08)
    with G(20.47,3.25,SO): glassrobe(3.10,.58,DC2,4)
    with G(15.88,2.475,WE): wardrobe(1.53,.56,DC2,3)
    with G(22.09,.55,EA):
        box(-.95,.95,0,.38,.30,.66,WAL,.006); [box(a+.004,b-.004,.376,.386,.305,.655,WAL,.002) for a,b in((-.95,-.317),(-.317,.317),(.317,.95))]; box(-.97,.97,0,.40,.66,.685,EMPE,.003); frameart(-.62,.28,1.02,2.12,['#a5532f','#33383d','#d6a25f'],14); mushroom(.60,.20,.685,1.15); vase('ceramic_vase_02',-.72,.2,.685,1.0,CER); stack(-.30,.2,.685,3,1.4,6)
    sheers('x',0,0,-.40,((18.98,.34),(20.98,1.02))); 
    with G(18.32,1.70,NO):
        box(-.56,.56,0,.36,.70,.74,CALA,.005); box(-.55,.55,.02,.34,.60,.70,WAL,.004); halo(circ(0,1.42,.34),0); bottle(-.36,.12,.74,.025,.13,AMB); bottle(-.27,.16,.74,.02,.09,CER,False); vase('ceramic_vase_01',.36,.14,.74,.5,CER)
    cyl(18.3,2.30,.19,.06,.44,CREAMB,64,.04); cyl(18.3,2.30,.15,0,.07,BRASS)
    for x,z in((16.9,2.35),(18.1,2.5),(19.6,2.15),(21.5,2.15),(21.4,.1)): dl(x,z,14)
    wash(21.3,.5,(22.05,.7,1.5),22,62); wash(18.3,2.4,(18.3,1.75,1.3),14); [wash(x,2.1,(x,3.2,1.2),12,70) for x in(19.4,21.2)]
    pot(21.75,2.43,.15,.34,CERD) if 0 else None
def stonewall(x0,x1,z0,z1,mat,y1=None): box(x0,x1,z0,z1,0,y1 or DC2,mat,name='clad')
TRW=stone('trw',('#b9a387','#c8b497','#d8c7ad'),('#9a8263','#e6d9c3'),tile=(1.2,2.8,'xz'),rough=(.30,.46),scale=1.5,grout='#8d7d66',vmix=(.45,.4)); TRZ=stone('trz',('#b9a387','#c8b497','#d8c7ad'),('#9a8263','#e6d9c3'),tile=(1.2,2.8,'yz'),rough=(.30,.46),scale=1.5,grout='#8d7d66',vmix=(.45,.4))
if ROOM=='shower':
    X0,X1,Z0,Z1=15.88,18.82,-.5,1.55; ceil(X0,X1,Z0,Z1,slots='w')
    # marble shower wall with a lit niche
    for a,b,c,d in((Z0,-.12,0,DC2+.2),(.86,Z1,0,DC2+.2),(-.12,.86,0,1.08),(-.12,.86,1.42,DC2+.2)): box(X0,X0+.10,a,b,c,d,EMPE)
    box(X0,X0+.01,-.12,.86,1.08,1.42,EMPE); strip([(X0+.03,-.10),(X0+.03,.84)],1.412,.005,LEDS); [bottle(X0+.055,z,1.08,.024,.16,m) for z,m in((.02,AMB),(.10,AMB),(.19,CER))]; folded(X0+.05,.62,1.08,.09,.24,2,TOW,0,.04)
    stonewall(X0+.1,17.60,Z0,Z0+.012,TRW); box(17.60,18.52,Z0,Z0+.012,0,1.5,TRW); box(17.60,18.52,Z0,Z0+.012,2.4,DC2,TRW); stonewall(18.52,X1,Z0,Z0+.012,TRW); stonewall(X0+.1,16.76,Z1-.012,Z1,TRW); stonewall(17.56,X1,Z1-.012,Z1,TRW); stonewall(X1-.012,X1,Z0,Z1,TRZ)
    # glass, head, hand shower
    box(16.895,16.905,Z0+.012,.72,.02,2.12,glass('scr',(.95,.975,.97,1),.0,.8)); box(16.885,16.915,Z0+.012,.72,2.11,2.135,BRASS,.001); box(16.885,16.915,Z0+.012,.72,.0,.022,BRASS,.001); box(16.888,16.912,.715,.735,0,2.135,BRASS,.001)
    cyl(16.42,.18,.15,2.18,2.195,BRASS,64); tube([(16.42,.18,2.19),(16.42,.18,DC2)],.011,BRASS); box(16.0,16.8,Z1-.06,Z1-.02,0,.002,BRASS) if 0 else None; box(X0+.14,X0+.20,Z0+.1,Z1-.1,.0005,.003,BRASS)
    with G(16.42,Z0+.012,NO): box(-.16,.16,0,.045,1.08,1.125,BRASS,.01); tube([(.30,.05,.95),(.30,.05,1.75)],.009,BRASS); [tube([(.30,0,y),(.30,.05,y)],.008,BRASS) for y in(1.0,1.7)]; cyl(.30,.10,.045,1.60,1.615,BRASS); tube([(.30,.06,1.62),(.30,.10,1.61)],.008,BRASS); spline([(.30,.10,1.60),(.38,.11,1.15),(.28,.10,.85),(.14,.05,1.08)],.0055,BRASS)
    box(16.02,16.32,1.06,1.36,.40,.44,WALT,.006); [tube([(x,z,0),(x,z,.40)],.012,WAL) for x in(16.05,16.29) for z in(1.09,1.33)]; folded(16.17,1.21,.44,.24,.24,2,TOW)
    with G(X1-.012,.23,EA):   # double vanity
        box(-.72,.72,0,.47,.44,.82,WAL); flutes(-.72,.72,.47,.44,.82,WAL,.03); box(-.74,.74,0,.50,.82,.86,CALA,.004); box(-.74,.74,0,.018,.86,.96,CALA,.002); strip([(-.70,.06),(.70,.06)],.43,.006)
        for s in(-.36,.36): basin(s,.27,.86,.215,.155,.115); tapwall(s,1.08,.17); halo(pill(s,1.24,2.18,.48),0)
        bottle(.0,.12,.86,.027,.14,AMB); bottle(.07,.15,.86,.022,.10,CER); vase('ceramic_vase_01',-.03,.33,.86,.42,CERD)
        for s in(-.70,.0,.70): tube([(s,.03,1.85),(s,.07,1.85)],.006,BRASS); tube([(s,.07,1.66),(s,.07,1.92)],.016,OPAL); point(s,.11,1.78,3.2,.06)
    folded(18.55,.06,.10,.34,.24,3,TOW,.0) if 0 else None
    plant('potted_plant_02',18.52,1.24,0,.95,2.0)
    with G(17.92,Z1-.012,SO): toilet(); frameart(-.20,.20,1.35,1.9,['#a5532f','#2a221d'],9)
    for x,z in((16.42,.9),(17.35,.1),(17.35,1.0),(18.1,1.1)): dl(x,z,26,78)
    [wash(16.62,z,(X0+.1,z,1.25),46,62) for z in(-.15,.5,1.2)]; wash(16.4,.3,(16.4,Z0,1.3),26,62); wash(16.4,.9,(16.4,Z1,1.3),22,62); [wash(18.0,z,(X1,z,1.2),12,60) for z in(-.13,.59)]
if ROOM=='bath':
    X0,X1,Z0,Z1=14.86,17.09,4.42,7.41; ceil(X0,X1,Z0,Z1,slots='w')
    box(X0,X0+.03,Z0,Z1,0,DC2+.2,TRZ)
    with G(X0+.03,5.45,WE): flutes(-.96,1.03,0,0,DC2+.2,TRAV,.055)
    stonewall(X0+.03,15.63,Z0,Z0+.012,TRW); stonewall(16.52,X1,Z0,Z0+.012,TRW); box(15.63,16.52,Z0,Z0+.012,2.31,DC2,TRW); stonewall(X0+.03,15.65,Z1-.012,Z1,TRW); stonewall(16.5,X1,Z1-.012,Z1,TRW); box(15.65,16.5,Z1-.012,Z1,2.31,DC2,TRW); stonewall(X1-.012,X1,Z0,Z1,TRZ)
    # oval tub with water
    v=[];f=[]; prof=[(.80,.0),(.86,.015),(.92,.20),(.99,.50),(1.0,.57),(.985,.585),(.955,.585),(.94,.565),(.90,.40),(.84,.18),(.74,.13),(.0,.125)]; n=96
    for r,y in prof:
        for x,z in ell(15.33,5.43,.385*(r if r else .001),.84*(r+(.02 if r<.9 else 0) if r else .001),n,2.45): v.append(V(x,z,y))
    for j in range(len(prof)-1):
        for i in range(n): f.append((j*n+i,(j+1)*n+i,(j+1)*n+(i+1)%n,j*n+(i+1)%n))
    o=mesh('tub',v,f,plain('tubw','#f3efe8',.16,coat=.5),True); o.data.set_sharp_from_angle(angle=.9)
    W_,N,L,p=newmat('water'); p.inputs['Base Color'].default_value=(.82,.93,.92,1); p.inputs['Roughness'].default_value=.02; p.inputs['Transmission Weight'].default_value=.85; p.inputs['IOR'].default_value=1.33; tc=N.new('ShaderNodeTexCoord'); nn=noise(N,L,tc.outputs['Object'],7,2); b=N.new('ShaderNodeBump'); b.inputs['Strength'].default_value=.10; b.inputs['Distance'].default_value=.01; L.new(nn,b.inputs['Height']); L.new(b.outputs[0],p.inputs['Normal'])
    mesh('waters',[V(x,z,.47) for x,z in ell(15.33,5.43,.352,.79,n,2.45)],[tuple(range(n))],W_)
    box(14.99,15.67,5.02,5.24,.586,.606,WALT,.004); [box(x,x+.012,5.02,5.24,.56,.586,WALT) for x in(15.0,15.65)]; cyl(15.18,5.13,.035,.606,.68,CLAY); lathe([(0,0),(.006,.008),(.004,.022),(0,.036)],CAND,(15.18,5.13,.68),12); folded(15.47,5.13,.606,.20,.13,1,TOW,0,.035)
    spline([(15.06,6.42,0),(15.06,6.42,.85),(15.10,6.34,.98),(15.18,6.20,.97),(15.20,6.17,.92)],.014,BRASS); cyl(15.06,6.42,.04,0,.012,BRASS); tube([(15.06,6.42,.72),(15.16,6.44,.74)],.006,BRASS)
    with G(X1-.012,5.72,EA):
        box(-.98,.98,0,.45,.42,.80,WAL); flutes(-.98,.98,.45,.42,.80,WAL,.03); box(-1.0,1.0,0,.48,.80,.845,CALA,.004); box(-1.0,1.0,0,.018,.845,.95,CALA,.002); strip([(-.95,.06),(.95,.06)],.41,.006)
        r=.10; ring=[(x,z) for x,z in rrect(-.98,.98,1.06,2.12,r)]; halo(ring,0)
        for s in(-.46,.46): basin(s,.26,.845,.235,.16,.12); tapwall(s,1.02,.17)
        bottle(-.06,.13,.845,.027,.14,AMB); bottle(.02,.16,.845,.022,.10,AMB); branch(0.02,.28,.99,.34,4,31,OLL,.16,.04) if 0 else None; vase('ceramic_vase_04',.82,.20,.845,.75,CERD); folded(-.80,.22,.845,.24,.30,3,TOWC)
        for s in(-.46,.0,.46): ball(s,.16,2.30,.06,1.0,top=DC2)
        folded(-.55,.24,.10,.40,.30,2,TOW); box(-.95,.95,.02,.40,.06,.09,WAL,.004); bin(.35,.22,.09)
    with G(X0+.03,6.98,WE): toilet(); frameart(-.20,.20,1.35,1.95,['#6b6747','#c79a5b'],6)
    with G(15.25,Z0+.012,NO): hungtowel(0,1.30,.50,.62,TOW)
    plant('potted_plant_04',16.80,7.20,0,1.5,1.0) if 0 else None; pot(16.84,7.16,.15,.34,CERD); pach('c',16.84,7.16,.30,2.0,.72)
    rug(15.86,16.42,5.0,6.5,TOW,.03)
    for x,z in((16.05,4.95),(16.05,5.9),(16.05,6.9)): dl(x,z,11,74)
    [wash(15.75,z,(X0,z,1.2),14,62) for z in(4.9,5.6,6.25,7.0)]
if ROOM=='powder':
    X0,X1,Z0,Z1=13.62,14.74,4.42,6.26; ceil(X0,X1,Z0,Z1,slots='e')
    LWP=lime('limewarm','#d9b595'); box(X0,X0+.012,Z0,Z1,0,DC2,LWP); box(X1-.012,X1,Z0,Z1,0,DC2+.2,EMPE); stonewall(X0,X1,Z1-.012,Z1,EMPE); stonewall(X0,13.77,Z0,Z0+.012,LWP); stonewall(14.49,X1,Z0,Z0+.012,LWP); box(13.77,14.49,Z0,Z0+.012,2.31,DC2,LWP)
    with G(X1-.012,5.05,EA):
        n=40; v=[];f=[]
        for i in range(n*6+1): t=i/(n*6)*math.pi; r=.205+.008*abs(math.sin(t*n/2)); v+=[V(-r*math.cos(t),.0+r*1.05*math.sin(t),0),V(-r*math.cos(t),r*1.05*math.sin(t),.74)]
        mesh('col',v,[(i,i+2,i+3,i+1) for i in range(0,len(v)-2,2)],TRAV,True)
        ring=[(.25*math.cos(i/48*math.pi),.18+.23*math.sin(i/48*math.pi)) for i in range(49)]; ring=[(.25,0)]+ring+[(-.25,0)]; slab([(a,b) for a,b in reversed(ring)],[[(.20*math.cos(i/48*2*math.pi),.215+.15*math.sin(i/48*2*math.pi)) for i in range(48)]],.74,.88,TRAV,.006,'top'); lathe([(0,0),(.16,.01),(.205,.075)],TRAV,(0,.215,.79),48).scale=(1,.75,1); cyl(0,.215,.018,.80,.804,BRASS)
        tapwall(0,1.06,.20); halo(circ(0,1.58,.30),0); [ball(s,.15,1.62,.055,1.2,top=DC2) for s in(-.43,.43)]
    with G(14.18,Z1-.012,SO): toilet()
    with G(X0+.012,5.30,WE): hungtowel(.0,1.15,.30,.42,TOW); 
    with G(14.18,Z1-.012,SO): box(-.56,.56,0,.16,1.18,1.21,WAL,.004); strip([(-.54,.03),(.54,.03)],1.175,.005,LEDS); vase('ceramic_vase_02',-.32,.085,1.21,.55,CLAY); cyl(.28,.08,.032,1.21,1.28,CER); lathe([(0,0),(.006,.008),(.004,.022),(0,.036)],CAND,(.28,.08,1.28),12); stack(.02,.08,1.21,1,1.5,2)
    dl(14.15,4.9,16,78); dl(14.15,5.75,16,78); wash(14.2,5.5,(14.2,6.25,1.5),34,66); wash(14.2,5.1,(X0,5.1,1.4),14,70); wash(14.1,5.1,(X1,5.05,1.5),30,66)
if ROOM=='bed1':   # child's room
    X0,X1,Z0,Z1=9.63,12.49,.25,3.25; floorp(OAK,(X0,X1,Z0,Z1)); ceil(X0,X1,Z0,Z1,slots='w'); LW=lime('limeblush','#e9d5bf'); box(X0,X0+.008,Z0,Z1,0,DC2+.2,LW)
    with G(X0+.008,1.42,WE): arch(-.62,.62,0,2.05,0,.010,lime('archc','#bd8a6c'))
    with G(10.16,Z0,NO):
        box(-.50,.50,0,.05,.12,.62,BOU,.0); channels(-.50,.50,.20,1.02,BOU,.20,.09)
        with G(0,.08): bed(.95,CREAMB and SHT,PIL,OCH,cush1(SHT,OCH,CLAYF),base=BOU,thrown=True)
    with G(X0+.018,1.42,WE):
        for y,w in((1.28,.86),(1.62,.62)): box(-w/2,w/2,0,.20,y-.025,y,WAL,.005)
        shelfbooks(-.38,.05,.10,1.28,41); plant('rubber_duck_toy',.20,.10,1.28,1.0,.5); vase('ceramic_vase_01',.33,.10,1.28,.5,CER); stack(-.14,.09,1.62,2,.2,1); plant('potted_plant_04',.16,.10,1.62,.75)
    with G(10.44,Z1,SO): wardrobe(1.60,.58,DC2,3,WHT,hand=True)
    box(10.86,12.30,.27,.80,.715,.745,WALT,.006); box(10.88,10.91,.30,.78,0,.715,WALT,.004); box(11.98,12.28,.30,.78,.08,.715,WHT,.004); [box(11.99,12.27,.776,.786,y,y+.20,WHT,.003) for y in(.09,.30,.51)]
    deskchair(11.42,1.08,math.pi+.35,OCH); shelfbooks(11.98,12.22,.42,.745,44); mushroom(11.06,.44,.745,1.2); stack(11.55,.55,.745,2,.6,3)
    with G(X1,1.75,EA):
        ys=caseN(1.30,.26,0,.86,2,WHT,False); shelfbooks(-.55,-.05,.14,ys[1],45); bin(-.30,.13,ys[0]); bin(.30,.13,ys[0]); plant('Ukulele_01',.42,.16,.86,1.0,0) if 0 else None; stack(.3,.14,ys[1],3,.2,8); vase('ceramic_vase_04',-.45,.13,.86,.9,CLAY); cyl(.35,.14,.085,.86,1.03,OPAL) if 0 else mushroom(.40,.14,.86,1.1)
        frameart(-.62,-.12,1.25,1.95,['#b98a45','#a5532f','#6b6747'],22); frameart(-.02,.48,1.25,1.95,['#33383d','#b98a45'],24)
    lathe([(0,0),(.98,.014),(1.0,.008),(1.0,0)],fabric('rugc','#d8c6ab'),(11.35,1.95,.008),96,'rug').scale=(.78,.78,1)
    cyl(11.95,2.02,.20,.02,.34,CLAYF,64,.06)
    for a in range(7): r_=.10+.17*math.sqrt(a); ball(11.1+r_*math.cos(a*2.4),1.75+r_*math.sin(a*2.4),2.02+.11*(a%3),.05+.012*(a%2),.9,top=DC2)
    sheers('x',0,0,.335,((10.70,.28),(12.12,.32)))
    for x,z in((10.9,2.2),(12.0,2.5),(10.2,2.3)): dl(x,z,12)
    wash(10.6,1.4,(X0,1.42,1.2),22,66); wash(11.7,1.8,(X1,1.8,1.4),16,66)
if ROOM=='bed2':
    X0,X1,Z0,Z1=12.61,15.76,-.5,3.25; floorp(OAK,(X0,X1,Z0,Z1)); ceil(X0,X1,Z0,Z1,slots='w'); box(X0,X0+.008,Z0,Z1,0,DC2+.2,lime('limesage','#b9bca0'))
    with G(X0+.008,1.28,WE):
        flwall(-1.30,1.30,0,1.18,p=.05,d=.02); box(-1.31,1.31,0,.065,1.18,1.205,WAL,.003); strip([(-1.28,.03),(1.28,.03)],1.212,.006)
        with G(0,.05):
            soft_=[putm(soft(.68,.085,.56,.04,SAGE,(0,.02),(20,3,16)),T(s,.045,.88)) for s in(-.35,.35)]
            with G(0,.06): bed(1.4,SHT,PIL,SAGE,[('pillow0',-.34,.17,1.18,.03,PIL),('pillow0',.34,.17,1.18,-.04,PIL),('pillow1',-.32,.34,.98,-.06,SAGE),('pillow1',.33,.35,.95,.07,SAGE),('pillow3',.0,.55,.92,.05,OCH)],base=BOU2,side=1)
        nightst(-1.16,-.80,.46,.38); nightst(.80,1.16,.46,.38); mushroom(-.98,.20,.46,1.25); mushroom(.98,.20,.46,1.25); stack(.90,.24,.46,1,.3,2); stack(-.9,.27,.46,2,.1,7)
        frameart(-.95,-.05,1.42,2.32,['#6b6747','#c79a5b','#2a221d'],31); frameart(.10,.80,1.42,2.32,['#a5532f','#c9b9a2'],33)
    with G(13.66,Z1,SO): wardrobe(2.06,.58,DC2,4)
    box(13.25,15.55,Z0+.02,.06,.715,.75,WALT,.006); [box(x,x+.03,Z0+.04,.04,0,.715,WALT,.004) for x in(13.28,15.49)]; box(14.95,15.47,Z0+.05,.03,.52,.712,WAL,.004)
    deskchair(14.35,.42,math.pi-.3,LEA); mushroom(13.52,-.24,.75,1.4); stack(13.95,-.22,.75,3,.3,4); shelfbooks(14.9,15.35,-.28,.75,51); vase('ceramic_vase_02',14.72,-.30,.75,.8,CERD)
    with G(X1,1.55,EA):
        [box(-.75,.75,0,.22,y-.03,y,WAL,.004) for y in(1.30,1.72)]; [strip([(-.72,.03),(.72,.03)],y-.034,.004,LEDS) for y in(1.30,1.72)]; shelfbooks(-.70,-.15,.11,1.30,52); shelfbooks(.15,.68,.11,1.72,53); vase('ceramic_vase_04',.30,.11,1.30,.8,CLAY); plant('potted_plant_04',-.45,.11,1.72,.9); vase('ceramic_vase_01',.55,.11,1.30,.7,CER); stack(-.10,.11,1.72,2,.1,9)
        plant('Ukulele_01',-.55,.14,.34,1.0,0) if 0 else None; box(-.62,.62,0,.36,.0,.40,BOU2,.05,'bench',4)
    rug(13.3,15.35,.55,2.35,fabric('rugs','#cfc4ab'),.08)
    sheers('x',0,0,-.41,((12.65,.42),(15.20,.50)))
    for x,z in((13.3,2.2),(14.7,2.3),(15.2,1.0),(13.9,.35)): dl(x,z,13)
    wash(13.6,1.3,(X0,1.3,1.9),18,70); wash(14.9,1.6,(X1,1.6,1.4),16,70)
if ROOM=='bed3':   # guests
    X0,X1,Z0,Z1=18.99,22.09,3.37,6.25; floorp(OAK,(X0,X1,Z0,Z1)); ceil(X0,X1,Z0,Z1,slots='s'); box(X0,X1,Z1-.008,Z1,0,DC2+.2,lime('limeclay','#d8a684'))
    with G(20.72,Z1-.008,SO):
        arch(-.92,.92,0,1.62,0,.05,CARA); 
        with G(0,.07): bed(1.4,DUV,SHT,INK,[('pillow0',-.34,.17,1.18,.03,SHT),('pillow0',.34,.17,1.18,-.04,SHT),('pillow1',-.32,.34,.98,-.06,DUV),('pillow1',.33,.35,.95,.07,DUV),('pillow3',.02,.55,.92,.05,INK)],base=CARA)
        nightst(-1.30,-.82,.44,.36); nightst(.80,1.12,.44,.36); ball(-1.05,.20,1.20,.08,1.1,top=DC2); ball(.96,.20,1.20,.08,1.1,top=DC2); stack(-1.05,.20,.44,2,.2,2); vase('ceramic_vase_01',.95,.18,.44,.55,CER)
    with G(X0,5.42,WE): wardrobe(1.62,.56,DC2,3)
    with G(19.72,Z0,NO): halo([(.27*c,y) for c,y in((-1,.10),(1,.10),(1,1.62))]+[(.27*math.cos(a/16*math.pi),1.62+.27*math.sin(a/16*math.pi)) for a in range(1,16)]+[(-.27,1.62)],0,led=False)
    with G(21.0,Z0,NO):
        box(-.70,.85,0,.34,.34,.66,WAL,.006); [box(a+.004,b-.004,.336,.346,.345,.655,WAL,.002) for a,b in((-.70,.075),(.075,.85))]; frameart(-.42,.58,1.05,1.85,['#33383d','#c79a5b','#a5532f'],41); vase('ceramic_vase_04',-.50,.17,.66,1.0,CERD); stack(.45,.17,.66,3,.1,5); plant('potted_plant_04',.68,.17,.66,.9)
    rug(19.75,21.85,3.85,5.35,RUG,.08); sheers('z',0,0,21.99,((3.78,.36),(5.20,.50)))
    for x,z in((19.5,4.0),(20.7,4.3),(21.7,4.6)): dl(x,z,13)
    [wash(x,5.35,(x,6.2,1.6),13,74) for x in(19.9,20.72,21.5)]; wash(20.9,4.3,(20.9,3.38,1.4),20,70); wash(20.0,4.4,(19.0,4.4,1.3),14,74); dl(20.6,5.0,20,80)
if ROOM=='mamad':   # study with a daybed
    X0,X1,Z0,Z1=17.80,21.10,6.54,9.24; floorp(OAK,(X0,X1,Z0,Z1)); ceil(X0,X1,Z0,Z1,slots='w'); DG=lime('limedeep','#8f9078'); [box(*r,0,DC2,DG) for r in((X0,17.90,Z0,Z0+.008),(18.80,X1,Z0,Z0+.008))]; box(17.90,18.80,Z0,Z0+.008,2.16,DC2,DG); box(X0,X1,Z1-.008,Z1,0,DC2,DG)
    with G(X0,7.90,WE):
        ys=caseN(2.60,.32,.0,DC2,6)
        for k in range(3): box(-.45+k*.0-.012+(.0 if k==0 else (.9 if k==1 else 0)),-.45+.012+(.0 if k==0 else (.9 if k==1 else 0)),0,.31,0,DC2,WAL,.001) if k<2 else None
        def cell(r_,c,kind,sd,ob=None):   # one compartment: books and one quiet object, never touching
            x0=(-1.265,-.425,.485)[c]; y=ys[r_]; vz=lambda x: vase(ob[0],x0+x,.17,y,ob[1],ob[2])
            if kind=='A': shelfbooks(x0,x0+.44,.17,y,sd); vz(.64)
            elif kind=='B': vz(.15); shelfbooks(x0+.34,x0+.74,.17,y,sd)
            elif kind=='C': stack(x0+.24,.17,y,3,.08,sd); plant('potted_plant_04',x0+.60,.17,y,1.05,sd)
            elif kind=='D': shelfbooks(x0,x0+.34,.17,y,sd); stack(x0+.60,.17,y,2,.1,sd)
            elif kind=='E': vz(.28); vase('ceramic_vase_01',x0+.56,.15,y,.9,CER)
            else: shelfbooks(x0,x0+.74,.17,y,sd)
        V1,V2,V4='ceramic_vase_01','ceramic_vase_02','ceramic_vase_04'
        for a in((1,0,'D',60),(1,1,'F',61),(1,2,'C',16),(2,0,'B',62,(V4,.85,CLAY)),(2,1,'E',0,(V2,.9,CERD)),(2,2,'F',63),(3,0,'F',64),(3,1,'A',65,(V1,1.1,CER)),(3,2,'D',66),(4,0,'C',17),(4,1,'F',67),(4,2,'B',68,(V2,.85,CER)),(5,0,'A',69,(V1,.9,CLAY)),(5,1,'D',70),(5,2,'F',71)): cell(*a)
        [bin(x,.16,ys[0]) for x in(-.88,0,.88)]
    with G(X1,7.62,EA):   # desk under the window
        box(-.95,.95,0,.66,.715,.75,WALT,.008); box(-.93,-.89,.03,.63,0,.715,WALT,.004); box(.50,.92,.04,.62,.10,.712,WAL,.006); [box(.505,.915,.616,.626,y,y+.195,WAL,.003) for y in(.11,.31,.51)]
        mushroom(-.68,.24,.75,1.5); stack(-.28,.26,.75,2,.2,3); vase('ceramic_vase_01',.62,.20,.75,.7,CERD); box(-.20,.16,.30,.54,.752,.768,plain('alu','#b9b4ac',.3,metal=1),.004)
    deskchair(20.05,7.62,-math.pi/2+.25,LEA)
    with G(19.72,Z1-.008,SO):   # daybed with long bolsters
        box(-1.05,1.05,.02,.90,.10,.24,WAL,.01); o=soft(2.04,.84,.20,.06,BOU,(.012,.008),(36,16,4)); putm(o,T(0,.47,.34)); [putm(soft(.66,.17,.40,.075,BOU,(0,.03),(14,4,9)),T(s,.13,.62)@Matrix.Rotation(-.0,4,'X')) for s in(-.68,0,.68)]
        B=bedding(.95)
        for k,x,m_ in(('pillow2',-.78,CLAYF),('pillow2',.80,OCH),('pillow3',.42,DUV)): o=B[k].copy(); o.data=o.data.copy(); link(o); o.data.materials.clear(); o.data.materials.append(m_); o.matrix_world=Matrix.Translation((x,-.33,.44+(.235 if k=='pillow2' else .15)))@Matrix.Rotation(.1*x,4,'Z')@Matrix.Rotation(1.12,4,'X')
        frameart(-.85,-.10,1.20,2.05,['#a5532f','#c9b9a2','#2a221d'],51); frameart(.05,.80,1.20,2.05,['#c79a5b','#33383d'],53)
    rug(18.55,20.35,6.95,8.25,fabric('rugm','#b9a284'),.06); cyl(19.0,7.55,.21,.30,.33,EMPE,64,.006); cyl(19.0,7.55,.02,.02,.30,BRASS); cyl(19.0,7.55,.15,.024,.036,BRASS); inst('tea_set_01','tea_set_01_cup_small_01',18.95,7.5,.33,.5,1)
    with G(20.0,Z0+.008,NO): frameart(-.45,.45,1.15,1.95,['#6b6747','#c79a5b','#a5532f'],55)
    ball(19.6,7.8,2.20,.15,.6,top=DC2)
    for x,z in((18.8,7.3),(20.3,7.1),(19.6,8.4)): dl(x,z,12)
    wash(19.7,8.3,(19.7,9.2,1.5),18,74); [wash(18.9,z,(X0+.1,z,1.3),11,66) for z in(7.3,8.5)]; wash(20.0,7.3,(20.0,6.55,1.5),14,66)
