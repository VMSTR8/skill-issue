import re,html
R=lambda f:open(f,errors='ignore').read()
T=lambda f:re.sub(r'\s+',' ',html.unescape(re.sub(r'<[^>]+>',' ',re.sub(r'<(script|style).*?</\1>','',R(f),flags=re.S))))
for f,n in (('help_home.html',2500),('sig.html',1200),('pryd.html',1200)): print('##',f,T(f)[:n],'\n')
h=R('help_chars.html'); c=sorted(set(re.findall(r'/en/characters/([^"/?#]+)',h))); print('help chars',len(c),c)
r=R('rhi.html'); i=r.lower().find('prydwen'); print('## rhikaku',[ (html.unescape(re.sub('<[^>]+>','',b)).strip()[:70],a) for a,b in re.findall(r'<a[^>]+href="(https?://[^"]+)"[^>]*>(.*?)</a>',r,re.S) if 'rhikaku' not in a][:45])
m=R('help_map.xml'); print(m[:300],sorted(set(re.findall(r'<lastmod>([^<]+)',m)))[-3:])
print('kon gfl2 pages',len(re.findall(r'<loc>[^<]*gfl2[^<]*guide',R('kon.xml'))))
print(R('iop.json')[:900])
