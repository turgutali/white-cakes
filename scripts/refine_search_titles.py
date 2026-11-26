#!/usr/bin/env python3
"""Shorten duplicate localized headings and align Journal title/schema text."""
from __future__ import annotations
from html import escape, unescape
from html.parser import HTMLParser
import json, re
from pathlib import Path

ROOT=Path(__file__).resolve().parent.parent
OVERRIDES={
"church-lunch-cake-cebu.html":"Cake for a Family Lunch After Church in Cebu: When to Order",
"church-lunch-cake-cebu-ceb.html":"Kanus-a Mag-order og Cake para sa Family Lunch Human sa Simbahan sa Cebu",
"church-lunch-cake-cebu-tagalog.html":"Kailan Mag-order ng Cake para sa Tanghalian Pagkatapos ng Simbahan sa Cebu",
"weekday-cake-cebu.html":"When to Order a Cake for a Weekday Celebration in Cebu",
"weekday-cake-cebu-ceb.html":"Kanus-a Mag-order og Cake sa Adlaw nga Trabaho sa Cebu",
"weekday-cake-cebu-tagalog.html":"Kailan Mag-order ng Cake para sa Selebrasyon sa Araw ng Trabaho sa Cebu",
"hand-piped-cake-cebu.html":"When to Order a Hand-Piped Cake in Cebu",
"hand-piped-cake-cebu-ceb.html":"Kanus-a Mag-order og Custom Cake nga Hand-Piped sa Cebu",
"hand-piped-cake-cebu-tagalog.html":"Kailan Mag-order ng Custom Cake na May Hand-Piped Design sa Cebu",
"outdoor-cake-cebu.html":"When to Order a Cake for an Outdoor Cebu Celebration",
"outdoor-cake-cebu-ceb.html":"Kanus-a Mag-order og Cake para sa Outdoor nga Selebrasyon sa Cebu",
"outdoor-cake-cebu-tagalog.html":"Kailan Mag-order ng Cake para sa Outdoor Celebration sa Cebu",
"company-milestone-cake-cebu.html":"When to Order a Cake for a Company Milestone in Cebu",
"company-milestone-cake-cebu-ceb.html":"Kanus-a Mag-order og Cake para sa Milestone sa Kompanya sa Cebu",
"company-milestone-cake-cebu-tagalog.html":"Kailan Mag-order ng Cake para sa Okasyon ng Kumpanya sa Cebu",
"surprise-cake-cebu.html":"When to Order a Surprise Cake in Cebu",
"surprise-cake-cebu-ceb.html":"Kanus-a Mag-order og Surprise Cake sa Cebu",
"surprise-cake-cebu-tagalog.html":"Kailan Mag-order ng Surprise Cake sa Cebu",
"cake-inscription-cebu.html":"When to Order a Cake with an Inscription in Cebu",
"cake-inscription-cebu-ceb.html":"Kanus-a Mag-order og Cake nga Adunay Mensahe sa Cebu",
"cake-inscription-cebu-tagalog.html":"Kailan Mag-order ng Cake na May Mensahe sa Cebu",
"birthday-cake-planning-cebu.html":"When to Order a Birthday Cake in Cebu",
"birthday-cake-planning-cebu-ceb.html":"Kanus-a Mag-order og Birthday Cake sa Cebu",
"birthday-cake-planning-cebu-tagalog.html":"Kailan Mag-order ng Birthday Cake sa Cebu",
"signature-marble-cake-cebu.html":"When to Order Signature Marble Cake in Cebu",
"signature-marble-cake-cebu-ceb.html":"Kanus-a Mag-order og Signature Marble Cake sa Cebu",
"signature-marble-cake-cebu-tagalog.html":"Kailan Mag-order ng Signature Marble Cake sa Cebu",
"buttercream-cake-planning-cebu.html":"When to Order a Buttercream Cake in Cebu",
"buttercream-cake-planning-cebu-ceb.html":"Kanus-a Mag-order og Buttercream Cake sa Cebu",
"buttercream-cake-planning-cebu-tagalog.html":"Kailan Mag-order ng Buttercream Cake sa Cebu",
"marble-cake-cebu.html":"When to Order a Marble Cake in Cebu",
"marble-cake-cebu-ceb.html":"Kanus-a Mag-order og Marble Cake sa Cebu",
"marble-cake-cebu-tagalog.html":"Kailan Mag-order ng Marble Cake sa Cebu",
"ofw-welcome-home-cake-messages-cebu-ceb.html":"20 ka Mensahe sa Welcome Home Cake para sa OFW nga Mopauli",
"ofw-welcome-home-cake-messages-cebu-tagalog.html":"20 Mensahe sa Welcome Home Cake para sa Umuuwi na OFW",
"new-colleague-welcome-cake-messages-cebu-ceb.html":"Unsa'y Isulat sa Welcome Cake para sa Bag-ong Kauban",
"cake-delivery-cebuano.html":"Paghatod og Cake sa Metro Cebu: Sakop nga Lugar ug Proseso",
"how-to-brief-a-custom-cake-cebu.html":"How to Brief a Custom Cake in Cebu (Photo Tips)",
"barangay-fiesta-cake-cebu-tagalog.html":"Cake sa Fiesta sa Cebu: Plano para sa Pagtitipon",
"paghahatid-cake-cebu.html":"Cake Delivery sa Metro Cebu: Sakop na Lugar at Proseso",
}
LOCAL={
"bento-cakes-cebu-ceb/index.html":"Bento Cake sa Cebu: Gamay nga Cake para sa Duha",
"bento-cakes-cebu-tagalog/index.html":"Bento Cake sa Cebu para sa Dalawa",
"bouquet-cakes-cebu-ceb/index.html":"Bouquet Cake sa Cebu: Bulak nga Buttercream",
"bouquet-cakes-cebu-tagalog/index.html":"Bouquet Cake sa Cebu: Cake na Parang Bulaklak",
"anniversary-cakes-cebu-ceb/index.html":"Anniversary Cake sa Cebu: Bouquet o Marble",
"anniversary-cakes-cebu-tagalog/index.html":"Anniversary Cake sa Cebu: Bouquet o Marble na Disenyo",
"corporate-cake-orders-cebu-ceb/index.html":"Corporate Cake sa Cebu para sa Opisina",
"corporate-cake-orders-cebu-tagalog/index.html":"Cake para sa Order ng Opisina sa Cebu",
"about-ceb/index.html":"Mahitungod sa The White Cakes sa Cebu",
"about-tagalog/index.html":"Tungkol sa The White Cakes sa Cebu",
}
class Reader(HTMLParser):
 def __init__(self):super().__init__();self.on=False;self.parts=[]
 def handle_starttag(self,t,a):
  if t=="h1":self.on=True
 def handle_endtag(self,t):
  if t=="h1":self.on=False
 def handle_data(self,d):
  if self.on:self.parts.append(d)
def set_meta(s,attr,key,val):
 p=rf'(<meta\s+{attr}="{re.escape(key)}"\s+content=")[^"]*(")'
 if re.search(p,s,re.I):return re.sub(p,lambda m:m.group(1)+escape(val,quote=True)+m.group(2),s,count=1,flags=re.I)
 return s.replace("</head>",f'  <meta {attr}="{key}" content="{escape(val,quote=True)}">\n</head>',1)
def apply(path,override=None):
 s=path.read_text(encoding="utf-8");before=s
 if override:s=re.sub(r'(<h1\b[^>]*>).*?(</h1>)',lambda m:m.group(1)+escape(override)+m.group(2),s,count=1,flags=re.I|re.S)
 r=Reader();r.feed(s);title=" ".join(unescape("".join(r.parts)).split())
 if not title:return False
 s=re.sub(r'<title>.*?</title>',f'<title>{escape(title)}</title>',s,count=1,flags=re.I|re.S)
 s=set_meta(s,"property","og:title",title);s=set_meta(s,"name","twitter:title",title)
 def sync(m):
  try:d=json.loads(m.group(1))
  except json.JSONDecodeError:return m.group(0)
  def walk(x):
   if isinstance(x,dict):
    typ=x.get('@type',[]); typ=[typ] if isinstance(typ,str) else typ
    if set(typ)&{'Article','BlogPosting','NewsArticle'}:x['headline']=title
    if 'WebPage' in typ:x['name']=title
    for k,v in list(x.items()):
     if isinstance(v,(dict,list)):x[k]=walk(v)
   elif isinstance(x,list):return [walk(v) for v in x]
   return x
  return '<script type="application/ld+json">'+json.dumps(walk(d),ensure_ascii=False)+'</script>'
 s=re.sub(r'<script\s+type="application/ld\+json">(.*?)</script>',sync,s,flags=re.I|re.S)
 if s!=before:path.write_text(s,encoding="utf-8");return True
 return False
def main():
 n=0
 for p in (ROOT/'journal').glob('*.html'):
  if p.name!='index.html':n+=apply(p,OVERRIDES.get(p.name))
 for rel,h in LOCAL.items():n+=apply(ROOT/rel,h)
 print('Refined',n,'journal/service/about title groups')
if __name__=='__main__':main()
