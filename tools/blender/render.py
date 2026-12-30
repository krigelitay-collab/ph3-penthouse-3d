import bpy, json, math, sys, os
from mathutils import Vector
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
VIEWS = argv[0].split(',') if argv else ['living']
SAMPLES = int(argv[1]) if len(argv) > 1 else 128
RES = (1600, 900) if len(argv) < 3 else tuple(int(v) for v in argv[2].split('x'))
D = os.path.dirname(os.path.abspath('ph3.glb'))
J = json.load(open('scene.json'))
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath='ph3.glb')
sc = bpy.context.scene
B = lambda x, y, z: Vector((x, -z, y))           # three -> blender

# ---------- materials ----------
def nodes(m): m.use_nodes = True; return m.node_tree.nodes, m.node_tree.links
def principled(m):
    for n in m.node_tree.nodes:
        if n.type == 'BSDF_PRINCIPLED': return n
def set_glass(m, tint=(0.93, 0.96, 0.97, 1), refl=0.08):
    N, L = nodes(m); N.clear()
    out = N.new('ShaderNodeOutputMaterial'); mix = N.new('ShaderNodeMixShader'); tr = N.new('ShaderNodeBsdfTransparent'); gl = N.new('ShaderNodeBsdfGlossy')
    fr = N.new('ShaderNodeFresnel'); fr.inputs['IOR'].default_value = 1.5
    tr.inputs['Color'].default_value = tint; gl.inputs['Roughness'].default_value = 0.0
    mt = N.new('ShaderNodeMath'); mt.operation = 'ADD'; mt.inputs[1].default_value = refl
    L.new(fr.outputs[0], mt.inputs[0]); L.new(mt.outputs[0], mix.inputs[0]); L.new(tr.outputs[0], mix.inputs[1]); L.new(gl.outputs[0], mix.inputs[2]); L.new(mix.outputs[0], out.inputs[0])
for m in bpy.data.materials:
    if not m.use_nodes: continue
    p = principled(m); k = m.name.split('.')[0]
    if k in ('glass', 'glassRail'): set_glass(m)
    elif k == 'glassShower': set_glass(m, (0.95, 0.97, 0.97, 1), 0.05)
    elif k == 'water' and p: p.inputs['Roughness'].default_value = 0.02; p.inputs['Transmission Weight'].default_value = 0.9
    elif k == 'mirror' and p: p.inputs['Metallic'].default_value = 1; p.inputs['Roughness'].default_value = 0.02; p.inputs['Base Color'].default_value = (0.9, 0.9, 0.9, 1)
    elif k == 'lampShade' and p:
        p.inputs['Subsurface Weight'].default_value = 0.0
        p.inputs['Transmission Weight'].default_value = 0.35; p.inputs['Roughness'].default_value = 0.6
    elif k in ('leafCard', 'oliveCard') and p:
        m.blend_method = 'CLIP' if hasattr(m, 'blend_method') else None
    elif k == 'emit' and p:
        p.inputs['Emission Strength'].default_value = 6.0
    if p and k in ('wall', 'ceiling', 'accentWall', 'wetWall'):
        p.inputs['Roughness'].default_value = max(0.85, p.inputs['Roughness'].default_value)
    if p and k in ('floorMain', 'floorBed', 'deck'):
        p.inputs['Roughness'].default_value = min(p.inputs['Roughness'].default_value, 0.45)
        p.inputs['Specular IOR Level'].default_value = 0.5

# ceiling planes come from three with up-facing custom normals: drop them so Cycles shades the room side
for o in bpy.data.objects:
    if o.type == 'MESH' and any(sl.material and sl.material.name.split('.')[0] == 'ceiling' for sl in o.material_slots):
        me = o.data
        if 'custom_normal' in me.attributes: me.attributes.remove(me.attributes['custom_normal'])
        for pl in me.polygons: pl.use_smooth = False
        o.location.z -= 0.012          # the roof slab underside is coplanar with the ceiling
# ---------- world + sun ----------
def world(night):
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; N = w.node_tree.nodes; L = w.node_tree.links; N.clear()
    out = N.new('ShaderNodeOutputWorld'); bg = N.new('ShaderNodeBackground'); env = N.new('ShaderNodeTexEnvironment')
    env.image = bpy.data.images.load(os.path.join(D, 'world_night.png' if night else 'world_day.png'))
    # light the scene with the full sky, but show the sky to the camera dimmer (keeps the view readable at interior exposure)
    lp = N.new('ShaderNodeLightPath'); mx = N.new('ShaderNodeMapRange')
    mx.inputs['From Min'].default_value = 0; mx.inputs['From Max'].default_value = 1
    mx.inputs['To Min'].default_value = (0.35 if night else 1.0); mx.inputs['To Max'].default_value = (0.35 if night else 1.0) * CAMK[0]
    L.new(lp.outputs['Is Camera Ray'], mx.inputs['Value']); L.new(mx.outputs[0], bg.inputs['Strength'])
    L.new(env.outputs[0], bg.inputs[0]); L.new(bg.outputs[0], out.inputs[0])
def sun(night):
    if night: return
    sx, sy, sz = J['sun'][:3]
    v = B(sx, sy, sz).normalized()
    ld = bpy.data.lights.new('sun', 'SUN'); ld.energy = 4.2; ld.angle = math.radians(0.8)
    col = J['sun'][4].lstrip('#'); ld.color = tuple(int(col[i:i + 2], 16) / 255 for i in (0, 2, 4))
    o = bpy.data.objects.new('sun', ld); sc.collection.objects.link(o)
    o.rotation_euler = (-v).to_track_quat('-Z', 'Y').to_euler()
def lamps(k=1.0):
    for i, (x, y, z, inten, dist, col) in enumerate(J['nightLights']):
        ld = bpy.data.lights.new(f'p{i}', 'POINT'); ld.energy = 55 * inten / 4.5 * k; ld.shadow_soft_size = 0.12
        c = col.lstrip('#'); ld.color = tuple(int(c[i:i + 2], 16) / 255 for i in (0, 2, 4))
        o = bpy.data.objects.new(f'p{i}', ld); o.location = B(x, y, z); sc.collection.objects.link(o)

# ---------- cameras ----------
CAMS = {
  'living':   dict(p=(7.55, 1.45, 4.7), t=(0.6, 1.2, 7.3), lens=20),
  'dining':   dict(p=(6.4, 1.5, 5.3), t=(0.6, 1.0, 2.0), lens=20),
  'kitchen':  dict(p=(4.1, 1.55, 4.9), t=(7.8, 1.0, 0.8), lens=20),
  'master':   dict(p=(19.75, 1.55, 2.55), t=(21.2, 0.8, -0.3), lens=16),
  'terrace':  dict(p=(-4.7, 1.6, 12.4), t=(3.6, 1.15, 10.2), lens=18),
  'dollhouse':dict(p=(-9.0, 24.0, 27.0), t=(10.5, -1.0, 4.0), lens=30, noceil=True),
  'night':    dict(p=(7.55, 1.45, 4.7), t=(0.6, 1.2, 7.3), lens=20, night=True),
  'nightTerrace': dict(p=(-4.7, 1.6, 12.4), t=(3.6, 1.15, 10.2), lens=18, night=True),
}
sc.render.engine = 'CYCLES'; cy = sc.cycles
cy.samples = SAMPLES; cy.use_adaptive_sampling = True; cy.adaptive_threshold = 0.02
cy.use_denoising = True
try: cy.denoiser = 'OPENIMAGEDENOISE'
except Exception: pass
cy.max_bounces = 8; cy.diffuse_bounces = 4; cy.glossy_bounces = 4; cy.transparent_max_bounces = 16
cy.caustics_reflective = False; cy.caustics_refractive = False; cy.sample_clamp_indirect = 8
sc.render.resolution_x, sc.render.resolution_y = RES; sc.render.resolution_percentage = 100
sc.view_settings.view_transform = 'AgX'
try: sc.view_settings.look = 'AgX - Medium High Contrast'
except Exception: pass
sc.render.image_settings.file_format = 'JPEG'; sc.render.image_settings.quality = 92
ceil = [o for o in bpy.data.objects if o.name.startswith('CEIL_')]
EXPO = {'dollhouse': 0.6, 'terrace': 1.2, 'night': 1.4, 'nightTerrace': 1.0}
CAMK = [1.0]
built = {'night': None}
for name in VIEWS:
    c = CAMS[name]; night = c.get('night', False)
    interior = name not in ('dollhouse', 'terrace', 'nightTerrace')
    camk = (0.22 if not night else 0.6) if interior else 1.0
    if built['night'] != (night, camk):
        for o in [o for o in bpy.data.objects if o.type == 'LIGHT']: bpy.data.objects.remove(o)
        CAMK[0] = camk; world(night); sun(night)
        lamps(1.0 if night else 0.25)
        built['night'] = (night, camk)
    for o in ceil: o.hide_render = bool(c.get('noceil'))
    cd = bpy.data.cameras.new(name); cd.lens = c['lens']; cd.clip_start = 0.05; cd.clip_end = 30000
    cam = bpy.data.objects.new(name, cd); sc.collection.objects.link(cam)
    cam.location = B(*c['p']); cam.rotation_euler = (B(*c['t']) - B(*c['p'])).to_track_quat('-Z', 'Y').to_euler()
    sc.camera = cam
    sc.view_settings.exposure = EXPO.get(name, float(os.environ.get('EXP', '3.4')))
    sc.render.filepath = os.path.join(D, 'r_' + name + '.jpg')
    bpy.ops.render.render(write_still=True)
    print('RENDERED', name, flush=True)
