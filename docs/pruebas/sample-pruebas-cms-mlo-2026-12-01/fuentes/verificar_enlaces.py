from pathlib import Path
import urllib.request,json,concurrent.futures
ROOT=Path(__file__).resolve().parents[1]
urls=['https://mlo.1siete.tech/login','https://mlo-enrichment.vercel.app/login','https://expo.dev/artifacts/eas/YrgMB5lVRkY8S0pQLmB4bPtAHpiwYMudcJpH7k7QGBQ.apk']
for vid in ['lr9p3YHVfJI','0BstRqp6Svg','_F4MTXXydWA','9KkbQIkJOu0']:
    urls.append('https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v='+vid+'&format=json')
def one(url):
    try:
        req=urllib.request.Request(url,method='HEAD' if url.endswith('.apk') else 'GET',headers={'User-Agent':'Mozilla/5.0'})
        with urllib.request.urlopen(req,timeout=20) as r:
            data=r.read(200000) if 'oembed' in url else b''
            obj={'url':url,'status':r.status,'final':r.url}
            if data:
                raw=json.loads(data); obj['titulo']=raw.get('title'); obj['autor']=raw.get('author_name')
            return obj
    except Exception as e:
        return {'url':url,'error':str(e)}
results=list(concurrent.futures.ThreadPoolExecutor(max_workers=7).map(one,urls))
(ROOT/'fuentes/verificacion_enlaces.json').write_text(json.dumps(results,ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps(results,ensure_ascii=False))
