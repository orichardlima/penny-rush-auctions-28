import asyncio,json,sys
from pathlib import Path
from playwright.async_api import async_playwright
AXE=Path('/dev-server/node_modules/axe-core/axe.min.js').read_text()
ROUTES=['/','/leiloes','/como-funciona','/pacotes','/vencedores','/auth','/parceiro','/loja-show','/termos','/privacidade','/faq','/contato','/downloads','/guia-parceiro','/reset-password','/acessibilidade','/rota-inexistente']
PKG=[{'id':'p1','name':'Iniciante','bids_count':15,'price':15,'original_price':20,'is_popular':False,'features':['15 lances'],'icon':'Zap','is_active':True,'sort_order':1}]
AUC=[{'id':'a1','title':'Produto teste','description':'Descrição','image_url':None,'current_price':1.23,'market_value':500,'status':'active','time_left':10,'ends_at':None,'starts_at':'2026-12-13T00:00:00Z','total_bids':12,'participants_count':3,'bid_increment':0.01,'bid_cost':1,'last_bidders':[],'winner_name':None,'created_at':'2026-12-13T00:00:00Z'}]
async def main():
 dark=len(sys.argv)>1 and sys.argv[1]=='dark'
 async with async_playwright() as p:
  b=await p.chromium.launch()
  mob=len(sys.argv)>1 and sys.argv[1]=='mobile'
  ctx=await b.new_context(viewport={'width':320,'height':900} if mob else {'width':1280,'height':1800},color_scheme='dark' if dark else 'light')
  async def mock(route):
   u=route.request.url;d=[]
   if 'bid_packages' in u: d=PKG
   elif '/rest/v1/auctions' in u: d=AUC
   await route.fulfill(status=200,content_type='application/json',body=json.dumps(d))
  await ctx.route('https://*.supabase.co/**',mock)
  pg=await ctx.new_page()
  out={}
  for r in ROUTES:
   await pg.goto('http://localhost:8080'+r,wait_until='load')
   await pg.wait_for_function('document.body.innerText.length>200',timeout=8000)
   if dark: await pg.evaluate("document.documentElement.classList.add('dark')")
   await pg.add_script_tag(content=AXE)
   res=await pg.evaluate("axe.run(document,{runOnly:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}).then(r=>r.violations.map(v=>({id:v.id,n:v.nodes.length,t:v.nodes.slice(0,4).map(n=>n.target.join(' ')+' :: '+(n.failureSummary||'').split('\\n').slice(1,2).join(''))})))")
   nm=await pg.locator('main').count();print(' mains',nm)
   hi=await pg.evaluate("(()=>{const h=Array.from(document.querySelectorAll('h1,h2,h3,h4,h5,h6')).map(e=>Number(e.tagName[1]));const jumps=h.slice(1).map((n,i)=>n-h[i]>1?`${h[i]}->${n}`:null).filter(Boolean);return {h1:h.filter(n=>n===1).length,jumps};})()")
   print(' headings',hi)
   ov=await pg.evaluate('document.documentElement.scrollWidth>innerWidth')
   out[r]=res;print(r,'overflow' if ov else '',[(v['id'],v['n']) for v in res])
  Path('/tmp/browser/sweep/out.json').write_text(json.dumps(out,ensure_ascii=False,indent=1))
asyncio.run(main())
