import bpy, bmesh, math, random, os, json
import numpy as np
from mathutils import Vector, Matrix, Euler
ROOT=os.getcwd(); COL=None
def V(x,z,y): return Vector((x,-z,y))           # plan (x right, z down, y up) -> blender
def link(o): bpy.context.scene.collection.objects.link(o); return o
def mesh(name,verts,faces,mat,smooth=False,uv=None):
    me=bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in verts],[],faces); me.update()
    if mat: me.materials.append(mat)
    if smooth: me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    o=bpy.data.objects.new(name,me); return link(o)
def bevel(o,w,seg=3):
    if w>0: m=o.modifiers.new('b','BEVEL'); m.width=w; m.segments=seg; m.limit_method='ANGLE'; m.angle_limit=.6; m.harden_normals=False; o.data.polygons.foreach_set('use_smooth',[True]*len(o.data.polygons)); n=o.modifiers.new('w','WEIGHTED_NORMAL'); n.keep_sharp=True
    return o
def box(x0,x1,z0,z1,y0,y1,mat,b=0.,name='box',seg=2):
    x0,x1=sorted((x0,x1)); z0,z1=sorted((z0,z1)); y0,y1=sorted((y0,y1))
    c=((x0+x1)/2,(z0+z1)/2,(y0+y1)/2); hx,hz,hy=(x1-x0)/2,(z1-z0)/2,(y1-y0)/2
    v=[(sx*hx,sy*hz,sz*hy) for sx in(-1,1) for sy in(-1,1) for sz in(-1,1)]
    f=[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]
    o=mesh(name,v,f,mat); o.location=V(*c); return bevel(o,min(b,hx*.9,hz*.9,hy*.9),seg)
def lathe(prof,mat,loc,n=64,name='lathe',smooth=True,sx=1,sy=1):
    v=[];f=[]
    for r,y in prof:
        for i in range(n): a=i/n*2*math.pi; v.append((r*math.cos(a)*sx,r*math.sin(a)*sy,y))
    k=len(prof)
    for j in range(k-1):
        for i in range(n): f.append((j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i))
    if prof[0][0]>1e-4: f.append(tuple(reversed(range(n))))
    if prof[-1][0]>1e-4: f.append(tuple((k-1)*n+i for i in range(n)))
    o=mesh(name,v,f,mat,smooth); o.location=V(*loc)
    if smooth: o.data.set_sharp_from_angle(angle=math.radians(50))
    return o
def cyl(x,z,r,y0,y1,mat,n=48,b=.004,name='cyl'):
    b=min(b,r*.5,(y1-y0)*.4); p=[(r-b,0),(r,b),(r,y1-y0-b),(r-b,y1-y0)]; return lathe(p,mat,(x,z,y0),n,name)
def tube(pts,r,mat,name='tube',cyclic=False,res=6):
    c=bpy.data.curves.new(name,'CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=res; c.use_fill_caps=True; s=c.splines.new('POLY'); s.points.add(len(pts)-1)
    for p,q in zip(s.points,pts): p.co=(*V(*q),1)
    s.use_cyclic_u=cyclic; c.materials.append(mat); return link(bpy.data.objects.new(name,c))
def spline(pts,r,mat,name='wire'):
    c=bpy.data.curves.new(name,'CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=4; c.resolution_u=24; c.use_fill_caps=True; s=c.splines.new('BEZIER'); s.bezier_points.add(len(pts)-1)
    for p,q in zip(s.bezier_points,pts): p.co=V(*q); p.handle_left_type=p.handle_right_type='AUTO'
    c.materials.append(mat); return link(bpy.data.objects.new(name,c))
def slab(outer,holes,y0,y1,mat,b=0.,name='slab'):
    c=bpy.data.curves.new(name,'CURVE'); c.dimensions='2D'; c.fill_mode='BOTH'; c.extrude=(y1-y0)/2-b; c.bevel_depth=b; c.bevel_resolution=3
    for ring in [outer]+holes:
        s=c.splines.new('POLY'); s.points.add(len(ring)-1); s.use_cyclic_u=True
        for p,q in zip(s.points,ring): p.co=(q[0],-q[1],0,1)
    c.materials.append(mat); o=link(bpy.data.objects.new(name,c)); o.location=(0,0,(y0+y1)/2); return o
def ell(cx,cz,a,b,n=96,p=2.): 
    return [(cx+a*math.copysign(abs(math.cos(t))**(2/p),math.cos(t)),cz+b*math.copysign(abs(math.sin(t))**(2/p),math.sin(t))) for t in [i/n*2*math.pi for i in range(n)]]
def axis(h,r,n,k=5):
    r=min(r,h*.999); return [-h+r*(1-math.cos(i/k*math.pi/2)) for i in range(k)]+[(-h+r)+(2*(h-r))*i/n for i in range(n+1)]+[h-r*(1-math.cos(i/k*math.pi/2)) for i in reversed(range(k))]
def soft(L,D,H,r,mat,puff=(0,0),n=(24,12,6),warp=None,name='soft',seed=0,wr=0.):
    """rounded, slightly swollen block: L along x, D along y, H up. warp maps local -> world (blender axes)"""
    hx,hy,hz=L/2,D/2,H/2; ax=[axis(hx,r,n[0]),axis(hy,r,n[1]),axis(hz,r,n[2])]; idx={}; v=[]; f=[]
    def vid(i,j,k):
        t=(i,j,k)
        if t not in idx:
            p=np.array([ax[0][i],ax[1][j],ax[2][k]]); q=np.clip(p,[-hx+r,-hy+r,-hz+r],[hx-r,hy-r,hz-r]); d=p-q; l=np.linalg.norm(d); p=q+d/l*r if l>1e-9 else p
            ux,uy,uz=p/np.array([hx,hy,hz]); p=p+np.array([0,np.sign(uy)*puff[1]*max(0,1-ux**4)*max(0,1-uz*uz)*abs(uy),uz*puff[0]*max(0,1-ux**4)*max(0,1-uy**4)])
            if wr: 
                s=seed*7.3; p=p+wr*np.array([math.sin(p[1]*11+s)*.5,math.sin(p[0]*7+p[2]*9+s),math.sin(p[0]*5.3+s*2)*math.cos(p[1]*8+s)])
            idx[t]=len(v); v.append(p)
        return idx[t]
    N=[len(a)-1 for a in ax]
    for i in range(N[0]):
        for j in range(N[1]):
            f.append((vid(i,j,0),vid(i,j+1,0),vid(i+1,j+1,0),vid(i+1,j,0))); k=N[2]; f.append((vid(i,j,k),vid(i+1,j,k),vid(i+1,j+1,k),vid(i,j+1,k)))
        for k in range(N[2]):
            f.append((vid(i,0,k),vid(i+1,0,k),vid(i+1,0,k+1),vid(i,0,k+1))); j=N[1]; f.append((vid(i,j,k),vid(i,j,k+1),vid(i+1,j,k+1),vid(i+1,j,k)))
    for j in range(N[1]):
        for k in range(N[2]):
            f.append((vid(0,j,k),vid(0,j,k+1),vid(0,j+1,k+1),vid(0,j+1,k))); i=N[0]; f.append((vid(i,j,k),vid(i,j+1,k),vid(i,j+1,k+1),vid(i,j,k+1)))
    if warp: v=[warp(p) for p in v]
    return mesh(name,v,f,mat,True)
def place(o,x,z,y,rot=0,s=1,tilt=0): o.location=V(x,z,y); o.rotation_euler=(tilt,0,rot); o.scale=(s,s,s); return o

# ---------------- materials ----------------
def newmat(name): m=bpy.data.materials.new(name); m.use_nodes=True; t=m.node_tree; return m,t.nodes,t.links,next(n for n in t.nodes if n.type=='BSDF_PRINCIPLED')
def rgb(h): h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in(0,2,4)]; return tuple((v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4) for v in c)+(1,)
def plain(name,col,rough=.5,metal=0,coat=0,sheen=0,emit=0,bump=None,**k):
    m,N,L,p=newmat(name); p.inputs['Base Color'].default_value=rgb(col); p.inputs['Roughness'].default_value=rough; p.inputs['Metallic'].default_value=metal; p.inputs['Coat Weight'].default_value=coat; p.inputs['Sheen Weight'].default_value=sheen; p.inputs['Sheen Roughness'].default_value=.4
    if emit: p.inputs['Emission Color'].default_value=rgb(col); p.inputs['Emission Strength'].default_value=emit
    for a,b in k.items(): p.inputs[a.replace('_',' ')].default_value=b
    if bump:
        sc,st,dist=bump; tc=N.new('ShaderNodeTexCoord'); n=N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=sc; n.inputs['Detail'].default_value=5; b=N.new('ShaderNodeBump'); b.inputs['Strength'].default_value=st; b.inputs['Distance'].default_value=dist
        L.new(tc.outputs['Object'],n.inputs['Vector']); L.new(n.outputs[0],b.inputs['Height']); L.new(b.outputs[0],p.inputs['Normal'])
    return m
def teximg(N,f,non=True):
    n=N.new('ShaderNodeTexImage'); n.image=bpy.data.images.load(os.path.join(ROOT,f),check_existing=True); n.projection='BOX'; n.projection_blend=.15
    if non: n.image.colorspace_settings.name='Non-Color'
    return n
def pbr(name,tex,size=1.,rot=(0,0,0),tint=None,sat=1,val=1,gamma=1,rough=(0,1),nor=1.,sheen=0,coat=0,world=False,flat=0,mean='#afa79c'):
    """image material in metres, box projected"""
    m,N,L,p=newmat(name); tc=N.new('ShaderNodeTexCoord'); mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1/size,)*3; mp.inputs['Rotation'].default_value=rot
    if world: g=N.new('ShaderNodeNewGeometry'); L.new(g.outputs['Position'],mp.inputs[0])
    else: L.new(tc.outputs['Object'],mp.inputs[0])
    c=teximg(N,f'tex/{tex}_Diffuse.jpg',False); r=teximg(N,f'tex/{tex}_Rough.jpg'); n=teximg(N,f'tex/{tex}_nor_gl.jpg')
    for t in(c,r,n): L.new(mp.outputs[0],t.inputs[0])
    hs=N.new('ShaderNodeHueSaturation'); hs.inputs['Saturation'].default_value=sat; hs.inputs['Value'].default_value=val; gm=N.new('ShaderNodeGamma'); gm.inputs[1].default_value=gamma
    L.new(c.outputs[0],gm.inputs[0]); L.new(gm.outputs[0],hs.inputs['Color']); out=hs.outputs[0]
    if flat: fx=N.new('ShaderNodeMix'); fx.data_type='RGBA'; fx.inputs[0].default_value=flat; L.new(gm.outputs[0],fx.inputs[6]); fx.inputs[7].default_value=rgb(mean); L.new(fx.outputs[2],hs.inputs['Color'])   # quieter pattern: pulled towards its own average
    if tint: mx=N.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.blend_type='MULTIPLY'; mx.inputs[0].default_value=1; L.new(out,mx.inputs[6]); mx.inputs[7].default_value=rgb(tint); out=mx.outputs[2]
    L.new(out,p.inputs['Base Color'])
    mr=N.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value=rough[0]; mr.inputs['To Max'].default_value=rough[1]; L.new(r.outputs[0],mr.inputs[0]); L.new(mr.outputs[0],p.inputs['Roughness'])
    nm=N.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value=nor; 
    # box projected normals have no tangent frame: use the map's height-like green channel as a bump instead
    b=N.new('ShaderNodeBump'); b.inputs['Strength'].default_value=min(1,.25*nor); b.inputs['Distance'].default_value=.002; bw=N.new('ShaderNodeRGBToBW'); L.new(c.outputs[0],bw.inputs[0]); L.new(bw.outputs[0],b.inputs['Height']); L.new(b.outputs[0],p.inputs['Normal']); N.remove(nm)
    p.inputs['Sheen Weight'].default_value=sheen; p.inputs['Coat Weight'].default_value=coat; p.inputs['Coat Roughness'].default_value=.25
    return m
def ramp(N,stops):
    r=N.new('ShaderNodeValToRGB'); e=r.color_ramp.elements
    while len(e)<len(stops): e.new(.5)
    for q,(t,c) in zip(e,stops): q.position=t; q.color=rgb(c) if isinstance(c,str) else c
    return r
def math_(N,L,op,a,b=None,c=None):
    n=N.new('ShaderNodeMath'); n.operation=op
    for i,v in enumerate((a,b,c)):
        if v is None: continue
        if isinstance(v,(int,float)): n.inputs[i].default_value=v
        else: L.new(v,n.inputs[i])
    return n.outputs[0]
def noise(N,L,vec,scale,detail=6,dist=0,rough=.55):
    n=N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=scale; n.inputs['Detail'].default_value=detail; n.inputs['Distortion'].default_value=dist; n.inputs['Roughness'].default_value=rough; L.new(vec,n.inputs['Vector']); return n.outputs[0]
def stone(name,base,veins,tile=None,rough=(.16,.3),scale=1.,grout='#8f8171',mott=('#00000000',0),coat=0,world=True,veinw=(.018,.006),vmix=(.8,.5)):
    """honed stone: mottled ground, two sets of fine veins, optional slab joints (tile = (w,h) in metres, plane)"""
    m,N,L,p=newmat(name); tc=N.new('ShaderNodeTexCoord'); g=N.new('ShaderNodeNewGeometry'); pos=g.outputs['Position'] if world else tc.outputs['Object']
    vec=pos; gro=None
    if tile:
        w,h,plane=tile; sp=N.new('ShaderNodeSeparateXYZ'); L.new(pos,sp.inputs[0]); a=sp.outputs[0] if plane in('xy','xz') else sp.outputs[1]; b=sp.outputs[1] if plane=='xy' else sp.outputs[2]
        ia=math_(N,L,'FLOOR',math_(N,L,'DIVIDE',a,w)); ib=math_(N,L,'FLOOR',math_(N,L,'DIVIDE',b,h))
        fa=math_(N,L,'PINGPONG',a,w/2) if 0 else math_(N,L,'ABSOLUTE',math_(N,L,'SUBTRACT',math_(N,L,'FRACT',math_(N,L,'DIVIDE',a,w)),.5)); fb=math_(N,L,'ABSOLUTE',math_(N,L,'SUBTRACT',math_(N,L,'FRACT',math_(N,L,'DIVIDE',b,h)),.5))
        ga=math_(N,L,'GREATER_THAN',fa,.5-.0011/w); gb=math_(N,L,'GREATER_THAN',fb,.5-.0011/h); gro=math_(N,L,'MAXIMUM',ga,gb)
        cb=N.new('ShaderNodeCombineXYZ'); L.new(ia,cb.inputs[0]); L.new(ib,cb.inputs[1]); wn=N.new('ShaderNodeTexWhiteNoise'); wn.noise_dimensions='3D'; L.new(cb.outputs[0],wn.inputs[0])
        vm=N.new('ShaderNodeVectorMath'); vm.operation='MULTIPLY_ADD'; L.new(wn.outputs['Color'],vm.inputs[0]); vm.inputs[1].default_value=(9,9,9); L.new(pos,vm.inputs[2]); vec=vm.outputs[0]; slabv=wn.outputs['Value']
    mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(scale,scale*.8,scale*1.1); mp.inputs['Rotation'].default_value=(.3,.4,.6); L.new(vec,mp.inputs[0]); q=mp.outputs[0]
    n1=noise(N,L,q,2.2,8,.6); r=ramp(N,[(.28,base[0]),(.5,base[1]),(.72,base[2])]); L.new(n1,r.inputs[0]); col=r.outputs[0]
    def vein(col,sc,width,c,k,dist):
        n=noise(N,L,q,sc,7,dist,.6); d=math_(N,L,'ABSOLUTE',math_(N,L,'SUBTRACT',n,.5)); mr=N.new('ShaderNodeMapRange'); mr.interpolation_type='SMOOTHSTEP'; mr.inputs['From Min'].default_value=0; mr.inputs['From Max'].default_value=width; mr.inputs['To Min'].default_value=1; mr.inputs['To Max'].default_value=0; L.new(d,mr.inputs[0])
        am=noise(N,L,q,sc*1.7,3); f=math_(N,L,'MULTIPLY',mr.outputs[0],math_(N,L,'MULTIPLY',math_(N,L,'SMOOTH_MIN',math_(N,L,'MAXIMUM',math_(N,L,'MULTIPLY',math_(N,L,'SUBTRACT',am,.38),4.),0.),1.,.2),k)); f=math_(N,L,'MAXIMUM',f,0.)
        mx=N.new('ShaderNodeMix'); mx.data_type='RGBA'; L.new(f,mx.inputs[0]); L.new(col,mx.inputs[6]); mx.inputs[7].default_value=rgb(c); return mx.outputs[2]
    col=vein(col,.9,veinw[0],veins[0],vmix[0],1.1); col=vein(col,2.6,veinw[1],veins[1],vmix[1],.8)
    if tile:
        hs=N.new('ShaderNodeHueSaturation'); L.new(math_(N,L,'ADD',math_(N,L,'MULTIPLY',slabv,.10),.95),hs.inputs['Value']); L.new(col,hs.inputs['Color']); mx=N.new('ShaderNodeMix'); mx.data_type='RGBA'; L.new(gro,mx.inputs[0]); L.new(hs.outputs[0],mx.inputs[6]); mx.inputs[7].default_value=rgb(grout); col=mx.outputs[2]
    L.new(col,p.inputs['Base Color']); nr=noise(N,L,q,7,6); mr=N.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value=.3; mr.inputs['From Max'].default_value=.7; mr.inputs['To Min'].default_value=rough[0]; mr.inputs['To Max'].default_value=rough[1]; L.new(nr,mr.inputs[0]); L.new(mr.outputs[0],p.inputs['Roughness'])
    b=N.new('ShaderNodeBump'); b.inputs['Strength'].default_value=.10; b.inputs['Distance'].default_value=.002; h=noise(N,L,q,18,4)
    if tile: h=math_(N,L,'SUBTRACT',h,math_(N,L,'MULTIPLY',gro,6.))
    L.new(h,b.inputs['Height']); L.new(b.outputs[0],p.inputs['Normal']); p.inputs['Coat Weight'].default_value=coat; return m
def fabric(name,col,kind='boucle',col2=None):
    m,N,L,p=newmat(name); tc=N.new('ShaderNodeTexCoord'); o=tc.outputs['Object']; b=N.new('ShaderNodeBump'); p.inputs['Roughness'].default_value=.92; p.inputs['Sheen Weight'].default_value=.35; p.inputs['Sheen Roughness'].default_value=.5
    if kind=='boucle':
        v=N.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value=150; L.new(o,v.inputs['Vector']); n=noise(N,L,o,60,4); h=math_(N,L,'ADD',math_(N,L,'MULTIPLY',v.outputs['Distance'],-1.),math_(N,L,'MULTIPLY',n,.9)); b.inputs['Strength'].default_value=.55; b.inputs['Distance'].default_value=.004; sh=math_(N,L,'SUBTRACT',1.,math_(N,L,'MULTIPLY',v.outputs['Distance'],.45))
    else:
        mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1,1,1); L.new(o,mp.inputs[0]); 
        def wv(ax): w=N.new('ShaderNodeTexWave'); w.bands_direction=ax; w.inputs['Scale'].default_value=130; w.inputs['Distortion'].default_value=1.2; w.inputs['Detail Scale'].default_value=3; L.new(mp.outputs[0],w.inputs[0]); return w.outputs[1]
        h=math_(N,L,'ADD',wv('X'),math_(N,L,'ADD',wv('Y'),wv('Z'))); b.inputs['Strength'].default_value=.3; b.inputs['Distance'].default_value=.0015; sh=math_(N,L,'ADD',.82,math_(N,L,'MULTIPLY',h,.08))
    hs=N.new('ShaderNodeHueSaturation'); hs.inputs['Color'].default_value=rgb(col); L.new(sh,hs.inputs['Value']); L.new(hs.outputs[0],p.inputs['Base Color']); L.new(h,b.inputs['Height']); L.new(b.outputs[0],p.inputs['Normal']); return m
def emission(name,col,st,cam=None):
    m=bpy.data.materials.new(name); m.use_nodes=True; N,L=m.node_tree.nodes,m.node_tree.links; N.clear(); e=N.new('ShaderNodeEmission'); o=N.new('ShaderNodeOutputMaterial'); e.inputs[0].default_value=rgb(col); e.inputs[1].default_value=st; L.new(e.outputs[0],o.inputs[0])
    if cam is not None: lp=N.new('ShaderNodeLightPath'); mr=N.new('ShaderNodeMapRange'); L.new(lp.outputs['Is Camera Ray'],mr.inputs[0]); mr.inputs['To Min'].default_value=st; mr.inputs['To Max'].default_value=cam; L.new(mr.outputs[0],e.inputs[1])
    return m
def glass(name,tint=(.96,.98,.97,1),extra=.02,k=1.):
    m=bpy.data.materials.new(name); m.use_nodes=True; N,L=m.node_tree.nodes,m.node_tree.links; N.clear(); out=N.new('ShaderNodeOutputMaterial'); mix=N.new('ShaderNodeMixShader'); tr=N.new('ShaderNodeBsdfTransparent'); gl=N.new('ShaderNodeBsdfGlossy'); fr=N.new('ShaderNodeFresnel'); fr.inputs['IOR'].default_value=1.45; geo=N.new('ShaderNodeNewGeometry'); tr.inputs[0].default_value=tint; gl.inputs['Roughness'].default_value=0
    rf=math_(N,L,'MAXIMUM',math_(N,L,'MULTIPLY',math_(N,L,'ADD',fr.outputs[0],extra),k),0.); L.new(math_(N,L,'MULTIPLY',rf,math_(N,L,'SUBTRACT',1.,geo.outputs['Backfacing'])) if os.environ.get('ROOM') else rf,mix.inputs[0]); L.new(tr.outputs[0],mix.inputs[1]); L.new(gl.outputs[0],mix.inputs[2]); L.new(mix.outputs[0],out.inputs[0]); return m
# ---------------- Poly Haven ----------------
LIB={}
def ph(asset,names=None):
    """append objects of an asset once; returns {name: object} templates (not linked)"""
    if asset not in LIB:
        with bpy.data.libraries.load(os.path.join(ROOT,f'assets/{asset}/{asset}.blend'),link=False) as (s,d): d.objects=[n for n in s.objects if names is None or n in names]
        LIB[asset]={o.name:o for o in d.objects if o and o.type=='MESH'}
    return LIB[asset]
def inst(asset,name,x,z,y,rot=0,s=1,names=None,tilt=(0,0)):
    t=ph(asset,names); src=next(o for k,o in t.items() if k.startswith(name)); o=src.copy(); link(o); o.parent=None; o.hide_render=False; o.location=V(x,z,y); o.rotation_mode='XYZ'; o.rotation_euler=(tilt[0],tilt[1],rot); o.scale=(s,s,s); return o

# ---------------- other interior styles
STYLE=os.environ.get('STYLE','')
exec(open(os.path.join(ROOT,os.environ.get('SCR','scr'),'styles.py')).read())
