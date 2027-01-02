# The extra interior styles. Every material of the flat is made by name, so a style is a table: name -> another recipe.
# Loaded at the end of lib.py. STYLE: '' = the original warm walnut, 'jap' light Japandi, 'med' Mediterranean, 'noir' deep colours.
ROOM_=os.environ.get('ROOM',''); WET=ROOM_ in('bath','shower','powder','mbath','sshower','gshower')
def tiles(name,cols,w,h,plane,grout='#d8cfc0',rough=(.08,.22),vary=.10,wob=.5,joint=.0016,coat=.3,brick=False,hue=0.):
    """hand made tiles: every tile has its own shade and a slightly different tilt, so the glaze catches the light unevenly"""
    m,N,L,p=newmat(name); g=N.new('ShaderNodeNewGeometry'); sp=N.new('ShaderNodeSeparateXYZ'); L.new(g.outputs['Position'],sp.inputs[0])
    if plane=='wall':   # the same glaze on walls of both directions: pick the axis that runs along this one
        nx=N.new('ShaderNodeSeparateXYZ'); L.new(g.outputs['True Normal'],nx.inputs[0]); q=math_(N,L,'GREATER_THAN',math_(N,L,'ABSOLUTE',nx.outputs[0]),.6); a=math_(N,L,'ADD',math_(N,L,'MULTIPLY',sp.outputs[1],q),math_(N,L,'MULTIPLY',sp.outputs[0],math_(N,L,'SUBTRACT',1.,q)))
    else: a=sp.outputs[1] if plane=='yz' else sp.outputs[0]
    b=sp.outputs[1] if plane=='xy' else sp.outputs[2]
    qb=math_(N,L,'DIVIDE',b,h); ib=math_(N,L,'FLOOR',qb); qa=math_(N,L,'DIVIDE',a,w)
    if brick: qa=math_(N,L,'ADD',qa,math_(N,L,'MULTIPLY',math_(N,L,'FLOORED_MODULO',ib,2.),.5))
    ia=math_(N,L,'FLOOR',qa); fa=math_(N,L,'ABSOLUTE',math_(N,L,'SUBTRACT',math_(N,L,'FRACT',qa),.5)); fb=math_(N,L,'ABSOLUTE',math_(N,L,'SUBTRACT',math_(N,L,'FRACT',qb),.5))
    ea=math_(N,L,'MULTIPLY',math_(N,L,'SUBTRACT',.5,fa),w); eb=math_(N,L,'MULTIPLY',math_(N,L,'SUBTRACT',.5,fb),h); e=math_(N,L,'MINIMUM',ea,eb); gro=math_(N,L,'LESS_THAN',e,joint)
    cb=N.new('ShaderNodeCombineXYZ'); L.new(ia,cb.inputs[0]); L.new(ib,cb.inputs[1]); wn=N.new('ShaderNodeTexWhiteNoise'); wn.noise_dimensions='3D'; L.new(cb.outputs[0],wn.inputs[0]); sc=N.new('ShaderNodeSeparateColor'); L.new(wn.outputs['Color'],sc.inputs[0])
    r=ramp(N,[(i/(len(cols)-1),c) for i,c in enumerate(cols)]); L.new(wn.outputs['Value'],r.inputs[0]); hs=N.new('ShaderNodeHueSaturation'); L.new(r.outputs[0],hs.inputs['Color'])
    cl=noise(N,L,g.outputs['Position'],9,5); L.new(math_(N,L,'ADD',1-vary,math_(N,L,'ADD',math_(N,L,'MULTIPLY',sc.outputs[0],vary),math_(N,L,'MULTIPLY',cl,vary))),hs.inputs['Value'])
    mx=N.new('ShaderNodeMix'); mx.data_type='RGBA'; L.new(gro,mx.inputs[0]); L.new(hs.outputs[0],mx.inputs[6]); mx.inputs[7].default_value=rgb(grout); L.new(mx.outputs[2],p.inputs['Base Color'])
    rr=math_(N,L,'ADD',rough[0],math_(N,L,'MULTIPLY',sc.outputs[1],rough[1]-rough[0])); L.new(math_(N,L,'MAXIMUM',rr,math_(N,L,'MULTIPLY',gro,.9)),p.inputs['Roughness']); p.inputs['Coat Weight'].default_value=coat; p.inputs['Coat Roughness'].default_value=.06
    # relief: pillowed edge, tilt and ripple, in metres
    ed=N.new('ShaderNodeMapRange'); ed.interpolation_type='SMOOTHSTEP'; ed.inputs['From Min'].default_value=joint*.6; ed.inputs['From Max'].default_value=joint+.0045; L.new(e,ed.inputs[0])
    ta=math_(N,L,'MULTIPLY',math_(N,L,'SUBTRACT',math_(N,L,'FRACT',qa),.5),math_(N,L,'SUBTRACT',sc.outputs[2],.5)); tb=math_(N,L,'MULTIPLY',math_(N,L,'SUBTRACT',math_(N,L,'FRACT',qb),.5),math_(N,L,'SUBTRACT',sc.outputs[0],.5))
    hgt=math_(N,L,'ADD',ed.outputs[0],math_(N,L,'ADD',math_(N,L,'MULTIPLY',math_(N,L,'ADD',ta,tb),1.6*wob),math_(N,L,'MULTIPLY',noise(N,L,g.outputs['Position'],26,3),.55*wob)))
    bu=N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value=.8; bu.inputs['Distance'].default_value=.0016; L.new(hgt,bu.inputs['Height']); L.new(bu.outputs[0],p.inputs['Normal']); return m
def velvet(name,col,sheen=1.,edge=None):
    m,N,L,p=newmat(name); tc=N.new('ShaderNodeTexCoord'); n=noise(N,L,tc.outputs['Object'],5,5,.8); hs=N.new('ShaderNodeHueSaturation'); hs.inputs['Color'].default_value=rgb(col); L.new(math_(N,L,'ADD',.78,math_(N,L,'MULTIPLY',n,.44)),hs.inputs['Value']); L.new(hs.outputs[0],p.inputs['Base Color'])
    p.inputs['Roughness'].default_value=.78; p.inputs['Sheen Weight'].default_value=sheen; p.inputs['Sheen Roughness'].default_value=.28; c=rgb(edge or col); p.inputs['Sheen Tint'].default_value=tuple(min(1,v*2.2+.12) for v in c[:3])+(1,)
    b=N.new('ShaderNodeBump'); b.inputs['Strength'].default_value=.18; b.inputs['Distance'].default_value=.001; L.new(noise(N,L,tc.outputs['Object'],420,2),b.inputs['Height']); L.new(b.outputs[0],p.inputs['Normal']); return m
def cord(name,col,sc=95):   # paper cord, jute, rush
    m,N,L,p=newmat(name); tc=N.new('ShaderNodeTexCoord'); o=tc.outputs['Object']; p.inputs['Roughness'].default_value=.85
    def wv(ax,s): w=N.new('ShaderNodeTexWave'); w.bands_direction=ax; w.inputs['Scale'].default_value=s; w.inputs['Distortion'].default_value=.9; w.inputs['Detail Scale'].default_value=2; L.new(o,w.inputs[0]); return w.outputs[1]
    h=math_(N,L,'ADD',wv('X',sc),math_(N,L,'MULTIPLY',wv('Y',sc*.5),.6)); hs=N.new('ShaderNodeHueSaturation'); hs.inputs['Color'].default_value=rgb(col); L.new(math_(N,L,'ADD',.68,math_(N,L,'ADD',math_(N,L,'MULTIPLY',h,.16),math_(N,L,'MULTIPLY',noise(N,L,o,9,4),.30))),hs.inputs['Value']); L.new(hs.outputs[0],p.inputs['Base Color'])
    b=N.new('ShaderNodeBump'); b.inputs['Strength'].default_value=.55; b.inputs['Distance'].default_value=.003; L.new(h,b.inputs['Height']); L.new(b.outputs[0],p.inputs['Normal']); return m
Y90=(0,math.pi/2,0)
def plast(tint,nor=.5,flat=.62,val=1.45,sat=.25): return lambda n: pbr(n,'plastered_wall',2.2,tint=tint,sat=sat,val=val,rough=(.75,.95),nor=nor,flat=flat)
def wood(tex,tint,sat=.9,val=1.,gamma=1.,rough=(.3,.55),coat=.05,size=1.5,rot=(0,0,0)): return lambda n: pbr(n,tex,size,rot=rot,tint=tint,sat=sat,val=val,gamma=gamma,rough=rough,coat=coat)
OV={}; ARTC={}; CFG={}
if STYLE=='jap':
    O_=dict(tint='#f4e6d0',sat=.68,val=1.24,gamma=1.08)
    OV={'lime':(lambda n: stone(n,('#bdb6a9','#c8c1b5','#d2ccc0'),('#a79f91','#ddd8ce'),tile=(.9,.9,'xy'),rough=(.35,.5),scale=.9,grout='#a39b8d',vmix=(.25,.2))) if WET else (lambda n: pbr(n,'wood_floor',2.2,sat=.44,val=1.95,gamma=.94,tint='#fbeeda',rough=(.42,.68))),
        'limewx':plast('#f3eadc',.8,.45),'limewz':plast('#f3eadc',.8,.45),'plaster':plast('#fbf4e8'),'ceil':'#f4efe6',
        'cala':lambda n: stone(n,('#cfc8bb','#dad4c8','#e4dfd4'),('#b3aa9a','#ece8df'),rough=(.25,.4),scale=.9,vmix=(.4,.3)),
        'empe':lambda n: stone(n,('#272725','#32312f','#3f3d3a'),('#6a665f','#1b1b1a'),rough=(.38,.55),scale=1.1,vmix=(.35,.5)),
        'trav':lambda n: stone(n,('#a9a294','#b6afa1','#c3bdb0'),('#8f8778','#d1cbc0'),rough=(.45,.6),scale=2.,vmix=(.4,.4)),
        'walnut':wood('silver_oak_veneer_01',**O_),'walnuth':wood('silver_oak_veneer_01',rot=Y90,**O_),'walnutt':wood('silver_oak_veneer_01',rough=(.28,.5),**O_),'walpanel':wood('silver_oak_veneer_01',rot=Y90,**O_),
        'bronzepl':'#cbb894','brass':lambda n: plain(n,'#1d1b19',.42,metal=.7),
        'boucle':'#e6e0d4','boucle2':'#cbc3b4','terr':'#7d8570','linen':'#d9d0c0','olive':'#33373a','dkf':'#4a463f','cognac':lambda n: pbr(n,'fabric_leather_02',.9,sat=.75,val=1.75,rough=(.4,.7)),
        'cer':'#e5dfd3','cerd':'#2c2b29','clay':'#8b8375','rug':'#ddd5c6','runner':'#a89d89','runnerc':'#bdb29e','deck':lambda n: pbr(n,'wood_floor_deck',2.4,tint='#efe3d2',sat=.28,val=1.25,rough=(.6,.9)),'soff':'#c8b797','shade':lambda n: plain(n,'#f6ecd9',.9,emit=1.),
        'oak':lambda n: pbr(n,'wood_floor',2.2,sat=.44,val=1.95,gamma=.94,tint='#fbeeda',rough=(.42,.68)),'herr':lambda n: pbr(n,'wood_floor',2.2,sat=.44,val=1.95,gamma=.94,tint='#fbeeda',rough=(.42,.68)),
        'duvet':'#cfcabc','sheet':'#efeae0','pillowc':'#e6dfd2','sage':'#7f8873','clayf':'#8d9380','sand':'#b9ac95','ink':'#33383a','caramel':'#a59a86','ochre':'#ab9a78','creamb':'#e6dfd1','towel':'#e6e0d4','towelc':'#8d9380','white':'#eee8dc',
        'limewarm':plast('#e6dbc9',.9,.4),'limeblush':plast('#f3ebdf',.7),'archc':plast('#b6bda6',.7),'limesage':plast('#c3cab6',.7),'limeclay':plast('#dccfba',.8),'limedeep':plast('#9c9f8b',.7),'rugs':'#cfc8b6','rugc':'#dcd4c4','rugm':'#b7ad99',
        'trw':lambda n: tiles(n,['#dcd6ca','#e6e1d6','#efebe2'],.05,.20,'xz',grout='#c6beb0',rough=(.15,.32),vary=.07,wob=.35,coat=.2),'trz':lambda n: tiles(n,['#dcd6ca','#e6e1d6','#efebe2'],.05,.20,'yz',grout='#c6beb0',rough=(.15,.32),vary=.07,wob=.35,coat=.2)}
    ARTC={'#a5532f':'#2b2a28','#2a221d':'#8c9080','#c79a5b':'#c4b391','#6b6747':'#2b2a28','#c9b9a2':'#b3ab9b','#4a3a2e':'#6d6a62','#33383d':'#8c9080','#d6a25f':'#c4b391','#b98a45':'#c4b391'}
elif STYLE=='med':
    O_=dict(tint='#efd0a4',sat=.66,val=1.42,gamma=1.02); Z=dict(vary=.16,wob=.9,coat=.5)
    TC=lambda n: tiles(n,['#ab7152','#b97f5f','#c48f70','#b27a5b'],.30,.30,'xy',grout='#cdb79e',rough=(.42,.6),vary=.13,wob=.35,joint=.0035,coat=.05)
    GRN=['#1f4a3c','#2b5e4b','#3a7059','#254f42']; BLU=['#1f4f66','#2b6480','#3c7892','#23586f']; CRM=['#dccdb2','#e8dcc5','#efe6d3','#d6c5a8']
    OV={'lime':(lambda n: stone(n,('#cdbb9c','#d8c8ab','#e2d5bb'),('#b39f7e','#ece1cb'),tile=(.45,.45,'xy'),rough=(.4,.55),scale=1.,grout='#b5a384',vmix=(.3,.3))) if WET else TC,
        'limewx':plast('#f7ecd9',1.3,.25),'limewz':plast('#f7ecd9',1.3,.25),'plaster':plast('#fffaf0',1.1,.35,1.5,.2),'ceil':'#f5efe4',
        'cala':lambda n: stone(n,('#d6c7ab','#e0d3ba','#e9dfca'),('#bfac8b','#f1e9d8'),rough=(.28,.42),scale=1.4,vmix=(.45,.4)),
        'empe':(lambda n: tiles(n,GRN,.10,.10,'wall',grout='#8fa193',**Z)) if ROOM_=='shower' else ((lambda n: tiles(n,BLU,.10,.10,'wall',grout='#9db0b6',**Z)) if ROOM_=='powder' else ((lambda n: stone(n,('#cdb893','#d9c7a5','#e4d5b8'),('#a88f68','#efe4cd'),rough=(.35,.5),scale=2.,vmix=(.5,.4))) if ROOM_ else plast('#f3e4cb',1.3,.25))),
        'trav':lambda n: stone(n,('#cdb893','#d9c7a5','#e4d5b8'),('#a88f68','#efe4cd'),rough=(.42,.6),scale=2.4,vmix=(.6,.5)),
        'walnut':wood('oak_veneer_01',**O_),'walnuth':wood('oak_veneer_01',rot=Y90,**O_),'walnutt':wood('oak_veneer_01',rough=(.35,.6),**O_),'walpanel':plast('#f7ecd9',1.2,.3),
        'bronzepl':'#efe6d6','brass':lambda n: plain(n,'#8f6b3a',.36,metal=1),
        'boucle':lambda n: fabric(n,'#ece2d0','linen'),'boucle2':lambda n: fabric(n,'#d8c6a6','linen'),'terr':'#b0522d','linen':'#d9c8a8','olive':'#2f5870','dkf':'#6a4a33','cognac':lambda n: cord(n,'#c29660'),
        'cer':'#efe6d6','cerd':lambda n: plain(n,'#27536a',.18,coat=.6,bump=(24,.2,.004)),'clay':'#b4633f','rug':lambda n: cord(n,'#c9ad80',60),'runner':'#a24e30','runnerc':'#c2a274','soff':'#eee4d3',
        'deck':lambda n: tiles(n,['#c9b18c','#d4bf9d','#dccaab'],.45,.45,'xy',grout='#a8916e',rough=(.55,.75),vary=.10,wob=.25,joint=.003,coat=0),
        'oak':TC,'herr':TC,'duvet':'#ded0b6','sheet':'#f1eadc','pillowc':'#ebe0cb','sage':'#8a9872','clayf':'#b9643f','sand':'#c6ab80','ink':'#2b526a','caramel':lambda n: fabric(n,'#d8c6a6','linen'),'ochre':'#cf9a45','creamb':lambda n: fabric(n,'#ece2d0','linen'),'towel':'#efe6d5','towelc':'#b9643f','white':'#f1e9da',
        'limewarm':plast('#f0c9a2',1.1,.35),'limeblush':plast('#f8e3cb',1.0),'archc':plast('#d0764a',.9),'limesage':plast('#b9c6a4',1.0),'limeclay':plast('#eab083',1.0),'limedeep':plast('#7fa0a6',.9),'rugs':lambda n: cord(n,'#c9ad80',60),'rugc':lambda n: cord(n,'#d4bb92',60),'rugm':lambda n: cord(n,'#c0a173',60),
        'trw':lambda n: tiles(n,CRM,.10,.10,'xz',grout='#cbbda3',**Z),'trz':lambda n: tiles(n,CRM,.10,.10,'yz',grout='#cbbda3',**Z)}
    ARTC={'#a5532f':'#b9562f','#2a221d':'#2b526a','#c79a5b':'#d9a24e','#6b6747':'#7d8f5f','#c9b9a2':'#d9c19a','#4a3a2e':'#2b526a','#33383d':'#2b526a','#d6a25f':'#d9a24e'}
elif STYLE=='noir':
    O_=dict(tint='#b58a68',sat=.95,val=1.45,gamma=1.0,coat=.22,rough=(.2,.42))
    FL_=lambda n: pbr(n,'herringbone_parquet',1.9,sat=.72,val=.82,gamma=1.15,tint='#cda585',rough=(.20,.42),coat=.15)
    GRN=lambda n: stone(n,('#0e2820','#16382d','#20493b'),('#a7c2ae','#4d7b66'),rough=(.06,.13),scale=1.05,veinw=(.010,.006),vmix=(.62,.5))
    def dk(pl): return lambda n: stone(n,('#3a2e25','#483a2f','#57483a'),('#a07c55','#6e5843'),tile=(1.2,2.8,pl),rough=(.14,.26),scale=1.1,grout='#1f1813',vmix=(.55,.45))
    OV={'lime':(lambda n: stone(n,('#231c17','#2d251e','#392f27'),('#8d6a47','#52412f'),tile=(.9,.9,'xy'),rough=(.14,.26),scale=1.,grout='#1b1511',vmix=(.5,.4))) if WET else FL_,
        'limewx':lambda n: stone(n,('#3b322a','#473d33','#55493d'),('#7b6750','#2e2620'),tile=(1.45,.72,'xz'),rough=(.4,.55),scale=.9,grout='#2a231d',vmix=(.4,.35)),'limewz':lambda n: stone(n,('#3b322a','#473d33','#55493d'),('#7b6750','#2e2620'),tile=(1.45,.72,'yz'),rough=(.4,.55),scale=.9,grout='#2a231d',vmix=(.4,.35)),
        'plaster':plast('#7d8d7a',.7,.5,1.42,.3),'ceil':'#9aa193','cala':lambda n: stone(n,('#ddd5cb','#e9e3da','#f1ece5'),('#5b1f2a','#9a7264'),rough=(.06,.13),scale=.95,veinw=(.040,.010),vmix=(.9,.55)),
        'empe':GRN,'trav':lambda n: stone(n,('#2f1110','#421918','#552321'),('#b99a8b','#733a33'),rough=(.08,.18),scale=1.6,veinw=(.014,.007),vmix=(.75,.6)),
        'walnut':wood('black_oak_veneer',**O_),'walnuth':wood('black_oak_veneer',rot=Y90,**O_),'walnutt':wood('black_oak_veneer',**O_),'walpanel':wood('black_oak_veneer',rot=Y90,**O_),
        'bronzepl':'#8b6a3e','boucle':lambda n: velvet(n,'#551b1a',.7),'boucle2':lambda n: velvet(n,'#4b3a2e'),'terr':lambda n: velvet(n,'#b27a33'),'linen':'#b8a68c','olive':lambda n: velvet(n,'#1f4034'),'dkf':'#2b211b','cognac':lambda n: pbr(n,'fabric_leather_02',.9,sat=.9,val=.55,gamma=1.1,rough=(.25,.5)),
        'cer':'#cdbfab','cerd':'#191513','clay':'#7a2e26','rug':'#b3a189','runner':'#5c221e','runnerc':'#5f2a24','soff':'#4b3a2e','conc':'#5a5048','deck':lambda n: pbr(n,'wood_floor_deck',2.4,tint='#a98468',sat=.6,val=.72,rough=(.5,.85)),
        'oak':FL_,'herr':FL_,'duvet':'#a08b73','sheet':'#e3d9ca','pillowc':'#cdbda6','sage':'#3f5a4b','clayf':'#6f2a24','sand':'#9a8467','ink':'#25323a','caramel':lambda n: velvet(n,'#7a3a22'),'ochre':'#b27a33','creamb':lambda n: velvet(n,'#a08b73',.7),'towel':'#d8cab5','towelc':'#6f2a24','white':'#5b4a40',
        'limewarm':plast('#7a332d',.7,.5,1.2,.3),'limeblush':plast('#a06a55',.7,.55,1.2),'archc':plast('#6b2f27',.7,.5,1.2),'limesage':plast('#5d7561',.7,.5,1.2),'limeclay':plast('#8a4a38',.7,.5,1.2),'limedeep':plast('#3d525a',.7,.5,1.2),'rugs':'#8f8068','rugc':'#a8937a','rugm':'#8a7459','trw':dk('xz'),'trz':dk('yz')}
    ARTC={'#a5532f':'#7a2e26','#2a221d':'#c9a262','#c79a5b':'#c9a262','#6b6747':'#2f5a49','#c9b9a2':'#d8c7ae','#4a3a2e':'#2f5a49','#33383d':'#2f5a49'}
elif STYLE=='klas':   # modern classic: painted panelling, marble, aged brass, walnut furniture, sage and ink
    HB=lambda n: pbr(n,'herringbone_parquet',1.9,sat=.42,val=1.98,gamma=.92,tint='#f3eddb',rough=(.26,.48),coat=.08)
    CL=lambda c,s=.42,sh=.35: (lambda n: cloth(n,c,s,sh))
    CK=lambda n: checker(n,('#e9e3d8','#f2ede4'),('#8f8b80','#a09b8f'),.40)
    def mw(pl): return lambda n: stone(n,('#e6e0d6','#efeae2','#f7f4ee'),('#9a9284','#c2ac86'),tile=(.60,1.22,pl),rough=(.10,.20),scale=.95,grout='#cfc7b8',veinw=(.026,.008),vmix=(.60,.40))
    OV={'lime':CK if WET else HB,'oak':HB,'herr':HB,
        'limewx':plast('#f4ecdf',.25,.85),'limewz':plast('#f4ecdf',.25,.85),'plaster':plast('#f4ecdf',.25,.85),'ceil':'#f6f0e6',
        'cala':lambda n: stone(n,('#e7e1d8','#f1ede6','#f8f5f0'),('#85796a','#bd9c66'),rough=(.06,.13),scale=.85,veinw=(.034,.009),vmix=(.80,.55)),
        'trav':lambda n: stone(n,('#d9ccb6','#e3d8c4','#ece3d2'),('#b59c78','#f3ecdf'),rough=(.16,.28),scale=1.5,vmix=(.5,.4)),
        'trw':mw('xz'),'trz':mw('yz'),
        'deck':lambda n: stone(n,('#a3927a','#b3a38a','#c2b39b'),('#8a7860','#d6c9b3'),tile=(1.2,.60,'xy'),rough=(.38,.55),scale=1.3,grout='#7d705d',vmix=(.45,.4)),
        'walnuth':lambda n: pbr(n,'walnut_veneer',1.6,rot=(0,math.pi/2,0),tint='#e6d3b8',sat=.62,val=1.0,gamma=1.1,rough=(.3,.55)),
        'cognac':lambda n: pbr(n,'fabric_leather_02',.9,sat=.74,val=.86,rough=(.3,.6)),
        'brass':lambda n: plain(n,'#b98f55',.27,metal=1),'bronzepl':'#efe6d8','blk':lambda n: plain(n,'#1d1a17',.4,metal=.5),
        'boucle':CL('#ebe3d5'),'boucle2':CL('#cfc2ad'),'terr':lambda n: velvet(n,'#60735f',.7),'linen':CL('#d8ccb7'),'olive':lambda n: velvet(n,'#2f454e',.7),'dkf':'#3d4746',
        'cer':'#ece5d9','cerd':lambda n: plain(n,'#2f4249',.16,coat=.7,bump=(20,.15,.003)),'clay':lambda n: plain(n,'#7f8f7c',.28,coat=.4,bump=(24,.15,.003)),
        'rug':'#d9cfbf','runner':'#56685c','runnerc':'#c9bda8','soff':'#efe7da','duvet':'#e6dccb','sheet':'#f3ede2','pillowc':'#ebe2d3','sage':'#7f8f7c','clayf':'#5f7468','sand':'#c4b397','ink':'#34484f','caramel':lambda n: velvet(n,'#c3b095',.6),'ochre':'#b79a66','creamb':lambda n: velvet(n,'#d9cbb3',.6),'towel':'#f0e9dd','towelc':'#7f8f7c','white':'#efe7da',
        'rugs':'#c9cfc2','rugm':'#c3b8a2'}
    ARTC={'#a5532f':'#5f7468','#2a221d':'#2f454e','#c79a5b':'#c3a468','#6b6747':'#8fa08c','#c9b9a2':'#d2c3a6','#4a3a2e':'#2f454e','#33383d':'#2f454e','#d6a25f':'#c3a468','#b98a45':'#c3a468'}
def cloth(name,col,size=.42,sh=.35):   # woven linen from a photograph: no rings on rounded cushions
    return pbr(name,'rough_linen',size,tint=col,sat=.10,val=1.62,rough=(.78,1.),nor=1.1,sheen=sh)
def checker(name,a,b,w):   # marble floor in two colours, laid on the diagonal
    m=stone(name,(a[0],a[1],a[1]),('#b7ab98','#d7cbb6'),rough=(.09,.18),scale=1.1,vmix=(.35,.3)); N,L=m.node_tree.nodes,m.node_tree.links; p=next(n for n in N if n.type=='BSDF_PRINCIPLED'); c=p.inputs['Base Color'].links[0].from_socket
    g=N.new('ShaderNodeNewGeometry'); mp=N.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value=(0,0,math.pi/4); mp.inputs['Scale'].default_value=(1/w,)*3; L.new(g.outputs['Position'],mp.inputs[0]); sp=N.new('ShaderNodeSeparateXYZ'); L.new(mp.outputs[0],sp.inputs[0])
    fx,fy=(math_(N,L,'FLOOR',sp.outputs[i]) for i in(0,1)); od=math_(N,L,'FLOORED_MODULO',math_(N,L,'ADD',fx,fy),2.)
    mx=N.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.blend_type='MULTIPLY'; L.new(od,mx.inputs[0]); L.new(c,mx.inputs[6]); mx.inputs[7].default_value=rgb(b[0])
    e=[math_(N,L,'ABSOLUTE',math_(N,L,'SUBTRACT',math_(N,L,'FRACT',sp.outputs[i]),.5)) for i in(0,1)]; gr=math_(N,L,'GREATER_THAN',math_(N,L,'MAXIMUM',*e),.5-.0012/w); m2=N.new('ShaderNodeMix'); m2.data_type='RGBA'; L.new(gr,m2.inputs[0]); L.new(mx.outputs[2],m2.inputs[6]); m2.inputs[7].default_value=rgb('#a79e8f'); L.new(m2.outputs[2],p.inputs['Base Color']); return m
def styled(fn):
    def g(name,*a,**k):
        r=OV.get(name)
        if r is None or getattr(styled,'busy',0): return fn(name,*a,**k)
        if isinstance(r,str): return fn(name,r,*a[1:],**k)
        styled.busy=1
        try: return r(name)
        finally: styled.busy=0
    return g
if OV: stone,plain,pbr,fabric=[styled(f) for f in(stone,plain,pbr,fabric)]
