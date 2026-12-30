import json, sys, base64, urllib.request, concurrent.futures as cf, os, time
API="https://generativelanguage.googleapis.com/v1beta/models/%s:generateContent"
def gen(job):
    out=job['out']
    if os.path.exists(out) and not job.get('force'): return out+' (skip)'
    parts=[]
    for ref in job.get('refs',[]):
        parts.append({"inline_data":{"mime_type":"image/jpeg","data":base64.b64encode(open(ref,'rb').read()).decode()}})
    parts.append({"text":job['prompt']})
    body={"contents":[{"parts":parts}],"generationConfig":{"responseModalities":["IMAGE"],"imageConfig":{"aspectRatio":job.get('ar','16:9'),"imageSize":job.get('size','2K')}}}
    model=job.get('model','gemini-3-pro-image')
    for attempt in range(4):
        try:
            req=urllib.request.Request(API%model,data=json.dumps(body).encode(),headers={"Content-Type":"application/json","x-goog-api-key":"dummy"})
            r=json.load(urllib.request.urlopen(req,timeout=300))
            for c in r.get('candidates',[]):
                for p in c.get('content',{}).get('parts',[]):
                    d=p.get('inlineData') or p.get('inline_data')
                    if d:
                        open(out,'wb').write(base64.b64decode(d['data'])); return out+' ok'
            err=json.dumps(r)[:300]
        except Exception as e:
            err=str(e)[:300]
            try: err+=e.read().decode()[:300]
            except: pass
        time.sleep(5*(attempt+1))
    return out+' FAIL '+err
jobs=json.load(open(sys.argv[1]))
with cf.ThreadPoolExecutor(int(sys.argv[2]) if len(sys.argv)>2 else 6) as ex:
    for r in ex.map(gen,jobs): print(r,flush=True)
