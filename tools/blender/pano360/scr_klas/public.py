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
#@@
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
#@@
