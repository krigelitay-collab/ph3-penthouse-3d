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
TRW=stone('trw',('#b9a387','#c8b497','#d8c7ad'),('#9a8263','#e6d9c3'),tile=(1.2,2.8,'xz'),rough=(.30,.46),scale=1.5,grout='#8d7d66',vmix=(.45,.4)); TRZ=stone('trz',('#b9a387','#c8b497','#d8c7ad'),('#9a8263','#e6d9c3'),tile=(1.2,2.8,'yz'),rough=(.30,.46),scale=1.5,grout='#8d7d66',vmix=(.45,.4))
def cl(x0,x1,z0,z1,m=.44,y=None,tray=True):   # bedroom ceiling: cornice on the walls, lit tray in the middle
    y=y or DC2; a,b,c,d=x0+m,x1-m,z0+m,z1-m
    slab(rect(x0,x1,z0,z1),[list(reversed(rect(a,b,c,d)))] if tray else [],y,y+.03,CEIL,0,'ceil2'); crown(rect(x0,x1,z0,z1),y)
    if tray: traymould(a,b,c,d,y); strip([(a-.05,c-.05),(b+.05,c-.05),(b+.05,d+.05),(a-.05,d+.05)],y+.06,cyc=True)
def W(side,a,b,c,**k): k.setdefault('top',DC2); k.setdefault('rail',False); wall_(side,a,b,c,**k)
def wjoin(w,d,h,n,mat,pulls=True,fill=True):   # built-in wardrobe with framed doors, centred on x
    box(-w/2,w/2,0,d-.019,0,h,mat); [(box(s*w/2-.012,s*w/2+.012,0,d+.001,0,h,mat,.002),None) for s in(-1,1)]; e=w/n; [shk(-w/2+i*e,-w/2+(i+1)*e,.145,h-.17,d,mat,.070,pull='R' if i%2==0 else 'L') for i in range(n)]; box(-w/2,w/2,d-.03,d,h-.17,h,mat); skirt(-w/2,w/2,mat,d-.014)
def khead(w,h,mat,d=.10):   # tall headboard with a border of its own stuff
    putm(soft(w,d,h-.18,.040,mat,(0,.012),(40,4,20)),T(0,d/2,(h+.18)/2)); putm(soft(w-.22,.05,h-.18-.22,.022,mat,(0,.014),(36,2,18)),T(0,d+.006,(h+.18)/2))
def ntab(x,w=.46,h=.56,d=.38,mat=None):   # night table with a drawer and turned legs
    box(x-w/2,x+w/2,.01,d,h-.19,h-.02,mat or WALT,.004); box(x-w/2-.012,x+w/2+.012,0,d+.012,h-.02,h,mat or WALT,.006); frm(x-w/2+.03,x+w/2-.03,h-.165,h-.045,mat or WALT,d,.45); knob(x,h-.105,d); [turned(x+a*(w/2-.03),z,h-.19,.020,mat or WALT) for a in(-1,1) for z in(.045,d-.035)]
def dresser(w,h=.82,d=.44,n=3,mat=None,top=None):
    mat=mat or WALT; box(-w/2,w/2,0,d,.12,h-.03,mat,.004); box(-w/2-.015,w/2+.015,0,d+.015,h-.03,h,top or mat,.006); e=w/n
    for i in range(n):
        for a,b in((.14,.14+(h-.17)*.52),(.14+(h-.17)*.52,h-.04)): shk(-w/2+i*e,-w/2+(i+1)*e,a,b,d+.012,mat,.032); [knob(-w/2+(i+q)*e,(a+b)/2,d+.012) for q in(.3,.7)]
    [turned(s*(w/2-.05),z,.12,.030,mat) for s in(-1,1) for z in(.06,d-.05)]
def swin(wall,a,b,inner,zone,drapes=True):   # sheer and lined drape on each side of a window
    for k,(u,l) in enumerate(zone): (curtain(u,inner,l,'x',DRP,y1=DC2+.02,seed=k+3,amp=.045,p=.13) if wall=='x' else curtain(inner,u,l,'z',DRP,y1=DC2+.02,seed=k+5,amp=.045,p=.13))
def rod(wall,a,b,inner,y=2.64):
    p=[(a,inner,y),(b,inner,y)] if wall=='x' else [(inner,a,y),(inner,b,y)]; tube(p,.012,BRASS); [lathe([(0,-.022)]+[(.022*math.sin(t),-.022*math.cos(t)) for t in [i/12*math.pi for i in range(1,12)]]+[(0,.022)],BRASS,q,24) for q in p]
def marblewall(x0,x1,z0,z1,y1=1.18,cap=True):   # wainscot of marble slabs along a wall box
    mat=TRW if x1-x0>z1-z0 else TRZ; box(x0,x1,z0,z1,0,y1,mat,name='clad')
def bpanel(w,y0,y1,n=1):   # painted frames above the marble
    e=(w-.14)/n; [frm(-w/2+.10+i*e,-w/2+.04+(i+1)*e,y0,y1,PNT,0.) for i in range(n)]
def vanity(w,n,h=.84,d=.50,mat=None):   # furniture-like washstand under a marble top, local frame
    mat=mat or PNTD; box(-w/2,w/2,0,d-.03,.16,h-.04,mat,.003); box(-w/2-.02,w/2+.02,0,d+.015,h-.04,h,CALA,.007); box(-w/2-.02,w/2+.02,0,.018,h,h+.11,CALA,.002); e=w/n
    for i in range(n): a=-w/2+i*e; shk(a,a+e/2,.18,h-.05,d-.01,mat,.045,pull='r'); shk(a+e/2,a+e,.18,h-.05,d-.01,mat,.045,pull='l'); s=a+e/2; basin(s,.27,h,.205,.150,.085); tapb(s,.075,h)
    [turned(s*(w/2-.045),z,.16,.032,mat) for s in(-1,1) for z in(.06,d-.07)]
def tapb(x,z,y):   # three-hole tap on the slab
    for q in(-.11,.11): lathe([(.022,0),(.022,.006),(.012,.012),(.011,.05),(.016,.055),(.016,.062)],BRASS,(x+q,z,y),28); tube([(x+q-.030,z,y+.066),(x+q+.030,z,y+.066)],.0055,BRASS); tube([(x+q,z-.030,y+.066),(x+q,z+.030,y+.066)],.0055,BRASS)
    lathe([(.024,0),(.024,.006),(.014,.014),(.013,.05)],BRASS,(x,z,y),28); spline([(x,z,y+.04),(x,z,y+.19),(x,z+.06,y+.26),(x,z+.135,y+.22),(x,z+.140,y+.17)],.0105,BRASS)
def rainset(x,y0=.98):   # exposed thermostatic shower on the wall at z 0
    tube([(x-.16,.055,1.08),(x+.16,.055,1.08)],.016,BRASS); [(tube([(x+q,0,1.08),(x+q,.055,1.08)],.014,BRASS),cyl(x+q*1.55,.055,.022,1.058,1.102,BRASS) if 0 else None) for q in(-.10,.10)]; [putm(lathe([(0,0),(.024,0),(.027,.01),(.022,.045),(0,.05)],BRASS,(0,0,0),28),T(x+q,.055,1.08)@Matrix.Rotation(s*math.pi/2,4,'Y')) for q,s in((-.16,-1),(.16,1))]
    spline([(x,.055,1.09),(x,.055,1.9),(x,.075,2.14),(x,.19,2.24),(x,.32,2.20),(x,.335,2.15)],.0105,BRASS); lathe([(.016,.05),(.022,.035),(.10,.012),(.105,0),(0,0)],BRASS,(x,.335,2.09),56); cyl(x+.14,.085,.010,1.10,1.28,BRASS); lathe([(.034,0),(.036,.008),(.012,.03)],BRASS,(x+.14,.105,1.28),28); spline([(x+.14,.085,1.10),(x+.18,.10,.74),(x+.06,.09,.66),(x+.01,.06,1.05)],.0055,BRASS)
def glasspane(x0,x1,z0,z1,y1=2.06):
    m=glass('scrn',(.95,.975,.97,1),.0,.8); box(x0,x1,z0,z1,.02,y1,m); hx=x1-x0>z1-z0; e=.007
    for c in((x0-e,x1+e,z0-e,z1+e,y1,y1+.02),(x0-e,x1+e,z0-e,z1+e,0,.02)): box(*c,BRASS,.001)
    for q in(0,1): box(*((x0-e if q==0 else x1-.012,x0+.012 if q==0 else x1+e,z0-e,z1+e) if hx else (x0-e,x1+e,z0-e if q==0 else z1-.012,z0+.012 if q==0 else z1+e)),0,y1+.02,BRASS,.001)
def tub(cx,cz,a,b):   # freestanding bath, a along x
    v=[];f=[]; prof=[(.70,.10),(.80,.12),(.92,.26),(.985,.48),(1.0,.57),(1.03,.59),(1.03,.605),(1.0,.612),(.965,.600),(.94,.56),(.89,.40),(.82,.22),(.72,.17),(.0,.165)]; n=96
    for r,y in prof:
        for x,z in ell(cx,cz,a*(r if r else .001),b*(r if r else .001),n,2.35): v.append(V(x,z,y))
    for j in range(len(prof)-1):
        for i in range(n): f.append((j*n+i,(j+1)*n+i,(j+1)*n+(i+1)%n,j*n+(i+1)%n))
    o=mesh('tub',v,f,plain('tubw','#f5f1ea',.14,coat=.5),True); o.data.set_sharp_from_angle(angle=.9)
    slab(ell(cx,cz,a*.80,b*.80,72,2.35),[],0,.10,BRASS,.006,'plinth'); _w,N,L,p=newmat('water'); p.inputs['Base Color'].default_value=(.82,.93,.92,1); p.inputs['Roughness'].default_value=.02; p.inputs['Transmission Weight'].default_value=.85; p.inputs['IOR'].default_value=1.33
    mesh('waters',[V(x,z,.48) for x,z in ell(cx,cz,a*.915,b*.915,n,2.35)],[tuple(range(n))],_w)
def mframe(cx,w,y0,y1): framed(cx-w/2,cx+w/2,y0,y1,'mirror',w=.7)
# ------------------------------------------------------- the parents' suite: bedroom and dressing room see each other through the opening
if ROOM in('master','dress'):
    X0,X1,Z0,Z1=18.94,22.09,-.5,3.25; cl(X0,X1,Z0,Z1); slab(rect(15.88,18.90,2.21,3.25),[],DC2,DC2+.03,CEIL,0); crown(rect(15.88,18.88,2.21,3.25),DC2)
    box(18.82,18.94,2.21,3.25,2.34,DC2+.2,PNT)
    with G(18.94,2.73,WE): casing(-.52,.52,2.34,0.,PNT,.9)
    W('W',Z0,2.21,X0,n=3); W('E',Z0,1.72,X1,n=3); W('E',2.68,Z1,X1,n=1); W('S',X0,19.667,Z1,n=1); W('S',21.333,X1,Z1,n=1); W('N',X0,19.10,Z0,n=1); W('N',21.12,X1,Z0,n=1); W('N',15.88,17.867,2.21); W('S',15.88,16.715,Z1,n=1); W('S',17.685,18.82,Z1); W('W',2.21,Z1,15.88,n=1); over('S',16.8,17.6,Z1,top=DC2); over('N',17.95,18.70,2.21,top=DC2); over('S',19.75,21.25,Z1,2.35,top=DC2); over('N',19.75,21.25,3.37,2.35,top=DC2)
    with G(19.0,.855,WE):
        khead(1.90,1.46,VELC)
        with G(0,.13): bed(1.6,DUV,SHT,SAGE,cush2(SHT,PIL,VELB),base=VELC,side=1)
        ntab(-1.13,.38); ntab(1.13,.38); tlamp(-1.13,.19,.56,.92,CERD); tlamp(1.13,.19,.56,.92,CERD); stack(1.10,.30,.56,1,.3,3) if 0 else None
    rug(19.35,21.75,-.32,2.25,RUG,.03); slab(rrect(19.27,21.83,-.40,2.33,.03),[],.006,.016,fabric('rugb','#7f8f7c'),.003,'rug')
    with G(X1-.012,.60,EA): console(1.44,.28,.80,shelf=False); framed(-.42,.42,1.16,2.16,'mirror',arch_=True); tlamp(-.54,.14,.80,.84,CERD); vase('ceramic_vase_02',.54,.14,.80,.9,CER); branch(.54,.14,1.01,.36,6,41,OLL,.17,.045); stack(.16,.14,.80,2,.1,6)
    rod('x',19.0,21.25,-.40); swin('x',0,0,-.40,((18.99,.36),(20.94,.42))); chand(20.51,1.38,2.18,.38,6,H-.02,1.0)
    with G(16.35,Z1,SO): framed(-.28,.28,1.15,2.05,'art',w=.72,cols=['#a5532f','#c79a5b'],seed=14) if 0 else None
    with G(15.88,2.73,WE): console(.62,.26,.80,shelf=False); framed(-.22,.22,1.12,2.0,'art',w=.72,cols=['#33383d','#c9b9a2','#c79a5b'],seed=14); vase('ceramic_vase_04',0,.13,.80,.9,CERD)
    for x,z in((16.9,2.73),(18.1,2.73),(19.25,2.9),(21.8,2.9),(21.85,-.2)): dl(x,z,13)
    wash(21.2,.6,(22.05,.6,1.5),16,62); wash(20.0,.85,(18.98,.85,1.5),14,70)
    # the dressing room, where bedroom 3 used to be
    A0,A1,B0,B1=18.99,22.09,3.37,6.25; cl(A0,A1,B0,B1,.62); W('N',A0,19.667,B0,n=1); W('N',21.333,A1,B0,n=1); W('E',B0,3.98,A1,n=1); W('E',5.36,5.70,A1,n=1)
    GW=WAL; WAL=PNTC
    with G(20.54,B1,SO): glassrobe(3.10,.56,DC2-.12,4); box(-1.55,1.55,0,.57,DC2-.12,DC2,PNTC); crown([(-1.55,.57),(1.55,.57)],DC2,False,.9,PNTC)
    with G(A0,4.78,WE): glassrobe(1.80,.54,DC2-.12,2,seed=4); box(-.90,.90,0,.55,DC2-.12,DC2,PNTC); crown([(-.90,.55),(.90,.55)],DC2,False,.9,PNTC); box(-.93,-.90,0,.55,0,DC2,PNTC)
    WAL=GW
    with G(A1,4.66,EA):   # dressing table under the window
        box(-.86,.86,0,.44,.70,.745,CALA,.006); [box(a,b,.02,.42,.52,.70,PNTC) for a,b in((-.84,-.30),(.30,.84))]; box(-.30,.30,.02,.40,.62,.70,PNTC); [shk(a,b,.53,.69,.43,PNTC,.03,pull='h') for a,b in((-.84,-.30),(.30,.84))]; [turned(s*q,z,.52,.026,PNTC) for s in(-1,1) for q in(.80,.34) for z in(.05,.38)]
        tlamp(-.66,.18,.745,.72,CERD); tlamp(.66,.18,.745,.72,CERD) ; lathe([(.07,0),(.07,.008),(.012,.02),(.010,.14)],BRASS,(.12,.20,.745),32); o=lathe([(0,0),(.115,0),(.120,.008),(.115,.014),(0,.014)],BRASS,(0,0,0),48); o.matrix_world=T(.12,.20,1.0)@Matrix.Rotation(1.35,4,'X'); o=lathe([(0,0),(.108,0)],MIR,(0,0,0),48); o.matrix_world=T(.12,.217,1.0)@Matrix.Rotation(1.35,4,'X')
        bottle(-.20,.14,.745,.022,.10,AMB,False); bottle(-.13,.19,.745,.018,.075,plain('perf','#c9a46a',.08,coat=.6),False); bottle(-.27,.20,.745,.026,.08,CER,False)
    drum(21.20,4.66,.20,.38,VELB); rod('z',4.0,5.36,21.99); [curtain(21.99,u,.24,'z',DRP,y1=DC2+.02,seed=7+k,amp=.03,p=.11) for k,u in enumerate((3.84,5.28))]
    drum(20.12,4.98,.34,.36,VELG); rug(19.62,21.5,3.62,5.55,fabric('rugd','#d3c9b9'),.03); chand(20.50,4.66,2.22,.30,6,H-.02,.85,.9)
    for x,z in((19.9,3.68),(21.2,3.68),(19.85,5.35),(21.5,5.4)): dl(x,z,13)
    for x in(19.4,20.2,21.0,21.7): wash(x,5.0,(x,5.75,1.2),8,60)
if ROOM=='mbath':
    X0,X1,Z0,Z1=15.88,18.82,-.5,2.09; cl(X0,X1,Z0,Z1,.50)
    SX,SZ=16.96,.98   # walk-in shower in the north-west corner
    box(X0,SX,Z0,Z0+.014,0,DC2,TRW); box(X0,X0+.014,Z0,SZ,0,DC2,TRZ); box(SX,17.60,Z0,Z0+.02,0,1.18,TRW); box(17.60,18.52,Z0,Z0+.02,0,1.18,TRW); box(18.52,X1,Z0,Z0+.02,0,1.18,TRW); box(X0,X0+.02,SZ,Z1,0,1.18,TRZ); box(X0,17.85,Z1-.02,Z1,0,1.18,TRW); box(18.80,X1,Z1-.02,Z1,0,1.18,TRW); box(X1-.02,X1,Z0,Z1,0,1.18,TRZ)
    for side,a,b,c in(('N',SX,X1,Z0),('S',X0,17.85,Z1),('W',SZ,Z1,X0),('E',Z0,Z1,X1)):
        with G(*(((a+b)/2,c) if side in 'NS' else (c,(a+b)/2)),{'N':NO,'S':SO,'W':WE,'E':EA}[side]): w_=(b-a)/2; sweep([(-w_,1.18),(w_,1.18)],[(-.004,.0),(-.004,.030),(.012,.040),(.030,.036),(.040,.020),(.040,0)],CALA,False,WALLF); skirt(-w_,w_,CALA,.018)
    with G((X0+17.85)/2,Z1,SO): bpanel(1.9,1.34,DC2-.24,2)
    with G(X0,(SZ+Z1)/2,WE): bpanel(1.0,1.34,DC2-.24)
    with G(18.06,Z0,NO): wincase(-.46,.46,1.50,2.40)
    glasspane(SX-.005,SX+.005,Z0+.014,.30); glasspane(X0+.014,SX,SZ-.005,SZ+.005); box(X0,SX+.02,SZ-.02,SZ+.02,0,.03,CALA,.003); box(SX-.02,SX+.02,Z0,SZ,0,.03,CALA,.003)
    with G(X0+.014,.20,WE): rainset(0)
    box(X0+.014,X0+.05,.62,.62,0,0,CALA) if 0 else None; 
    with G(16.42,Z0+.014,NO): box(-.30,.30,0,.10,1.14,1.165,CALA,.004); bottle(-.18,.05,1.165,.025,.14,AMB); bottle(-.10,.05,1.165,.022,.11,CER); bottle(.15,.05,1.165,.025,.15,AMB)
    tub(16.86,1.56,.80,.38); 
    with G(16.86,Z1,SO):   # bath filler on the floor behind the rim
        [cyl(s,.085,.014,0,.74,BRASS) for s in(-.07,.07)]; tube([(-.11,.085,.74),(.11,.085,.74)],.015,BRASS); spline([(0,.085,.75),(0,.085,.90),(0,.15,.95),(0,.235,.90),(0,.24,.82)],.012,BRASS); [putm(lathe([(0,0),(.022,0),(.026,.012),(.018,.03)],BRASS,(0,0,0),24),T(s*.11,.085,.74)@Matrix.Rotation(s*math.pi/2,4,'Y')) for s in(-1,1)]
    box(16.30,16.50,1.20,1.92,.612,.632,WALT,.004); cyl(16.40,1.40,.032,.632,.70,CER); lathe([(0,0),(.006,.008),(.004,.022),(0,.036)],CAND,(16.40,1.40,.70),12); folded(16.40,1.70,.632,.16,.22,1,TOW,0,.035)
    with G(X1-.02,.52,EA):
        vanity(1.62,2); [(mframe(s,.52,1.12,2.10),) for s in(-.405,.405)]; [sconce(s,1.62) for s in(-.80,0,.80)]; bottle(0,.14,.84,.025,.13,AMB); vase('ceramic_vase_01',0,.33,.84,.5,CERD); folded(-.70,.34,.84,.16,.20,3,TOW)
    with G(17.45,Z0+.02,NO): toilet()
    drum(18.30,1.72,.16,.34,VELC) if 0 else None; pot(18.52,1.78,.14,.30,CERD); pach('c',18.52,1.78,.27,1.2,.62); rug(17.62,18.16,.02,.90,TOW,.03)
    chand(17.45,.80,2.24,.26,5,H-.02,.9,.85)
    for x,z in((16.42,.30),(17.5,-.2),(18.5,-.2),(17.6,1.80),(16.3,1.80)): dl(x,z,20,78)
    wash(16.5,.3,(X0,.2,1.3),26,62); [wash(18.0,z,(X1,z,1.2),12,60) for z in(.1,.9)]; wash(16.9,1.3,(16.9,Z1,1.6),16,70)
if ROOM=='bed2':
    X0,X1,Z0,Z1=12.61,15.76,-.5,3.25; cl(X0,X1,Z0,Z1); SG=plain('paints','#a9b5a6',.45,bump=(70,.05,.0006))
    W('W',Z0,2.66,X0,n=3,mat=SG); W('E',Z0,Z1,X1,n=4,mat=SG); W('N',X0,12.74,Z0,n=1,mat=SG); W('N',15.46,X1,Z0,n=1,mat=SG); W('S',15.72,X1,Z1,n=1,mat=SG) if 0 else None; W('S',14.69,14.73,Z1,n=1,mat=SG) if 0 else None
    over('S',14.82,15.62,Z1,mat=SG,top=DC2); W('N',X0,X1,Z0,n=1,mat=SG,top=.45,base=False,tiers=())
    with G(X0+.06,1.25,WE):
        khead(1.66,1.34,VELB)
        with G(0,.13): bed(1.4,SHT,PIL,SAGE,[('pillow0',-.34,.17,1.18,.03,SHT),('pillow0',.34,.17,1.18,-.04,SHT),('pillow1',-.32,.34,.98,-.06,PIL),('pillow1',.33,.35,.95,.07,PIL),('pillow3',.0,.55,.92,.05,VELG)],base=VELB,side=1)
        ntab(-1.10,.42); ntab(1.10,.42); tlamp(-1.10,.19,.56,.88,CER); tlamp(1.10,.19,.56,.88,CER)
    with G(13.66,Z1,SO): wjoin(2.06,.58,DC2,4,PNTC)
    box(13.93,15.69,Z0+.10,.10,.715,.75,WALT,.008); box(13.97,15.65,Z0+.12,.08,.60,.715,WALT,.003); [turned(x,z,.60,.026,WALT) for x in(14.01,15.61) for z in(-.35,.04)]
    with G(14.81,.08,NO): [(shk(-.81+i*.54,-.27+i*.54,.61,.71,.012,WALT,.025),knob(-.54+i*.54,.66,.012)) for i in range(3)]
    lchair(15.18,.40,math.pi+.22,VELG); tlamp(14.16,-.20,.75,.86,CERD); stack(14.60,-.18,.75,3,.3,4); vase('ceramic_vase_02',15.46,-.24,.75,.9,CER); branch(15.46,-.24,.96,.36,6,61,OLL,.20,.045)
    with G(X1,1.72,EA):   # low bookcase with pictures above
        box(-.85,.85,0,.28,0,.06,PNTC); ys=caseN(1.70,.28,.06,.86,2,PNTC,False); box(-.87,.87,0,.30,.86,.89,WALT,.005); shelfbooks(-.78,-.20,.16,ys[1],52); shelfbooks(.15,.76,.16,ys[0],53); stack(.45,.16,ys[1],3,.1,9); shelfbooks(-.78,-.35,.16,ys[0],55); vase('ceramic_vase_04',0,.16,ys[1],.8,CERD); plant('potted_plant_04',-.62,.16,.89,1.0); tlamp(.60,.16,.89,.72,CERD)
        framed(-.62,-.08,1.30,2.06,'art',w=.72,cols=['#6b6747','#c79a5b','#2a221d'],seed=31); framed(.08,.62,1.30,2.06,'art',w=.72,cols=['#a5532f','#c9b9a2'],seed=33)
    rug(13.35,15.30,.38,2.45,RUG,.03); slab(rrect(13.28,15.37,.31,2.52,.03),[],.006,.016,fabric('rugb','#5f7468'),.003,'rug')
    rod('x',12.70,15.68,-.41); swin('x',0,0,-.41,((12.66,.42),(15.28,.42))); chand(14.18,1.38,2.20,.34,6,H-.02,.9,.95)
    for x,z in((13.0,2.9),(15.4,2.9),(12.95,-.2),(15.5,-.2)): dl(x,z,13)
    wash(14.9,1.5,(X1,1.5,1.6),14,70); wash(13.7,1.1,(X0,1.1,1.6),12,70)
if ROOM=='msuite':   # the safe room as a small suite; nothing is cut into the concrete
    X0,X1,Z0,Z1=17.80,21.10,6.54,9.24; cl(X0,X1,Z0,Z1); BL=plain('paintb','#8fa0a3',.45,bump=(70,.05,.0006)); BX=plain('paintbx','#8fa0a3',.45)
    W('W',Z0,Z1,X0,n=3,mat=BL); W('S',X0,X1,Z1,n=4,mat=BL); W('E',Z0,7.10,X1,n=1,mat=BL); W('E',8.0,Z1,X1,n=1,mat=BL); W('N',18.833,20.04,Z0,n=1,mat=BL); over('N',17.95,18.75,Z0,2.1,mat=BL,top=DC2); W('N',X0,17.867,Z0,n=1,mat=BL,tiers=()); box(17.3,21.4,8.36,9.5,H,H+.3,CEIL); box(X1-.012,X1,7.10,8.0,0,.90,BL); box(X1-.012,X1,7.10,8.0,2.1,DC2,BL)
    with G(X1,7.55,EA): wincase(-.35,.35,.90,2.10)
    with G(X0+.06,8.22,WE):
        khead(1.60,1.34,VELC)
        with G(0,.13): bed(1.4,DUV,SHT,INK,[('pillow0',-.34,.17,1.18,.03,SHT),('pillow0',.34,.17,1.18,-.04,SHT),('pillow1',-.32,.34,.98,-.06,DUV),('pillow1',.33,.35,.95,.07,DUV),('pillow3',.02,.55,.92,.05,VELB)],base=VELC)
        ntab(-.97,.32); tlamp(-.97,.19,.56,.80,CERD); sconce(.90,1.34) if 0 else None
    with G(20.56,Z0,NO): wjoin(1.04,.56,DC2,2,PNTC)
    with G(19.45,Z0,NO): framed(-.31,.31,.24,2.02,'mirror',arch_=True)
    with G(20.04,6.83,EA): frm(-.20,.20,.24,DC2-.25,PNTC,.014)
    with G(X1,8.62,EA): dresser(1.10,.80,.40,2); framed(-.30,.30,1.12,2.0,'mirror',arch_=True); tlamp(-.38,.20,.80,.74,CER); vase('ceramic_vase_02',.36,.20,.80,.85,CERD); branch(.36,.20,1.0,.32,6,71,OLL,.17,.045)
    club(20.55,7.66,-math.pi/2+.5,VELG,s=.90) if 0 else None
    with G(18.95,Z1,SO): framed(-.34,.34,1.22,2.06,'art',w=.72,cols=['#33383d','#c9b9a2','#c79a5b'],seed=55)
    with G(20.30,Z1,SO): framed(-.34,.34,1.22,2.06,'art',w=.72,cols=['#6b6747','#c79a5b'],seed=57)
    rug(18.30,20.55,6.98,9.05,fabric('rugm','#c3b8a2'),.03); chand(19.45,7.89,2.22,.32,6,H-.02,.9,.9); [curtain(21.0,u,.26,'z',DRP,y1=DC2+.02,seed=9+k,amp=.03,p=.11) for k,u in enumerate((6.86+.24,7.92))]; rod('z',7.04,8.24,21.0)
    for x,z in((18.3,6.95),(20.8,7.0),(20.8,8.9),(18.2,9.0)): dl(x,z,13)
    wash(19.4,7.9,(X0,8.2,1.6),12,72); wash(19.6,8.0,(19.6,Z1,1.6),14,72)
if ROOM=='sshower':   # the shower room beside the safe room
    X0,X1,Z0,Z1=15.86,17.09,4.42,7.41; cl(X0,X1,Z0,Z1,.30); SZ=6.36
    box(X0,X1,Z1-.014,Z1,0,DC2,TRW); box(X0,X0+.014,SZ,Z1,0,DC2,TRZ); box(X1-.014,X1,SZ,Z1,0,DC2,TRZ); box(X0,X0+.02,Z0,SZ,0,1.18,TRZ); box(X1-.02,X1,5.40,SZ,0,1.18,TRZ); box(X0,X1,Z0,Z0+.02,0,1.18,TRW)
    for side,a,b,c in(('W',Z0,SZ,X0),('E',5.40,SZ,X1),('N',X0,X1,Z0)):
        with G(*(((a+b)/2,c) if side in 'NS' else (c,(a+b)/2)),{'N':NO,'S':SO,'W':WE,'E':EA}[side]): w_=(b-a)/2; sweep([(-w_,1.18),(w_,1.18)],[(-.004,.0),(-.004,.030),(.012,.040),(.030,.036),(.040,.020),(.040,0)],CALA,False,WALLF); skirt(-w_,w_,CALA,.018)
    with G((X0+X1)/2,Z0,NO): bpanel(1.2,1.34,DC2-.24); framed(-.26,.26,1.46,2.14,'art',w=.72,cols=['#6b6747','#c79a5b'],seed=6); hungtowel(0,1.06,.46,.50,TOW,z=.09)
    glasspane(X0+.014,16.52,SZ-.005,SZ+.005); box(X0,X1,SZ-.03,SZ+.03,0,.03,CALA,.003)
    with G(16.48,Z1-.014,SO): rainset(0); 
    with G(X0+.014,6.90,WE): box(-.24,.24,0,.10,1.14,1.165,CALA,.004); bottle(-.14,.05,1.165,.025,.14,AMB); bottle(-.06,.05,1.165,.022,.11,CER); bottle(.12,.05,1.165,.025,.15,AMB)
    with G(X0+.02,4.98,WE): vanity(.80,1,d=.44); mframe(0,.54,1.14,2.10); [sconce(s*.40,1.62,.9) for s in(-1,1)]; bottle(.30,.12,.84,.022,.12,AMB); vase('ceramic_vase_01',-.31,.14,.84,.45,CERD)
    with G(X0+.02,5.92,WE): toilet(); framed(-.18,.18,1.44,1.98,'art',w=.72,cols=['#33383d','#c9b9a2'],seed=9)
    with G(X1-.02,5.92,EA): hungtowel(0,1.42,.40,.52,TOWC,z=.08)
    school(16.48,5.30,2.28,H-.02,.10)
    for x,z in((16.48,6.90),(16.48,4.75),(16.48,6.05)): dl(x,z,20,78)
    wash(16.5,6.6,(16.48,Z1,1.3),24,64); wash(16.75,5.0,(X0,5.0,1.4),12,66); wash(16.2,5.8,(X1,5.9,1.3),12,66)
if ROOM=='gshower':   # shower room for the other bedroom and for guests
    X0,X1,Z0,Z1=13.10,14.74,4.42,6.26; cl(X0,X1,Z0,Z1,.36); SX,SZ=14.04,5.34
    box(X0,X0+.014,SZ,Z1,0,DC2,TRZ); box(X0,SX,Z1-.014,Z1,0,DC2,TRW); box(SX,X1,Z1-.02,Z1,0,1.18,TRW); box(X1-.02,X1,Z0,Z1,0,1.18,TRZ); box(X0,X0+.02,Z0,SZ,0,1.18,TRZ); box(X0,13.72,Z0,Z0+.02,0,1.18,TRW); box(14.54,X1,Z0,Z0+.02,0,1.18,TRW)
    for side,a,b,c in(('W',Z0,SZ,X0),('E',Z0,Z1,X1),('N',X0,13.72,Z0),('S',SX,X1,Z1)):
        with G(*(((a+b)/2,c) if side in 'NS' else (c,(a+b)/2)),{'N':NO,'S':SO,'W':WE,'E':EA}[side]): w_=(b-a)/2; sweep([(-w_,1.18),(w_,1.18)],[(-.004,.0),(-.004,.030),(.012,.040),(.030,.036),(.040,.020),(.040,0)],CALA,False,WALLF); skirt(-w_,w_,CALA,.018)
    with G(X1,5.34,EA): bpanel(1.8,1.34,DC2-.24,2); hungtowel(-.42,1.02,.44,.50,TOW,z=.09); framed(.20,.62,1.50,2.10,'art',w=.72,cols=['#6b6747','#c79a5b'],seed=6); framed(-.62,-.20,1.50,2.10,'art',w=.72,cols=['#33383d','#c9b9a2'],seed=9)
    glasspane(X0+.014,13.58,SZ-.005,SZ+.005); glasspane(SX-.005,SX+.005,SZ,Z1-.014); box(X0,SX+.03,SZ-.03,SZ+.03,0,.03,CALA,.003); box(SX-.03,SX+.03,SZ,Z1,0,.03,CALA,.003)
    with G(13.56,Z1-.014,SO): rainset(0)
    with G(X0+.014,5.80,WE): box(-.22,.22,0,.10,1.14,1.165,CALA,.004); bottle(-.12,.05,1.165,.025,.14,AMB); bottle(.10,.05,1.165,.022,.11,CER)
    with G(X0+.02,4.86,WE): vanity(.72,1,d=.42); mframe(0,.50,1.14,2.10); [sconce(s*.36,1.62,.9) for s in(-1,1)]; bottle(.27,.12,.84,.022,.12,AMB); vase('ceramic_vase_01',-.28,.14,.84,.42,CERD)
    with G(14.41,Z1-.02,SO): toilet(); box(-.30,.30,0,.14,1.22,1.245,CALA,.004); vase('ceramic_vase_02',-.16,.075,1.245,.55,CERD); cyl(.14,.07,.03,1.245,1.31,CER); lathe([(0,0),(.006,.008),(.004,.022),(0,.036)],CAND,(.14,.07,1.31),12)
    school(14.12,4.98,2.28,H-.02,.10)
    for x,z in((13.56,5.82),(14.35,5.75),(14.2,4.7)): dl(x,z,20,78)
    wash(13.56,5.6,(13.56,Z1,1.3),22,64); wash(13.9,4.9,(X0,4.9,1.4),12,66); wash(14.1,5.3,(X1,5.3,1.5),12,70)
