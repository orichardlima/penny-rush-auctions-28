import asyncio,json,base64,time,sys
from pathlib import Path
from playwright.async_api import async_playwright,expect
AXE=Path('/dev-server/node_modules/axe-core/axe.min.js').read_text()
USER={'id':'00000000-0000-4000-8000-000000000001','email':'a11y-fixture@example.invalid','aud':'authenticated','role':'authenticated','app_metadata':{},'user_metadata':{},'created_at':'2026-01-01T00:00:00Z'}
def token():
 enc=lambda o:base64.urlsafe_b64encode(json.dumps(o).encode()).decode().rstrip('=')
 return enc({'alg':'HS256'})+'.'+enc({'sub':USER['id'],'exp':int(time.time())+3600})+'.fixture'
ADMIN=sys.argv[1]=='admin'
ROUTES=['/dashboard','/admin/parceiros','/admin/central-performance','/admin/pontos-loja'] if ADMIN else ['/dashboard','/afiliado','/minha-parceria','/minha-parceria/encerramento','/meus-contratos','/meus-pontos','/meus-resgates','/loja-show','/loja-show/produto-inexistente','/loja-show/checkout']
async def main():
 async with async_playwright() as p:
  b=await p.chromium.launch();ctx=await b.new_context(viewport={'width':1280,'height':1800})
  writes=[]
  async def mock(route):
   req=route.request;u=req.url;d=[]
   if '/auth/v1/token' in u: d={'access_token':token(),'refresh_token':'x','expires_in':3600,'token_type':'bearer','user':USER}
   elif '/auth/v1/user' in u: d=USER
   elif '/rest/v1/profiles' in u: d={**USER,'user_id':USER['id'],'full_name':'Conta fictícia','is_admin':ADMIN,'profile_complete':True,'bids_balance':5,'cpf':'00000000000'}
   elif '/rest/v1/user_roles' in u: d=[]
   elif req.method not in ['GET','OPTIONS','HEAD'] and '/rpc/' not in u and '/auth/' not in u: writes.append(u)
   accept=req.headers.get('accept','')
   if 'vnd.pgrst.object' in accept and isinstance(d,list): d=None if not d else d[0]
   await route.fulfill(status=200,content_type='application/json',body=json.dumps(d))
  await ctx.route('https://*.supabase.co/**',mock)
  pg=await ctx.new_page();pg.on('pageerror',lambda e:print('PAGEERROR',str(e)[:150]))
  await pg.goto('http://localhost:8080/auth')
  await pg.evaluate("localStorage.setItem('cookie_consent','accepted')")
  await pg.reload(wait_until='load')
  await pg.get_by_label('Digite seu email de acesso',exact=True).fill(USER['email'])
  await pg.get_by_label('Digite sua senha',exact=True).fill('x-fixture')
  await pg.get_by_role('button',name='Entrar',exact=True).click()
  await pg.wait_for_function("location.pathname!=='/auth'",timeout=10000)
  out={}
  for r in ROUTES:
   await pg.evaluate(f"history.pushState({{}},'', '{r}');dispatchEvent(new PopStateEvent('popstate'))")
   await pg.wait_for_function('document.body.innerText.length>100',timeout=10000)
   await pg.wait_for_function('!document.querySelector(".animate-spin")',timeout=10000)
   await pg.add_script_tag(content=AXE)
   res=await pg.evaluate("axe.run(document,{runOnly:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}).then(r=>r.violations.map(v=>({id:v.id,n:v.nodes.length,t:v.nodes.slice(0,5).map(n=>n.target.join(' ')+' :: '+n.html+' :: '+(n.failureSummary||'').split('\\n').slice(1,2).join(''))})))")
   print(r,location:=await pg.evaluate('location.pathname'),[(v['id'],v['n']) for v in res])
   print(' headings',await pg.evaluate("(()=>{const h=Array.from(document.querySelectorAll('h1,h2,h3,h4,h5,h6')).map(e=>Number(e.tagName[1]));const jumps=h.slice(1).map((n,i)=>n-h[i]>1?`${h[i]}->${n}`:null).filter(Boolean);return {h1:h.filter(n=>n===1).length,jumps};})()"))
   if any(v['id']=='aria-hidden-focus' for v in res):
    print('FOCUS_GUARDS',await pg.evaluate("Array.from(document.querySelectorAll('span[aria-hidden=\"true\"][tabindex=\"0\"]')).map(e=>e.parentElement.outerHTML.slice(0,1600))"))
   for v in res:
    for t in v['t']: print('   ',v['id'],t[:220])
   await pg.screenshot(path=f"/tmp/browser/sweep/{r.strip('/').replace('/','_')}.png")
  print('WRITES',writes)
asyncio.run(main())
