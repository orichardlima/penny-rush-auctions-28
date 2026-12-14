import asyncio,json,base64,time
from playwright.async_api import async_playwright,expect
USER={'id':'00000000-0000-4000-8000-000000000001','email':'a11y-fixture@example.invalid','aud':'authenticated','role':'authenticated','app_metadata':{},'user_metadata':{},'created_at':'2026-01-01T00:00:00Z'}
def token():
 enc=lambda o:base64.urlsafe_b64encode(json.dumps(o).encode()).decode().rstrip('=')
 return enc({'alg':'HS256'})+'.'+enc({'sub':USER['id'],'exp':int(time.time())+3600})+'.fixture'
AUC={'id':'a1','title':'Produto teste','description':'x','image_url':None,'current_price':1.23,'market_value':500,'status':'active','time_left':15,'ends_at':None,'starts_at':'2026-12-13T00:00:00Z','total_bids':12,'participants_count':3,'bid_increment':0.01,'bid_cost':1,'created_at':'2026-12-13T00:00:00Z'}
async def main():
 async with async_playwright() as p:
  b=await p.chromium.launch();ctx=await b.new_context(viewport={'width':1280,'height':1800})
  bids=[]
  async def mock(route):
   req=route.request;u=req.url;d=[]
   if '/auth/v1/token' in u: d={'access_token':token(),'refresh_token':'x','expires_in':3600,'token_type':'bearer','user':USER}
   elif '/auth/v1/user' in u: d=USER
   elif '/rest/v1/profiles' in u: d={**USER,'user_id':USER['id'],'full_name':'Conta fictícia','is_admin':False,'profile_complete':True,'bids_balance':50}
   elif '/rest/v1/auctions' in u: d=[AUC]
   elif '/rpc/place_bid' in u: bids.append(1); await asyncio.sleep(0.4); d={'success':True}
   if 'vnd.pgrst.object' in req.headers.get('accept','') and isinstance(d,list): d=d[0] if d else None
   await route.fulfill(status=200,content_type='application/json',body=json.dumps(d))
  await ctx.route('https://*.supabase.co/**',mock)
  pg=await ctx.new_page()
  await pg.goto('http://localhost:8080/auth')
  await pg.get_by_label('Digite seu email de acesso',exact=True).fill(USER['email'])
  await pg.get_by_label('Digite sua senha',exact=True).fill('x')
  await pg.get_by_role('button',name='Entrar',exact=True).click()
  await pg.wait_for_function("location.pathname!=='/auth'")
  await pg.goto('http://localhost:8080/leiloes')
  btn=pg.get_by_role('button',name='Dar lance de R$ 1,00 no leilão Produto teste',exact=True)
  await expect(btn).to_be_enabled()
  await btn.focus(); await pg.keyboard.press('Enter')
  await expect(pg.get_by_role('button',name='Processando lance...',exact=True)).to_be_visible()
  await pg.keyboard.press('Enter')  # pressed again while processing: ignored by the existing guard
  await expect(btn).to_be_enabled()
  print('after enter x2 during processing:',len(bids))
  t0=await pg.evaluate('Date.now()'); await pg.wait_for_function(f'Date.now()-{t0}>2100')  # existing 2 s page guard, unchanged
  await btn.focus(); await pg.keyboard.press('Space'); await expect(pg.get_by_role('button',name='Processando lance...',exact=True)).to_be_visible(); await expect(btn).to_be_enabled()
  print('after space:',len(bids))
  t0=await pg.evaluate('Date.now()'); await pg.wait_for_function(f'Date.now()-{t0}>2100')  # existing 2 s page guard, unchanged
  await btn.focus(); await pg.keyboard.down('Enter'); await pg.keyboard.up('Enter'); await expect(pg.get_by_role('button',name='Processando lance...',exact=True)).to_be_visible(); await expect(btn).to_be_enabled()
  assert len(bids)==3,bids
  print('ok: one bid per key press, consecutive bids still allowed')
asyncio.run(main())
