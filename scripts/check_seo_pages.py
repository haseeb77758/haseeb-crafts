"""Read-only validation of public sitemap and independently served pages."""
from pathlib import Path
from urllib.parse import urlsplit
from lxml import etree, html
import json
ROOT=Path(__file__).resolve().parents[1]
ORIGIN='https://haseebcrafts.com'
urls=etree.parse(str(ROOT/'sitemap.xml')).xpath('//*[local-name()="loc"]/text()')
assert len(urls)==len(set(urls)), 'Duplicate sitemap URL'
titles=set(); descriptions=set()
services=['website-development','wordpress-elementor','motion-graphics','video-editing','branding-identity','social-media-design','chrome-extensions','web-apps','ai-assistants','desktop-software','automation','ecommerce']
for slug in services: assert ORIGIN+'/services/'+slug+'/' in urls, slug
for url in urls:
    assert url.startswith(ORIGIN+'/'),url
    path=ROOT/urlsplit(url).path.lstrip('/')/'index.html'
    doc=html.parse(str(path))
    title=doc.xpath('//title/text()')
    desc=doc.xpath('//meta[@name="description"]/@content')
    assert len(title)==1 and title[0].strip() and title[0] not in titles,path
    assert len(desc)==1 and desc[0].strip() and desc[0] not in descriptions,path
    titles.add(title[0]); descriptions.add(desc[0])
    assert doc.xpath('//link[@rel="canonical"]/@href')==[url],path
    assert len(doc.xpath('//h1'))==1,path
    assert not any('noindex' in t.lower() for t in doc.xpath('//meta[@name="robots"]/@content')),path
    for sc in doc.xpath('//script[@type="application/ld+json"]'): json.loads(sc.text)
    for link in doc.xpath('//a/@href'):
        z=urlsplit(link)
        if z.path.startswith('/services/') and z.path.endswith('/') and z.netloc in ('','haseebcrafts.com'):
            assert (ROOT/z.path.lstrip('/')/'index.html').is_file(),(path,link)
print(f'PASS: {len(urls)} unique public URL metadata, canonicals, heading counts, JSON-LD and service-page links; all 12 services in sitemap.')
