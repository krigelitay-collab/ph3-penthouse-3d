# Simulates the bedding once per bed width and keeps it as plain meshes: blender -b --python cloth.py -- 1.6
import bpy, sys, math, random
import numpy as np
from mathutils import Vector, noise
w=float(sys.argv[sys.argv.index('--')+1]); Lb=2.0; TOP=.56
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; random.seed(3)
def obj(n,v,f): me=bpy.data.meshes.new(n); me.from_pydata(v,[],f); me.update(); o=bpy.data.objects.new(n,me); sc.collection.objects.link(o); return o
def block(n,x0,x1,y0,y1,z0,z1,r):
    o=obj(n,[(x,y,z) for x in(x0,x1) for y in(y0,y1) for z in(z0,z1)],[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]); m=o.modifiers.new('b','BEVEL'); m.width=r; m.segments=5
    with bpy.context.temp_override(object=o,active_object=o,selected_objects=[o]): bpy.ops.object.modifier_apply(modifier='b')
    return o
def collide(o,t=.006,fr=18): c=o.modifiers.new('c','COLLISION'); o.collision.thickness_outer=t; o.collision.cloth_friction=fr; return o
def quilt(n,a,b,nx,ny,gap,loc,jitter=.004):
    """closed flat bag a x b, two layers"""
    v=[];f=[];I=lambda s,i,j:s*(nx+1)*(ny+1)+i*(ny+1)+j
    for s in(0,1):
        for i in range(nx+1):
            for j in range(ny+1):
                u,q=i/nx,j/ny; e=min(1,8*min(u,1-u,q,1-q)); p=Vector((u*6,q*7,s*3)); v.append((a*(u-.5),b*(q-.5),(s-.5)*gap*max(.15,e)+jitter*noise.noise(p*1.7)))
    for i in range(nx):
        for j in range(ny): f+= [(I(0,i,j),I(0,i,j+1),I(0,i+1,j+1),I(0,i+1,j)),(I(1,i,j),I(1,i+1,j),I(1,i+1,j+1),I(1,i,j+1))]
    for i in range(nx): f+= [(I(0,i,0),I(0,i+1,0),I(1,i+1,0),I(1,i,0)),(I(0,i,ny),I(1,i,ny),I(1,i+1,ny),I(0,i+1,ny))]
    for j in range(ny): f+= [(I(0,0,j),I(1,0,j),I(1,0,j+1),I(0,0,j+1)),(I(0,nx,j),I(0,nx,j+1),I(1,nx,j+1),I(1,nx,j))]
    o=obj(n,v,f); o.location=loc; return o
def cloth(o,pressure=0,shrink=0,mass=.35,bend=.6,stiff=14,quality=7,selfc=False,dist=.006):
    c=o.modifiers.new('cl','CLOTH'); s=c.settings; s.quality=quality; s.mass=mass; s.tension_stiffness=s.compression_stiffness=stiff; s.shear_stiffness=stiff*.5; s.bending_stiffness=bend; s.air_damping=2.2; s.shrink_min=shrink
    if pressure: s.use_pressure=True; s.uniform_pressure_force=pressure
    c.collision_settings.distance_min=dist; c.collision_settings.use_self_collision=selfc; c.collision_settings.self_distance_min=.006; c.collision_settings.collision_quality=3; c.point_cache.frame_start=1; c.point_cache.frame_end=200; return c
def run(n,obs):
    sc.frame_set(1); f0=1   # every stage starts its own clock, with fresh colliders
    for c in [o for o in bpy.data.objects if any(m.type=='COLLISION' for m in o.modifiers)]: [c.modifiers.remove(m) for m in list(c.modifiers) if m.type=='COLLISION']; collide(c,{'duvet':.033,'fold':.045}.get(c.name,.005),22)
    for i in range(n): sc.frame_set(f0+i+1)
    dg=bpy.context.evaluated_depsgraph_get()
    for o in obs:
        me=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data=me; me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
sc.frame_end=900; sc.frame_set(1)
import time; t=time.time()
# y = 0 at the headboard, -y to the foot; mattress top at TOP
mat=collide(block('mattress',-w/2,w/2,-Lb,0,.30,TOP,.06)); floor=collide(obj('floor',[(-4,-5,.06),(4,-5,.06),(4,3,.06),(-4,3,.06)],[(0,1,2,3)]))
# duvet: from .5 below the headboard over the foot, hanging on three sides. The filling is faked by a lumpy body under one cloth
import os
def sheet(n,a,b,st,loc,rnd=.16,amp=.01,skew=0):
    nx,ny=int(a/st),int(b/st); v=[];f=[]
    for i in range(nx+1):
        for j in range(ny+1):
            x,y=a*(i/nx-.5),b*(j/ny-.5); ex,ey=max(0,abs(x)-(a/2-rnd)),max(0,(-y)-(b/2-rnd))
            if ex>0 and ey>0: l=math.hypot(ex,ey); m=max(ex,ey)/l; x=math.copysign(a/2-rnd+ex*m,x); y=-(b/2-rnd+ey*m)
            v.append((x,y+skew*x,amp*noise.noise(Vector((x*4,y*5,3)))))
    for i in range(nx):
        for j in range(ny): k=i*(ny+1)+j; f.append((k,k+ny+1,k+ny+2,k+1))
    o=obj(n,v,f); o.location=loc; return o
def lumpy(o,st,sc_,seed):
    for m in list(o.modifiers): o.modifiers.remove(m)
    v=[]; me=o.data; bm=__import__('bmesh').new(); bm.from_mesh(me); __import__('bmesh').ops.triangulate(bm,faces=bm.faces)
    for k in range(5): __import__('bmesh').ops.subdivide_edges(bm,edges=[e for e in bm.edges if e.calc_length()>.06],cuts=1,use_grid_fill=False); __import__('bmesh').ops.triangulate(bm,faces=bm.faces)
    bm.normal_update()
    for q in bm.verts:
        p=q.co; n=noise.noise(Vector((p.x/sc_+seed,p.y/sc_,p.z/sc_)))*.7+noise.noise(Vector((p.x/sc_*2.3,p.y/sc_*2.3+seed,p.z/sc_*2.3)))*.3; q.co+=q.normal*(st*(.5+n)+.006)
    bm.to_mesh(me); bm.free(); return collide(o)
core=mat.copy(); core.data=mat.data.copy(); core.name='core'; sc.collection.objects.link(core); [core.modifiers.remove(m) for m in list(core.modifiers)]; lumpy(core,.055,.30,w*7); [mat.modifiers.remove(m) for m in list(mat.modifiers)]
dl=Lb-.50+.27; d=sheet('duvet',w+.60,dl,.0165,(0,-.50-dl/2,TOP+.10),rnd=.33,amp=.015); cloth(d,shrink=-.03,mass=.4,bend=1.1,stiff=16); run(52,[d]); print('duvet',round(time.time()-t,1)); collide(d,.016,25)
# the turned-back sheet
fd=.42; q=sheet('fold',w+.58,fd,.0165,(0,-.47-fd/2,TOP+.17),rnd=.03,amp=.012,skew=.012); cloth(q,shrink=-.03,mass=.3,bend=.25,stiff=16); run(44,[q]); print('fold z',min(v.co.z for v in q.data.vertices)+q.location.z,round(time.time()-t,1)); collide(q,.012,25)
# throw over the foot end
tw=w+.80; td=.58; v=[];f=[]; nx,ny=int(tw/.022),int(td/.022)
for i in range(nx+1):
    for j in range(ny+1): u,g=i/nx-.5,j/ny-.5; v.append((u*tw,g*td+.05*u+.012*math.sin(u*9),.012*noise.noise(Vector((u*9,g*6,1)))))
for i in range(nx):
    for j in range(ny): k=i*(ny+1)+j; f.append((k,k+ny+1,k+ny+2,k+1))
h=obj('throw',v,f); h.location=(0,-Lb+.44,TOP+.22); cloth(h,mass=.5,bend=.9,shrink=-.01); run(50,[h]); print('throw z',min(v.co.z for v in h.data.vertices)+h.location.z,max(v.co.z for v in h.data.vertices)+h.location.z,round(time.time()-t,1))
bpy.data.objects.remove(core)
for o in(mat,d,q): o.modifiers.clear()
# pillows, on their own
for k,(a,b,p,sh) in enumerate(((.72,.50,1.5,-.01),(.72,.50,1.1,-.035),(.52,.52,1.8,-.01),(.62,.34,2.2,-.01))):
    o=quilt(f'pillow{k}',a,b,int(a/.014),int(b/.014),.02,(3+k,2,1),.003+.002*k); sc.gravity=(0,0,0); cloth(o,pressure=p,shrink=sh,mass=.3,bend=.25,stiff=18); run(34,[o]); o.location=(0,0,0)
print('pillows',round(time.time()-t,1))
bpy.data.objects.remove(floor)
bpy.ops.wm.save_as_mainfile(filepath=bpy.path.abspath(f'//bed_{int(w*100)}.blend') if bpy.data.filepath else f'{sys.argv[sys.argv.index("--")+2]}/bed_{int(w*100)}{os.environ.get("TAG","")}.blend')
for o in bpy.data.objects: print('OBJ',o.name,len(o.data.vertices),[round(x,2) for x in o.dimensions])
