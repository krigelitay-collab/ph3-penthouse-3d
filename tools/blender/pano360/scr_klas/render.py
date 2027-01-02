import sys,os,time; sys.path.insert(0,os.path.join(os.getcwd(),os.environ.get('SCR','scr'))); t0=time.time()
exec(open(os.environ.get('SCR','scr')+'/scene.py').read()); print('BUILT',round(time.time()-t0,1),'objects',len(bpy.data.objects))
VW={'w':(90,-5),'nw':(45,-5),'n':(0,-5),'ne':(-45,-5),'s':(180,-5),'sw':(135,-5),'se':(-135,-5),'sofa':(-128,-8),'east':(-95,-4),'kitchen':(-50,-4),'dining':(38,-4),'tree':(104,-5),'terrace':(168,-6),'up':(-128,30),'down':(-128,-45)}   # yaw: 0 = up the plan, + = left
ims=sc.render.image_settings
if os.environ.get('DRY'): print('DONE dry',ROOM); sys.exit(0)
if os.environ.get('PANO'):
    cam.type='PANO'; 
    try: cam.panorama_type='EQUIRECTANGULAR'
    except Exception: cam.cycles.panorama_type='EQUIRECTANGULAR'
    w=int(os.environ['PANO']); sc.render.resolution_x,sc.render.resolution_y=w,w//2; co.rotation_euler=(math.pi/2,0,0); ims.file_format='PNG'; ims.color_mode='RGB'; ims.color_depth='8'; ims.compression=30; sc.render.dither_intensity=1; cy.tile_size=2048; sc.render.filepath=os.path.abspath(f'{out}/pano_{MODE}.png'); bpy.ops.render.render(write_still=True); print('DONE',round(time.time()-t0,1))
else:
    rx,ry=(int(v) for v in os.environ.get('RES','960x600').split('x')); sc.render.resolution_x,sc.render.resolution_y=rx,ry; cam.sensor_width=36; cam.lens=float(os.environ.get('LENS',18)); ims.file_format='JPEG'; ims.quality=92
    for n in os.environ.get('VIEWS','sofa,dining').split(','):
        y,p=VW[n] if n in VW else tuple(float(q) for q in n.split(':')); co.rotation_euler=(math.radians(90+p),0,math.radians(y)); sc.render.filepath=os.path.abspath(f'{out}/{MODE}_{ROOM}_{n.replace(chr(58),chr(95))}.jpg'); t=time.time(); bpy.ops.render.render(write_still=True); print('VIEW',n,round(time.time()-t,1))
