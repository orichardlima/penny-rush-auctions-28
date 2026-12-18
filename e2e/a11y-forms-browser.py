import asyncio,json,base64,time
from pathlib import Path
from playwright.async_api import async_playwright,expect
ROOT=Path('/tmp/browser/a11y-forms-regression')
ROOT.mkdir(parents=True,exist_ok=True)
AXE=Path('/dev-server/node_modules/axe-core/axe.min.js').read_text()
USER={'id':'00000000-0000-4000-8000-000000000001','email':'a11y-fixture@example.invalid','aud':'authenticated','role':'authenticated','app_metadata':{},'user_metadata':{},'created_at':'2026-01-01T00:00:00Z','factors':[{'id':'fixture-factor','factor_type':'totp','status':'verified'}]}
def token():
 enc=lambda o:base64.urlsafe_b64encode(json.dumps(o).encode()).decode().rstrip('=')
 return enc({'alg':'HS256'})+'.'+enc({'sub':USER['id'],'exp':int(time.time())+3600,'aal':'aal2','amr':[{'method':'totp','timestamp':int(time.time())}]})+'.fixture-not-a-real-signature'
async def main():
 async with async_playwright() as p:
  b=await p.chromium.launch(headless=True)
  ctx=await b.new_context(viewport={'width':1280,'height':1800})
  mode={'value':'public'}; writes=[]
  async def mock(route):
   req=route.request;url=req.url
   data=[]
   if '/auth/v1/token' in url: data={'access_token':token(),'refresh_token':'fixture-not-real','expires_in':3600,'token_type':'bearer','user':USER}
   elif '/auth/v1/user' in url: data=USER
   elif '/rest/v1/profiles' in url: data={**USER,'user_id':USER['id'],'full_name':'Conta fictícia de revisão','is_admin':False,'profile_complete':mode['value']!='incomplete','bids_balance':0}
   elif '/rest/v1/user_roles' in url: data={'role':'finance_director'}
   elif '/functions/v1/check-availability' in url: data={'available':True,'exists':False}
   elif '/rpc/finance_get_overview' in url: data={}
   elif '/rpc/finance_list_partner_withdrawals' in url: data=[{'id':'fixture-withdrawal','name':'Parceiro fictício','plan_name':'Plano teste','amount':100,'net_amount':90,'status':'PENDING','requested_at':'2026-12-14T00:00:00Z','holder_name':'Parceiro fictício','pix_key':'fixture@example.invalid'}]
   elif '/rpc/finance_review_' in url: writes.append(url);data={'success':True}
   elif '/rpc/' in url: data=[]
   elif req.method not in ['GET','OPTIONS']: writes.append(url)
   await route.fulfill(status=200,content_type='application/json',body=json.dumps(data))
  # Every request to the external backend is mocked, including authentication.
  await ctx.route('https://*.supabase.co/**',mock)
  page=await ctx.new_page();page.on('pageerror',lambda e: print('PAGEERROR',str(e)))
  async def axe(label):
   await page.add_script_tag(content=AXE)
   res=await page.evaluate("axe.run(document,{runOnly:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}).then(r=>r.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))})))")
   if res: raise AssertionError('Accessibility violations in '+label+': '+json.dumps(res))
   (ROOT/(label+'.json')).write_text(json.dumps(res,ensure_ascii=False,indent=2));print('AXE',label,[(v['id'],len(v['nodes'])) for v in res])
  try:
   await page.goto('http://localhost:8080/auth',wait_until='domcontentloaded')
   await page.get_by_role('tab',name='Cadastrar',exact=True).click()
   await expect(page.get_by_role('button',name='Pessoa Física (CPF)',exact=True)).to_be_visible()
   day=page.get_by_role('combobox',name='Dia de nascimento',exact=True)
   await day.focus();await page.keyboard.press('Space')
   await expect(page.get_by_role('option',name='1',exact=True)).to_be_visible()
   await page.keyboard.press('Escape');await expect(day).to_be_focused()
   await page.get_by_role('button',name='Pessoa Jurídica (CNPJ)',exact=True).click()
   await expect(page.get_by_label('Razão Social *',exact=True)).to_be_visible()
   await expect(day).to_be_hidden()
   await page.get_by_role('button',name='Pessoa Física (CPF)',exact=True).click()
   for name,value in [('Digite seu nome completo','Pessoa de teste'),('Digite seu CPF','11111111111'),('Digite seu telefone com DDD','11999999999'),('Digite seu CEP','01001000'),('Digite sua rua ou avenida','Rua teste'),('Digite o número do endereço','1'),('Digite seu bairro','Centro'),('Digite sua cidade','São Paulo'),('Digite seu estado (UF)','SP'),('Digite seu email para criar a conta','teste@example.invalid'),('Crie uma senha segura com no mínimo 6 caracteres','fixture-password')]:
    await page.get_by_label(name,exact=True).fill(value)
   await page.get_by_role('button',name='Cadastrar',exact=True).click()
   await expect(page.get_by_text('Revise os campos indicados antes de continuar.',exact=True)).to_be_visible()
   await page.get_by_label('Digite seu CPF',exact=True).focus()
   print('ERROR DESCRIPTION',await page.get_by_label('Digite seu CPF',exact=True).get_attribute('aria-describedby'))
   await axe('signup-errors')
   await page.screenshot(path=str(ROOT/'signup-errors.png'))
   print('check 1 ok: keyboard select, escape focus, PF/PJ and invalid form, no signup')
   await page.get_by_role('tab',name='Entrar',exact=True).click()
   await page.get_by_label('Digite seu email de acesso',exact=True).fill(USER['email'])
   await page.get_by_label('Digite sua senha',exact=True).fill('fixture-password')
   mode['value']='finance'
   await page.get_by_role('button',name='Entrar',exact=True).click()
   await expect(page.get_by_role('heading',name='Painel Financeiro',exact=True)).to_be_visible()
   card=page.get_by_role('button').filter(has_text='Aguardando análise')
   await card.focus();await page.keyboard.press('Enter')
   await expect(page.get_by_role('tab',name='Saques e repasses',exact=True)).to_have_attribute('data-state','active')
   table=page.get_by_role('table',name='saques parceiros',exact=True)
   await expect(table.get_by_text('Parceiro fictício',exact=True).first).to_be_visible()
   await axe('finance-withdrawals')
   await table.get_by_role('button',name='Recusar',exact=True).click()
   dlg=page.get_by_role('dialog',name='Recusar saque',exact=True)
   await expect(dlg).to_be_visible();await expect(dlg.get_by_label('Motivo da recusa (obrigatório)',exact=True)).to_be_visible()
   await page.keyboard.press('Escape');await expect(dlg).to_be_hidden()
   await page.get_by_role('tab',name='Contratos',exact=True).click()
   await expect(page.get_by_role('combobox',name='Tipo de conta',exact=True)).to_be_visible()
   await page.get_by_label('Buscar nome, e-mail, documento ou PIX',exact=True).fill('Sem resultados')
   await expect(page.get_by_text('Nada encontrado com esses filtros',exact=True)).to_be_visible()
   await axe('finance-contracts')
   await page.screenshot(path=str(ROOT/'finance.png'))
   print('check 2 ok: keyboard dashboard card, named filters, reject dialog escape, empty results')
   mode['value']='incomplete'
   await page.goto('http://localhost:8080/complete-profile',wait_until='domcontentloaded')
   await expect(page.get_by_role('button',name='Concluir cadastro',exact=True)).to_be_visible()
   await expect(page.get_by_role('main')).to_have_count(1)
   await axe('complete-profile')
   await page.get_by_role('button',name='Pessoa Jurídica (CNPJ)',exact=True).click()
   await expect(page.get_by_label('Razão Social *',exact=True)).to_be_visible()
   await expect(page.get_by_role('combobox',name='Dia de nascimento',exact=True)).to_be_hidden()
   await axe('complete-profile-pj')
   await page.set_viewport_size({'width':390,'height':844})
   await expect(page.get_by_role('button',name='Concluir cadastro',exact=True)).to_be_visible()
   if not await page.evaluate('document.documentElement.scrollWidth <= innerWidth'): raise AssertionError('Mobile horizontal overflow')
   await page.screenshot(path=str(ROOT/'complete-profile-mobile.png'))
   print('check 4 ok: completion form PF/PJ, single main, mobile without horizontal overflow; fixtures only')
   if writes: raise AssertionError('Unexpected mocked write '+str(writes))
   print('check 3 ok: no financial write, no real sign-in or signup; fixtures only')
  except Exception:
   print(await page.locator('body').aria_snapshot());await page.screenshot(path=str(ROOT/'failure.png'));raise
  await b.close()
asyncio.run(main())
