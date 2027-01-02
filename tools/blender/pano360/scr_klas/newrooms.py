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
