import json,os,sys,urllib.request,hashlib
from concurrent.futures import ThreadPoolExecutor as P
UA={'User-Agent':'Mozilla/5.0'}
def get(u): return urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=120).read()
M={k:'2k' for k in 'island_tree_01 pachira_aquatica_01 anthurium_botany_01 fern_02 calathea_orbifolia_01 mid_century_lounge_chair ceramic_vase_01 ceramic_vase_02 ceramic_vase_04 decorative_book_set_01 wine_bottles_01 wooden_bowl_01 wooden_bowl_02 wooden_cutting_board food_pears_asian_01 food_pomegranate_01 lemon tea_set_01 marble_bust_01 chess_set potted_plant_01 potted_plant_02 potted_plant_04 modern_arm_chair_01 wicker_basket_01 standing_picture_frame_01 Ukulele_01 rubber_duck_toy'.split()}
T={'walnut_veneer':'4k','walnut_veneer_02':'2k','marble_01':'4k','rough_linen':'2k','fabric_leather_02':'2k','plastered_wall':'2k','oak_veneer_01':'2k','wood_floor_deck':'2k','knitted_fleece':'2k','wood_floor':'4k','herringbone_parquet':'4k','curly_teddy_natural':'2k','silver_oak_veneer_01':'2k','black_oak_veneer':'2k'}
H={'kloofendal_48d_partly_cloudy_puresky':'4k','belfast_sunset_puresky':'4k','qwantani_dusk_2_puresky':'4k','qwantani_sunset_puresky':'4k'}
jobs=[]
def meta(a): return a,json.loads(get('https://api.polyhaven.com/files/'+a))
with P(12) as p: F=dict(p.map(meta,list(M)+list(T)+list(H)))
for a,r in M.items():
    b=F[a]['blend'][r]['blend']; jobs.append((f'assets/{a}/{a}.blend',b))
    for rel,x in b['include'].items(): assert '..' not in rel and not rel.startswith('/'); jobs.append((f'assets/{a}/{rel}',x))
for a,r in T.items():
    for m,ext in (('Diffuse','jpg'),('nor_gl','jpg'),('Rough','jpg')):
        k=next(x for x in F[a] if x.lower()==m.lower()); jobs.append((f'tex/{a}_{m}.{ext}',F[a][k][r][ext]))
for a,r in H.items(): jobs.append((f'hdri/{a}.hdr',F[a]['hdri'][r]['hdr']))
print(len(jobs),round(sum(x['size'] for _,x in jobs)/1e6),'MB')
def dl(j):
    f,x=j
    if os.path.exists(f) and os.path.getsize(f)==x['size']: return
    assert x['url'].startswith('https://dl.polyhaven.org/'); d=get(x['url'])
    assert hashlib.md5(d).hexdigest()==x['md5'],f
    os.makedirs(os.path.dirname(f),exist_ok=True); open(f,'wb').write(d)
with P(10) as p: list(p.map(dl,jobs))
print('ok')
