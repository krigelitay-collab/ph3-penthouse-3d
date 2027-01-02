# builds scr_klas/scene.py: the shared parts come from scr/scene.py, the new plan and its furniture from public.py
L=open('scr/scene.py').read().split('\n'); g=lambda a,b: '\n'.join(L[a-1:b])
head=g(1,28).replace("json.load(open('plan.json'))","json.load(open('plan2.json'))").replace("{'bed3':2.1,'mamad':1.9}","{'dress':1.5,'msuite':1.9,'master':.9}")
pub=open('scr_klas/public.py').read(); A,B,C=pub.split('#@@')
ter=g(343,10**6); i=ter.index('if ROOM: exec(')
out='\n'.join([head,"exec(open(os.path.join(os.environ['SCR'],'klas.py')).read())" if 0 else '',g(29,45),
  '# helpers that the mouldings need',g(81,85).replace('x=snap(x) if y>2.68 else x','pass'),"exec(open(os.path.join(os.environ['SCR'],'klas.py')).read())",
  '# walls',A,g(61,63),g(68,68),g(77,80).replace('x=snap(x)','pass'),g(86,86),"exec(open(os.path.join(os.environ['SCR'],'forms.py')).read())",
  g(100,105),g(109,134),g(158,164),g(173,181),g(192,193),g(206,213),g(221,229),g(234,235),'SC=(5.55,6.55)',g(243,253),g(256,269),"RUG=fabric('rug','#d9ccb8')",g(275,281),g(310,312),g(319,323),g(330,341),
  "SHD=plain('shade','#f2e3cb',.9,emit=1.0*K)",'# ---------- the public rooms',B,ter[:i],C,ter[i:].replace("'rooms.py'","'rooms_k.py'")])
out=out.replace('(-.25,3.2,1.39,8.38),(2.95,9.57,-.25,8.38),(9.45,22.34,-.75,8.38)','(-.25,2.95,1.39,8.38),(2.95,9.57,-.25,8.38),(9.57,22.34,-.75,8.38)') # NOOVER
out=out.replace('# ---------- render',"HALL=('hall',)\n# ---------- render",1)
out=out.replace('white_balance_tint=10',"white_balance_tint=float(os.environ.get('TINT',10 if NIGHT or ROOM in HALL else (5 if DAY else -6)))")
out=out.replace('5900 if DAY else 5600','(5300 if ROOM in HALL else 5900) if DAY else (4900 if ROOM in HALL else 5350)')
a_='flutes(-.8,5.95,14.9,0,H-.06,WAL,p=.09,s=-1)'; assert a_ in out; out=out.replace(a_,"wall_('S',-.8,5.95,14.9,n=6,top=H-.06,mat=PNTD)")
a_="{'noir':.55,'med':.08}.get(STYLE,0)"; assert a_ in out; out=out.replace(a_,'((-.55 if NIGHT else 0) if not os.environ.get("EXP") else 0)')
out=out.replace("cy.device='GPU'","cy.device=os.environ.get('DEV','GPU')")
open('scr_klas/scene.py','w').write(out); import ast; ast.parse(out); print('scene.py',len(out))

s=open('scr_klas/rooms.py').read(); h=s[:s.index("if ROOM in('entry','hall'):")]; a=s.index("TRW=stone('trw'"); b=s.index("if ROOM=='shower':"); r=h+s[a:b]+open('scr_klas/newrooms.py').read(); ast.parse(r); open('scr_klas/rooms_k.py','w').write(r)
