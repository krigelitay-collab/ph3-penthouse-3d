import bpy,glob,os
for f in sorted(glob.glob('assets/*/*.blend')):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    with bpy.data.libraries.load(os.path.abspath(f),link=False) as (s,d): d.objects=s.objects; cols=list(s.collections)
    print('##',os.path.basename(f),'cols',cols)
    for o in d.objects:
        if o.type=='MESH': print('   ',o.name,tuple(round(v,2) for v in o.dimensions),'loc',tuple(round(v,2) for v in o.location),len(o.data.polygons),[m.type for m in o.modifiers],[s.material.name if s.material else None for s in o.material_slots],'hid',o.hide_render)
        else: print('   ',o.name,o.type)
