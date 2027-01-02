# Style-specific shapes: ceilings, lamps, chairs, sofa. Runs inside scene.py once strip, spot, point and the materials exist.
XB0,XBS=.62,.70                                  # roof beams (Mediterranean) sit on this grid, lights are nudged off it
def snap(x):
    if STYLE!='med': return x
    b=XB0+XBS*round((x-XB0)/XBS); return b+math.copysign(.135,x-b) if abs(x-b)<.135 else x
def beams(x0,x1,z0,z1,y,h=.12,w=.10,mat=None):
    k=math.ceil((x0+.08-XB0)/XBS)
    while XB0+XBS*k<x1-.08: x=XB0+XBS*k; box(x-w/2,x+w/2,z0,z1,y-h,y+.01,mat or WALH,.012,'beam',3); k+=1
PAPER=opal('paper','#ffbd78',1.9*K,.60 if NIGHT else 1.05); BAMB=plain('bamboo','#a98d62',.6); CANE=plain('cane','#b98f58',.62,bump=(60,.3,.002))
def rings(pts_list,r,mat,name='rings',res=2):
    c=bpy.data.curves.new(name,'CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=res; c.materials.append(mat)
    for pts,cyc in pts_list:
        s=c.splines.new('POLY'); s.points.add(len(pts)-1); s.use_cyclic_u=cyc
        for p,q in zip(s.points,pts): p.co=(*V(*q),1)
    return link(bpy.data.objects.new(name,c))
def lantern(x,z,y,r,sq=.62,top=None,e=1.,sx=1.,sy=1.):   # paper lantern with fine bamboo ribs
    lathe([(r*.16,-r*sq*.985)]+[(r*math.sin(t),-r*sq*math.cos(t)) for t in [i/32*math.pi for i in range(2,31)]]+[(r*.16,r*sq*.985)],PAPER,(x,z,y),96,'lantern').scale=(sx,sy,1)
    n=max(7,int(r*40)); rings([([(x+sx*(r*math.sin(t)+.0008)*math.cos(a),z+sy*(r*math.sin(t)+.0008)*math.sin(a),y-r*sq*math.cos(t)) for a in [j/72*2*math.pi for j in range(72)]],True) for t in [(i+.6)/n*math.pi for i in range(n)]],.0011,BAMB,res=1)
    if top: tube([(x,z,y+r*sq),(x,z,top)],.0022,BLK); cyl(x,z,.035,top-.016,top,BLK)
    return point(x,z,y,10*e*(r/.2)**1.2,r*min(sx,sy)*.95)
def dome(x,z,y,r,h,top=None,e=1.,mat=None):   # woven cane shade, real strands, so the light falls through the weave
    mat=mat or CANE; P_=lambda t:(r*(math.sin(t*math.pi/2)**.62),y+h*(1-t**1.9)); n=max(28,int(r*150)); m=max(11,int(h*52)); L_=[]
    for i in range(n): a=i/n*2*math.pi; L_.append(([(x+q[0]*math.cos(a+s*.0),z+q[0]*math.sin(a),q[1]) for q in [P_(.06+.94*k/16) for k in range(17)] for s in(0,)],False))
    for j in range(m+1): q=P_(.10+.90*j/m); L_.append(([(x+(q[0]+.0022*math.cos(a*n/2+j*math.pi))*math.cos(a),z+(q[0]+.0022*math.cos(a*n/2+j*math.pi))*math.sin(a),q[1]) for a in [k/(n*2)*2*math.pi for k in range(n*2)]],True))
    rings(L_,.0026,mat,'dome',1); rings([([(x+r*math.cos(a),z+r*math.sin(a),y) for a in [k/96*2*math.pi for k in range(96)]],True)],.007,mat,'rim')
    lathe([(0,-.05)]+[(.05*math.sin(t),-.05*math.cos(t)) for t in [i/16*math.pi for i in range(1,16)]]+[(0,.05)],OPAL,(x,z,y+h*.42),32,'bulb'); tube([(x,z,y+h*.42+.05),(x,z,top or DC)],.003,BLK); cyl(x,z,.045,(top or DC)-.016,top or DC,mat)
    return point(x,z,y+h*.42,9*e*(r/.2),.052)
def ringlamp(x,z,y,r,top,n=12,g=.045,e=1.):   # brass ring with small globes
    c=[(x+r*math.cos(a),z+r*math.sin(a),y) for a in [k/128*2*math.pi for k in range(128)]]; rings([(c,True)],.011,BRASS,'ring',4); rings([([(p[0],p[1],y-.012) for p in c],True)],.004,LEDS,'ledstrip',1)
    for i in range(n): a=(i+.5)/n*2*math.pi; q=(x+r*math.cos(a),z+r*math.sin(a)); lathe([(0,-g)]+[(g*math.sin(t),-g*math.cos(t)) for t in [k/16*math.pi for k in range(1,16)]]+[(0,g)],OPAL,(*q,y+g+.008),32,'globe')
    for i in range(3): a=i/3*2*math.pi+.3; tube([(x+r*math.cos(a),z+r*math.sin(a),y),(x+.05*math.cos(a),z+.05*math.sin(a),top)],.0016,BRASS)
    cyl(x,z,.09,top-.02,top,BRASS); return point(x,z,y+.03,26*e,r*.8)
def battens(x0,x1,z,y0,y1,mat,p=.032,s=1):   # square slats instead of flutes
    q=.046 if STYLE=='jap' else .16; n=max(1,round((x1-x0)/q)); q=(x1-x0)/n; g=.018 if STYLE=='jap' else .004; d=.016 if STYLE=='jap' else .010
    if STYLE=='jap': box(x0,x1,z,z+s*.002,y0,y1,DKF)
    for i in range(n): box(x0+i*q+g/2,x0+(i+1)*q-g/2,z,z+s*d,y0,y1,mat,.0015,'slat',1)
def wchair(x,z,rot,mat=None,leg=None,s=1.):   # open wooden chair with a bent top rail and a woven seat
    W_=leg if leg and leg is not BRASS else WAL; M=Matrix.Translation(V(x,z,0))@Matrix.Rotation(rot,4,'Z')@Matrix.Scale(s,4); st=mat if mat and mat not in(BOU,LEA) else CORD
    def tb(pts,r,mt=None,sm=True): o=(spline if sm else tube)([(a,-b,c) for a,b,c in pts],r,mt or W_); o.matrix_world=M; return o
    o=soft(.50,.44,.050,.020,st,(.006,.002),(14,12,3),warp=lambda p:(p[0]*(1-.14*max(0,(p[1]+.22)/.44)),p[1],p[2]-.016*(1-(p[0]/.25)**2)*(1-(p[1]/.22)**2))); o.matrix_world=M@Matrix.Translation((0,-.02,.435))
    for sx in(-1,1):
        tb([(sx*.235,-.225,0),(sx*.232,-.222,.24),(sx*.225,-.215,.455)],.0165); tb([(sx*.215,.215,0),(sx*.205,.200,.42),(sx*.245,.155,.60),(sx*.268,.060,.715)],.0150)
        tb([(sx*.232,-.215,.300),(sx*.208,.205,.300)],.0095,sm=False); tb([(sx*.232,-.215,.405),(sx*.205,.198,.405)],.011,sm=False)
    for y,b,xw in((-.217,.33,.230),(.203,.34,.207),(-.214,.405,.228),(.198,.405,.204)): tb([(-xw,y,b),(xw,y,b)],.0100,sm=False)
    R=.268; tb([(-R,-.085,.700),(-R,.02,.712),(-R*.86,.155,.735),(-R*.45,.245,.752),(0,.268,.758),(R*.45,.245,.752),(R*.86,.155,.735),(R,.02,.712),(R,-.085,.700)],.0150)
    tb([(0,.200,.430),(0,.225,.56),(0,.245,.62)],.0125); [tb([(0,.243,.600),(sx*.045,.252,.66),(sx*.115,.256,.752)],.0095) for sx in(-1,1)]
def sofa2(x,z,L,rot,mat,n,arms=(1,1),y0=.0):   # straight sofa, back towards local +y
    M=Matrix.Translation(V(x,z,0))@Matrix.Rotation(rot,4,'Z'); J=STYLE=='jap'; aw=.10 if J else .24; l=-L/2+(aw if arms[0] else 0); r=L/2-(aw if arms[1] else 0); e=(r-l)/n
    def pl(o,a,b,c,tilt=0): o.matrix_world=M@Matrix.Translation((a,b,c))@Matrix.Rotation(tilt,4,'X')
    if J:
        o=box(-.5,.5,-.5,.5,-.5,.5,WALT,.0,'plat'); o.matrix_world=M@Matrix.Translation((0,0,.175))@Matrix.Diagonal((L+.10,1.02,.05,1)); [pl(box(-.03,.03,-.03,.03,-.075,.075,WAL,.004),sx*(L/2-.18),sy*.40,.075) for sx in(-1,1) for sy in(-1,1)]; yb=.20
    else: pl(soft(L-.03,.96,.22,.05,mat,(0,.006),(40,16,4)),0,0,.14); yb=.245
    for i in range(n):
        c=l+(i+.5)*e; pl(soft(e-.006,.76,.20,.070,mat,(.024,.008),(20,16,4),wr=.0025,seed=i+int(x*7)),c,-.10,yb+.10); pl(soft(e-.012,.24,.46 if not J else .40,.095,mat,(0,.030),(20,5,10),wr=.0025,seed=i+20),c,.325,yb+.40,-.13)
    for s,a in zip((-1,1),arms):
        if a: pl(soft(aw,.98 if not J else .90,.62-yb+.03 if not J else .36,.045 if J else .10,mat,(.012,.010),(6,18,8),seed=3),s*(L/2-aw/2),0,(yb+.33)/2+.14 if not J else yb+.18)
def channels_(x0,x1,y0,y1,mat,p=.15,d=.085):   # calmer headboards
    if STYLE=='jap':
        box(x0-.03,x1+.03,0,.028,max(0,y0-.05),y1+.05,WAL,.004); n=2; w=(x1-x0)/n
        for i in range(n): putm(soft(w-.008,d*.7,y1-y0,.030,mat,(0,.014),(20,3,16)),T(x0+(i+.5)*w,.028+d*.35,(y0+y1)/2))
    else: putm(soft(x1-x0,d*1.15,y1-y0,.055,mat,(0,.016),(34,4,16),wr=.002),T((x0+x1)/2,d*.57,(y0+y1)/2))
def ball_(x,z,y,r,e=1.,top=None,stem=None):
    if STYLE=='jap': return lantern(x,z,y,r*1.75,.66 if r>.055 else .9,top,e*.55)
    return dome(x,z,y-r*.6,r*1.75,r*1.7,top,e*.8)
