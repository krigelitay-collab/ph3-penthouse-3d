# Modern classic vocabulary: mouldings, panelling, doors, lamps, chairs. Runs inside scene.py right after the materials.
MIR=plain('mirror','#e9e7e2',.02,metal=1); PORC=plain('porc','#f4f0e8',.09,coat=.6)
PNT=plain('paint','#f0e8db',.42,bump=(70,.05,.0006)); PNTC=plain('paintc','#e7decd',.38,bump=(70,.05,.0006)); PNTD=plain('paintd','#4b5b52',.36,bump=(70,.05,.0006)); INKP=plain('inkp','#27333a',.30,coat=.2); ENAM=plain('enam','#22302f',.16,coat=.6)
VELG=velvet('velg','#60735f',.8); VELB=velvet('velb','#2f454e',.8); VELC=velvet('velc','#cdbb9f',.7); DRP=fabric('drape','#d2c5af','linen')
NO,WE,SO,EA=0,math.pi/2,math.pi,-math.pi/2
class G:
    """everything made inside is designed against a wall to the north (wall at z 0, room towards +z) and then turned into place"""
    def __init__(s,x,z,rot=0,y=0): s.M=Matrix.Translation(V(x,z,y))@Matrix.Rotation(rot,4,'Z')
    def __enter__(s): s.b={o.name for o in bpy.data.objects}; return s
    def __exit__(s,*a):
        for o in bpy.data.objects:
            if o.name not in s.b and bpy.context.scene.objects.get(o.name): o.matrix_world=s.M@o.matrix_basis
def T(x,z,y): return Matrix.Translation(V(x,z,y))
def putm(o,M): o.matrix_world=M; return o
WALLF=lambda a,b,c: V(a,c,b)          # path drawn on a wall: a along, b up, c out of the wall
def sweep(path,prof,mat,cyc=True,f=None,name='mould'):
    """a profile (offset to the left of the path, height) carried along a flat path with mitred corners"""
    f=f or (lambda a,b,c: V(a,b,c)); P_=[Vector(q) for q in path]; n=len(P_); k=len(prof); v=[]; F=[]; lf=lambda d: Vector((-d.y,d.x))
    for i in range(n):
        a=lf((P_[i]-P_[i-1]).normalized()) if cyc or i>0 else None; b=lf((P_[(i+1)%n]-P_[i]).normalized()) if cyc or i<n-1 else None
        m=(a+b)/max(.2,1+a.dot(b)) if a is not None and b is not None else (a if a is not None else b); v+=[f(*(P_[i]+m*o),c) for o,c in prof]
    for i in range(n if cyc else n-1):
        q=((i+1)%n)*k
        for j in range(k-1): F.append((i*k+j,i*k+j+1,q+j+1,q+j))
    if not cyc: F+=[tuple(range(k)),tuple(reversed(range((n-1)*k,n*k)))]   # closed ends
    o=mesh(name,v,F,mat,True); o.data.set_sharp_from_angle(angle=math.radians(28)); return o
MPROF=[(0,0),(0,.010),(.006,.016),(.014,.016),(.018,.011),(.026,.011),(.032,.004),(.034,0)]
def frm(x0,x1,y0,y1,mat=None,z=.012,s=1.): return sweep([(x0,y0),(x1,y0),(x1,y1),(x0,y1)],[(o*s,z+c*s) for o,c in MPROF],mat or PNT,True,WALLF)
def skirt(x0,x1,mat=None,z=0.): sweep([(x0,0),(x1,0)],[(0,z),(0,z+.030),(.105,z+.030),(.115,z+.026),(.125,z+.018),(.140,z+.016),(.145,z)],mat or PNT,False,WALLF,'skirt')
def wain(x0,x1,n=None,top=None,rail=True,mat=None,pw=.82,base=True,tiers=None):   # painted wall panelling
    mat=mat or PNT; top=top or DC; w=x1-x0; n=n or max(1,round(w/pw)); g=min(.10,w*.16); e=(w-g)/n; box(x0,x1,0,.012,0,top,mat,name='wains')
    if base: skirt(x0,x1,mat,.0)
    if rail: sweep([(x0,.92),(x1,.92)],[(-.030,.012),(-.030,.022),(-.012,.030),(0,.040),(.010,.040),(.016,.026),(.024,.020),(.024,.012)],mat,False,WALLF,'rail')
    for a,b in tiers or (((.24,.80),(1.03,top-.25)) if rail else ((.24,top-.25),)):
        for i in range(n): q=x0+g+i*e; frm(q,q+e-g,a,b,mat)
def wall_(side,a,b,c,**k):
    with G(*(((a+b)/2,c) if side in 'NS' else (c,(a+b)/2)),{'N':NO,'S':SO,'W':WE,'E':EA}[side]): wain(-(b-a)/2,(b-a)/2,**k)
CPROF=[(0,-.135),(.010,-.135),(.010,-.120),(.020,-.114),(.026,-.098),(.040,-.068),(.066,-.042),(.086,-.034),(.086,-.020),(.104,-.014),(.104,0)]
def crown(path,y,cyc=True,s=1.,mat=None): return sweep(path,[(o*s,y+c*s) for o,c in CPROF],mat or CEIL,cyc,None,'crown')
def rect(x0,x1,z0,z1): return [(x0,z0),(x1,z0),(x1,z1),(x0,z1)]
def traymould(x0,x1,z0,z1,y): sweep(rect(x0,x1,z0,z1),[(.010,y+.045),(.010,y-.012),(0,y-.022),(-.018,y-.022),(-.026,y-.013),(-.056,y-.013),(-.066,y-.020),(-.080,y-.016),(-.092,y+.001)],CEIL,True,None,'tray')
def casing(u0,u1,h,z=0.,mat=None,w=1.): sweep([(u0,0),(u0,h),(u1,h),(u1,0)],[(-.004,z-.055),(-.004,z+.018),(.010*w,z+.024),(.045*w,z+.020),(.062*w,z+.032),(.084*w,z+.032),(.094*w,z+.022),(.094*w,z)],mat or PNT,False,WALLF,'casing')
def wincase(u0,u1,y0,y1,z=0.): sweep([(u0,y0),(u0,y1),(u1,y1),(u1,y0)],[(0,z),(0,z+.018),(.045,z+.020),(.062,z+.030),(.084,z+.030),(.092,z)],PNT,False,WALLF,'casing'); box(u0-.12,u1+.12,0,.05,y0-.035,y0,PNT,.006)
def doorface(w,h,mat,t,kind='door'):   # one side of a closed door, centred on x, wall face at z 0
    casing(-w/2,w/2,h,0.); z=-(t/2-.022); a=w/2-.11; q=h
    if kind=='steel': frm(-a,a,.16,h-.14,mat,z,.7)
    else:
        for y0,y1 in((.16,.72),(.86,q-.12)): frm(-a,a,y0,y1,mat,z,.9); box(-a+.035,a-.035,z-.004,z+.004,y0+.035,y1-.035,mat,.002)
    x=w/2-.055; lathe([(0,0),(.027,0),(.027,.004),(.012,.007),(.010,.03)],BRASS,(0,0,0),32).matrix_world=T(x,z,1.02)@Matrix.Rotation(math.pi/2,4,'X'); spline([(x,z+.02,1.02),(x,z+.050,1.02),(x-.03,z+.056,1.022),(x-.115,z+.052,1.018)],.0085,BRASS)
def shk(x0,x1,y0,y1,z,mat,st=.060,pull=None):   # framed cabinet front, face at z
    g=.0016; a,b,c,d=x0+g,x1-g,y0+g,y1-g; box(a,b,z-.018,z-.007,c,d,mat); st=min(st,(d-c)*.27)
    box(a,a+st,z-.018,z,c,d,mat,.0015); box(b-st,b,z-.018,z,c,d,mat,.0015); box(a+st,b-st,z-.018,z,c,c+st,mat,.0015); box(a+st,b-st,z-.018,z,d-st,d,mat,.0015); frm(a+st-.001,b-st+.001,c+st-.001,d-st+.001,mat,z-.007,.42)
    if pull=='h': barp((a+b)/2-.07,(a+b)/2+.07,(c+d)/2 if d-c<.3 else d-st/2,z)
    elif pull=='l': knob(a+st/2,(c+d)/2 if d-c<1.2 else 1.05,z)
    elif pull=='r': knob(b-st/2,(c+d)/2 if d-c<1.2 else 1.05,z)
    elif pull in('L','R'): x=a+st/2 if pull=='L' else b-st/2; tube([(x,z+.030,.86),(x,z+.030,1.36)],.0075,BRASS); [tube([(x,z,y),(x,z+.030,y)],.006,BRASS) for y in(.90,1.32)]
def knob(x,y,z): tube([(x,z,y),(x,z+.018,y)],.005,BRASS); lathe([(0,-.014)]+[(.014*math.sin(t),-.014*math.cos(t)) for t in [i/12*math.pi for i in range(1,12)]]+[(0,.014)],BRASS,(x,z+.026,y),24)
def barp(x0,x1,y,z,r=.0065): tube([(x0,z+.030,y),(x1,z+.030,y)],r,BRASS); [tube([(x,z,y),(x,z+.030,y)],r*.8,BRASS) for x in(x0+.015,x1-.015)]
# ---------- lamps
SHQ=opal('shadeq','#ffddb2',1.9*K,.74 if NIGHT else 1.05)
def lshade(x,z,y,r0,r1,h): lathe([(r0,0),(r1,h)],SHQ,(x,z,y),48,'shade'); [tube([(x+r*math.cos(a),z+r*math.sin(a),yy) for a in [i/40*2*math.pi for i in range(40)]],.0022,BRASS,'rim',True,2) for r,yy in((r0,y),(r1,y+h))]
def chand(x,z,y,r,n,top,e=1.,s=1.,twist=0.):   # brass arms with small linen shades
    lathe([(0,-.21),(.014,-.205),(.028,-.18),(.014,-.15),(.020,-.11),(.044,-.07),(.050,-.045),(.030,-.01),(.014,.03),(.011,.19),(.024,.215),(.011,.24),(.007,.30)],BRASS,(x,z,y),40); tube([(x,z,y+.29),(x,z,top)],.005,BRASS); lathe([(.062,0),(.058,-.018),(.02,-.034),(.006,-.05)],BRASS,(x,z,top),40)
    for i in range(n):
        a=(i+.5)/n*2*math.pi+twist; c,q=math.cos(a),math.sin(a); P_=lambda d,h:(x+d*c,z+d*q,y+h)
        spline([P_(.03,-.05),P_(.34*r,-.145),P_(.74*r,-.115),P_(r,-.012)],.0062,BRASS); lathe([(.006,-.02),(.026,0),(.028,.006),(.010,.008)],BRASS,P_(r,0),24); cyl(x+r*c,z+r*q,.0095,y+.006,y+.075,CER,16,.002); lshade(x+r*c,z+r*q,y+.055,.066*s,.043*s,.095*s)
    return point(x,z,y+.10,24*e,r*.85)
def sconce(x,y,s=1.):   # on the wall at z 0
    putm(lathe([(0,0),(.042,0),(.042,.006),(.030,.012),(0,.014)],BRASS,(0,0,0),40),T(x,0,y)@Matrix.Rotation(math.pi/2,4,'X')@Matrix.Diagonal((1,1.5,1,1))); spline([(x,.01,y-.01),(x,.06,y-.045),(x,.105,y-.02),(x,.110,y+.03)],.0055,BRASS); lathe([(.006,0),(.022,.008),(.022,.014),(.008,.016)],BRASS,(x,.110,y+.02),24); lshade(x,.110,y+.055,.062*s,.040*s,.105*s); point(x,.125,y+.10,3.0,.05)
def tlamp(x,z,y,s=1.,mat=None,e=1.):   # table lamp, glazed gourd
    lathe([(0,0),(.055*s,0),(.058*s,.008*s),(.042*s,.014*s)],BRASS,(x,z,y),40); lathe([(.030*s,.012*s),(.062*s,.045*s),(.078*s,.10*s),(.066*s,.16*s),(.034*s,.205*s),(.020*s,.235*s),(.022*s,.25*s)],mat or CER,(x,z,y),56); tube([(x,z,y+.24*s),(x,z,y+.33*s)],.005,BRASS); lshade(x,z,y+.30*s,.145*s,.100*s,.19*s); point(x,z,y+.38*s,5.5*e,.08)
def flamp(x,z,h=1.5): cyl(x,z,.14,.0,.02,BRASS); tube([(x,z,.02),(x,z,h)],.009,BRASS); lshade(x,z,h-.08,.21,.15,.27); point(x,z,h+.04,10,.12)
def school(x,z,y,top,r=.14):   # opal schoolhouse pendant
    lathe([(0,-.88*r)]+[(r*math.sin(t),-(.88 if t<math.pi/2 else .80)*r*math.cos(t)) for t in [i/28*(math.pi-.46) for i in range(1,29)]],OPAL,(x,z,y),64,'globe'); lathe([(.47*r,.66*r),(.50*r,.70*r),(.50*r,.92*r),(.40*r,1.02*r),(.12*r,1.14*r),(.06*r,1.30*r)],BRASS,(x,z,y),40); tube([(x,z,y+1.25*r),(x,z,top)],.006,BRASS); lathe([(.055,0),(.052,-.016),(.016,-.032),(.006,-.045)],BRASS,(x,z,top),40); return point(x,z,y,10,r*1.02)
# ---------- chairs and tables
def turned(x,z,h,r,mat,y=0.): lathe([(r*.45,0),(r*.55,.02*h),(r*.50,.05*h),(r*.95,.74*h),(r*1.05,.78*h),(r*.80,.81*h),(r*1.15,.85*h),(r*1.15,h)],mat,(x,z,y),28)
def lchair(x,z,rot,mat=None,leg=None):   # oval back, tapered legs, back towards local +y
    mat=mat or BOU; leg=leg or WAL; M=Matrix.Translation(V(x,z,0))@Matrix.Rotation(rot,4,'Z'); rx,rz=.225,.262; B=M@Matrix.Translation((0,.235,.79))@Matrix.Rotation(-.16,4,'X')
    putm(soft(.50,.47,.10,.040,mat,(.020,.006),(12,12,3),warp=lambda p:(p[0]*(1-.16*max(0,(p[1]+.05)/.285)),p[1],p[2])),M@Matrix.Translation((0,0,.455))); putm(soft(.515,.485,.055,.016,leg,(0,0),(8,8,1),warp=lambda p:(p[0]*(1-.16*max(0,(p[1]+.05)/.285)),p[1],p[2])),M@Matrix.Translation((0,0,.395)))
    for sx in(-1,1): o=lathe([(.009,0),(.013,.02),(.019,.31),(.025,.325),(.018,.335),(.025,.35),(.025,.385)],leg,(0,0,0),20); o.matrix_world=M@Matrix.Translation((sx*.21,-.20,0)); o=lathe([(.011,0),(.018,.385)],leg,(0,0,0),16); o.matrix_world=M@Matrix.Translation((sx*.18,.215,0))@Matrix.Rotation(.09,4,'X')
    o=tube([(rx*math.cos(a),0,rz*math.sin(a)) for a in [i/56*2*math.pi for i in range(56)]],.017,leg,'oval',True); o.matrix_world=B
    putm(lathe([(0,-.030),(.55,-.028),(.86,-.016),(.945,0),(.86,.018),(.55,.034),(0,.038)],mat,(0,0,0),56),B@Matrix.Rotation(math.pi/2,4,'X')@Matrix.Diagonal((rx,rz,1,1)))
    for sx in(-1,1): o=tube([(0,0,0),(0,0,1)],.013,leg); o.data.splines[0].points[0].co=(sx*.155,.225,.40,1); o.data.splines[0].points[1].co=(sx*.135,.268,.585,1); o.matrix_world=M
def club(x,z,rot,mat=None,leg=None,s=1.):   # deep barrel armchair
    mat=mat or VELG; M=Matrix.Translation(V(x,z,0))@Matrix.Rotation(rot,4,'Z')@Matrix.Scale(s,4); R=.335
    putm(soft(.60,.64,.19,.070,mat,(.028,.012),(12,12,4),wr=.002),M@Matrix.Translation((0,-.045,.385))); putm(soft(.70,.68,.16,.060,mat,(0,.006),(12,12,3),warp=lambda p:(p[0]*(1-.14*max(0,p[1]/.34)),p[1],p[2])),M@Matrix.Translation((0,-.01,.215)))
    b=soft(R*3.95,.125,.50,.060,mat,(.0,.014),(46,3,10),warp=lambda p:(math.sin(p[0]/R)*(R+p[1]),math.cos(p[0]/R)*(R+p[1])-(.16*max(0,abs(p[0]/R)-1.35)),p[2]*(1-.30*min(1,abs(p[0]/R)/1.5)**2)-.075*min(1,abs(p[0]/R)/1.5)**2),wr=.0012,seed=3); b.matrix_world=M@Matrix.Translation((0,-.01,.56))
    for sx in(-1,1):
        for sy in(-1,1): o=lathe([(.012,0),(.014,.012),(.024,.14)],leg or WAL,(0,0,0),20); o.matrix_world=M@Matrix.Translation((sx*.25,sy*.25,0))
def drum(x,z,r,h,mat): putm(soft(1,1,1,.01,mat),Matrix.Scale(0,4)) if 0 else None; lathe([(r*.97,0),(r,.03),(r*1.01,h*.55),(r*.985,h*.9),(r*.90,h*.985),(r*.55,h*1.02),(0,h*1.03)],mat,(x,z,.06),72,'drum'); lathe([(r*.90,0),(r*.95,.01),(r*.95,.06),(r*.9,.065)],WAL,(x,z,0),64)
def console(w,d,h,top=None,leg=None,shelf=True):   # centred on x, against the wall at z 0
    box(-w/2,w/2,0,d,h-.03,h,top or CALA,.006); box(-w/2+.03,w/2-.03,.02,d-.03,h-.11,h-.03,leg or WAL,.004)
    for sx in(-1,1):
        for z in(.05,d-.06): turned(sx*(w/2-.06),z,h-.11,.024,leg or WAL)
    if shelf: box(-w/2+.05,w/2-.05,.04,d-.05,.14,.165,leg or WAL,.005)
def framed(x0,x1,y0,y1,kind='mirror',mat=None,cols=None,seed=1,w=1.,arch_=False,off=.032):   # moulded brass frame, hung just clear of the wall mouldings
    with G(0,off): _framed(x0,x1,y0,y1,kind,mat,cols,seed,w,arch_)
def scape(cols,seed):   # a painted horizon: soft layers of colour, one thin line of gold
    r=random.Random(seed); cs=[ARTC.get(c,c) for c in cols]; cs=(cs*3)[:3]; m,N,L,p=newmat(f'scape{seed}'); tc=N.new('ShaderNodeTexCoord'); sp=N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['UV'],sp.inputs[0]); mp=N.new('ShaderNodeMapping'); mp.inputs['Location'].default_value=(r.random()*9,r.random()*9,r.random()*9); mp.inputs['Scale'].default_value=(1.3,3.4,1); L.new(tc.outputs['UV'],mp.inputs[0])
    n=noise(N,L,mp.outputs[0],1.5,7,.35); n2=noise(N,L,mp.outputs[0],7,5); y=math_(N,L,'ADD',sp.outputs[1],math_(N,L,'ADD',math_(N,L,'MULTIPLY',math_(N,L,'SUBTRACT',n,.5),.42),math_(N,L,'MULTIPLY',math_(N,L,'SUBTRACT',n2,.5),.05))); h=r.uniform(.30,.44)
    c=ramp(N,[(0,cs[1]),(h*.52,cs[0]),(h*.80,cs[0]),(h*.92,cs[2]),(h*.985,'#c3a468'),(h*1.01,'#e9dfca'),(h*1.35,'#efe7d6'),(.86,'#dcd6c6'),(1,cs[0])]); L.new(y,c.inputs[0]); hs=N.new('ShaderNodeHueSaturation'); hs.inputs['Saturation'].default_value=.9; L.new(math_(N,L,'ADD',.84,math_(N,L,'MULTIPLY',n2,.34)),hs.inputs['Value']); L.new(c.outputs[0],hs.inputs['Color']); L.new(hs.outputs[0],p.inputs['Base Color'])
    p.inputs['Roughness'].default_value=.75; b=N.new('ShaderNodeBump'); b.inputs['Strength'].default_value=.25; b.inputs['Distance'].default_value=.001; L.new(noise(N,L,tc.outputs['UV'],160,3),b.inputs['Height']); L.new(b.outputs[0],p.inputs['Normal']); return m
def picture(x0,x1,y0,y1,cols,seed):   # painting behind a cream mount with a cut edge
    g=min(x1-x0,y1-y0)*.15; a,b,c,d=x0+g,x1-g,y0+g*1.05,y1-g*.95; MT=plain('mount','#f1eadc',.9); [box(*q,MT,0) for q in((x0,x1,-.006,.004,y0,c),(x0,x1,-.006,.004,d,y1),(x0,a,-.006,.004,c,d),(b,x1,-.006,.004,c,d))]; sweep([(a,c),(b,c),(b,d),(a,d)],[(0,-.004),(0,.0045),(-.006,.0065),(-.007,.004)],BRASS,True,WALLF,'fillet')
    o=mesh('scape',[V(a,-.003,c),V(b,-.003,c),V(b,-.003,d),V(a,-.003,d)],[(0,1,2,3)],scape(cols,seed)); u=o.data.uv_layers.new(name='UVMap'); w=(b-a)/(d-c)
    for l,q in zip(u.data,((0,0),(w,0),(w,1),(0,1))): l.uv=q
def over(side,a,b,c,h=2.25,mat=None,top=None):   # the strip of wall above a door, painted like the panelling
    with G(*(((a+b)/2,c) if side in 'NS' else (c,(a+b)/2)),{'N':NO,'S':SO,'W':WE,'E':EA}[side]): box(-(b-a)/2-.12,(b-a)/2+.12,0,.012,h+.06,top or DC,mat or PNT,name='over'); wn=(b-a)/2; frm(-wn,wn,h+.15,(top or DC)-.20,mat or PNT,.012,.6) if (top or DC)-h>.5 else None
def _framed(x0,x1,y0,y1,kind,mat,cols,seed,w,arch_):
    n=24; P_=[(x0,y0),(x1,y0)]+([((x0+x1)/2+(x1-x0)/2*math.cos(i/n*math.pi),y1-(x1-x0)/2*.55+(x1-x0)/2*.55*math.sin(i/n*math.pi)) for i in range(n+1)] if arch_ else [(x1,y1),(x0,y1)])
    sweep(P_,[(-.046*w,-.030),(-.050*w,-.024),(-.050*w,.022),(-.036*w,.034),(-.022*w,.030),(-.012*w,.036),(0,.026),(.004,.012)],mat or BRASS,True,WALLF,'frame')
    if kind=='mirror': mesh('mir',[V(a,.014,b) for a,b in P_],[tuple(range(len(P_)))],MIR)
    else: picture(x0,x1,y0,y1,cols,seed)
def piano(x,z,rot):   # baby grand: keyboard towards local +z
    LAQ=plain('laq','#0b0b0c',.05,coat=1); GOLD=plain('goldf','#a8813f',.35,metal=1); IV=plain('ivory','#f0ebe0',.2,coat=.3); crv=[(.745,-.50),(.735,-.72),(.60,-.88),(.38,-.98),(.20,-1.16),(.10,-1.36),(-.08,-1.54),(-.34,-1.62),(-.58,-1.57),(-.715,-1.40),(-.745,-1.16)]
    pts=[]
    for i in range(len(crv)-1):
        p0,p1,p2,p3=(Vector(crv[max(0,min(len(crv)-1,j))]) for j in(i-1,i,i+1,i+2))
        for k in range(8): t=k/8; pts.append(tuple(.5*((2*p1)+(p2-p0)*t+(2*p0-5*p1+4*p2-p3)*t*t+(3*p1-p0-3*p2+p3)*t**3)))
    out=[(.745,-.02)]+pts+[crv[-1],(-.745,-.02)]; cx=sum(p[0] for p in out)/len(out); cz=sum(p[1] for p in out)/len(out); ins=lambda k:[(cx+(a-cx)*k,cz+(b-cz)*k) for a,b in out]
    with G(x,z,rot):
        slab(out,[list(reversed(ins(.95)))],.70,.985,LAQ,.004,'rim'); slab(ins(.97),[],.70,.73,LAQ,0); slab(ins(.945),[],.86,.872,GOLD,0,'plate')
        for i in range(26): u=-.64+i*.047; zz=-.30; e=-1.36+max(0,(u+.15))*1.05; tube([(u,zz,.90),(u*.96,min(-.42,e),.90)],.0012,CHR,res=1)
        box(-.64,.64,-.34,-.30,.872,.905,LAQ,.003)
        lid=slab([(a+.745,b) for a,b in out if b<-.34]+[(0,-.34)] if 0 else [(1.49,-.34)]+[(a+.745,b) for a,b in out if b<-.341]+[(0,-.34)],[],0,.018,LAQ,.003,'lid'); lid.matrix_world=Matrix.Translation(V(-.745,0,.99))@Matrix.Rotation(-math.radians(37),4,'Y')@lid.matrix_basis
        tube([(.60,-.62,.97),(.36,-.60,1.79)],.008,LAQ); box(-.745,.745,-.34,-.02,.985,1.003,LAQ,.004)
        box(-.745,.745,-.02,.20,.64,.70,LAQ,.006); [box(s*.745-(.06 if s>0 else 0),s*.745+(0 if s>0 else .06),-.02,.20,.70,.86,LAQ,.008) for s in(-1,1)]; box(-.685,.685,-.02,.0,.70,.86,LAQ)
        for i in range(52): a=-.64+i*1.28/52; box(a+.0006,a+1.28/52-.0006,.0,.155,.70,.732,IV,.001,seg=1)
        for i in range(51):
            if (i%7) not in(1,4): a=-.64+(i+1)*1.28/52; box(a-.006,a+.006,.0,.095,.732,.744,LAQ,.001,seg=1)
        for a,b in((-.62,-.10),(.62,-.10),(-.45,-1.36)): lathe([(.020,0),(.024,.03),(.020,.06),(.040,.52),(.052,.56),(.036,.59),(.056,.62),(.056,.70)],LAQ,(a,b,0),32)
        box(-.05,.05,-.24,-.18,.12,.70,LAQ,.01); box(-.11,.11,-.24,-.16,.08,.13,LAQ,.006); [box(s-.011,s+.011,-.19,-.07,.075,.087,BRASS,.004) for s in(-.055,0,.055)]
        o=box(-.33,.33,-.30,-.285,0,.20,LAQ,.004); o.matrix_world=Matrix.Translation(V(0,-.10,1.0))@Matrix.Rotation(.28,4,'X')@Matrix.Translation(V(0,.29,.10)); box(-.14,.14,-.125,-.118,1.02,1.20,IV).matrix_world=Matrix.Translation(V(0,-.085,1.115))@Matrix.Rotation(.28,4,'X')
        putm(soft(.74,.34,.08,.030,VELG,(.010,.003),(14,8,3)),T(0,.62,.50)); box(-.37,.37,.45,.79,.41,.46,LAQ,.006); [turned(sx*.32,.62+sz*.125,.41,.022,LAQ) for sx in(-1,1) for sz in(-1,1)]
