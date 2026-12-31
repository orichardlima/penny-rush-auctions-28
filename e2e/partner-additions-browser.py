"""UI regression: every external request is mocked; no real login, PIX, or financial write."""
import asyncio, base64, json, time
from pathlib import Path
from urllib.parse import urlsplit
from playwright.async_api import async_playwright, expect
ROOT=Path('/tmp/browser/partner-additions'); ROOT.mkdir(parents=True,exist_ok=True)
UID='00000000-0000-4000-8000-000000000001'; CID='00000000-0000-4000-8000-000000000002'; BID='00000000-0000-4000-8000-000000000003'; SID='00000000-0000-4000-8000-000000000004'; AID='00000000-0000-4000-8000-000000000005'
USER={'id':UID,'email':'additional-fixture@example.invalid','aud':'authenticated','role':'authenticated','app_metadata':{},'user_metadata':{},'created_at':'2026-01-01T00:00:00Z'}
def token():
 enc=lambda obj:base64.urlsafe_b64encode(json.dumps(obj).encode()).decode().rstrip('=')
 return enc({'alg':'HS256'})+'.'+enc({'sub':UID,'exp':int(time.time())+3600})+'.fixture-not-real'
async def main():
 async with async_playwright() as p:
  browser=await p.chromium.launch(headless=True);context=await browser.new_context(viewport={'width':1280,'height':1800})
  errors=[]; writes=[]; state={'paid':False,'generated':False,'pending':False}
  c={'id':CID,'user_id':UID,'plan_name':'Diamond 2','aporte_value':100000,'total_cap':200000,'weekly_cap':2500,'total_received':10000,'available_balance':777,'cotas':1,'status':'ACTIVE','financial_status':'paid','is_demo':False,'created_at':'2026-12-01T12:00:00Z','bonus_bids_received':1000,'referral_code':'FIXTURE','additional_aporte':0}
  plans=[{'id':BID,'name':'Diamond 2','display_name':'Diamond 2','aporte_value':100000,'total_cap':200000,'weekly_cap':2500,'max_cotas':7,'bonus_bids':1000,'is_active':True,'sort_order':2},{'id':SID,'name':'Diamond','display_name':'Diamond','aporte_value':25000,'total_cap':50000,'weekly_cap':625,'max_cotas':3,'bonus_bids':250,'is_active':True,'sort_order':1}]
  async def mock(route):
   req=route.request;u=req.url;path=urlsplit(u).path;data=[]
   if '/auth/v1/token' in u:data={'access_token':token(),'refresh_token':'fixture-not-real','expires_in':3600,'token_type':'bearer','user':USER}
   elif '/auth/v1/user' in u:data=USER
   elif '/rest/v1/profiles' in u:data={**USER,'user_id':UID,'full_name':'Parceiro fictício','cpf':'00000000000','profile_complete':True,'is_blocked':False,'is_admin':False,'bids_balance':0}
   elif path.endswith('/partner_contracts'):data=[c]
   elif path.endswith('/partner_plans'):data=plans
   elif path.endswith('/system_settings'):data=[]
   elif path.endswith('/partner_plan_additions'):
    data=({'id':AID,'selected_plan_id':SID,'selected_cotas':1,'expires_at':'2099-01-01T00:00:00Z'} if state['pending'] else None) if 'status=eq.pending' in u else [{'id':AID,'selected_plan_name':'Diamond','selected_cotas':1,'amount':25000,'status':'completed','confirmed_at':'2026-12-31T12:00:00Z','payment_id':'fixture-pix-00001'}] if state['paid'] else []
   elif path.endswith('/partner-add-plan'):
    body=json.loads(req.post_data);writes.append(body)
    if body.get('action')=='cancel':
     assert body['additionId']==AID;state['pending']=False;await route.fulfill(status=200,content_type='application/json',body='{"cancelled":true}');return
    assert body=={'contractId':CID,'planId':SID,'cotas':1};state['generated']=True
    data={'additionId':AID,'isAddition':True,'selectedPlanName':'Diamond','paymentId':'fixture-pix-00001','gateway':'mercadopago','chargeId':AID,'externalReference':'plan-addition:'+AID,'pixCopyPaste':'fixture-code-not-payable','contractId':CID,'previousPlanName':'Diamond 2','newPlanName':'Diamond 2','differenceToPay':25000,'newAporteValue':125000,'newTotalCap':250000,'newWeeklyCap':3125}
   elif path.endswith('/magen-check-status'):
    data={'status':'paid','processed':True} if state['paid'] else {'status':'pending','processed':False}
   elif req.method not in ['GET','OPTIONS','HEAD'] and '/rpc/' not in path and '/auth/' not in path:raise AssertionError('Unexpected mocked write '+path)
   if 'vnd.pgrst.object' in req.headers.get('accept','') and isinstance(data,list):data=data[0] if data else None
   await route.fulfill(status=200,content_type='application/json',body=json.dumps(data))
  await context.route('https://*.supabase.co/**',mock)
  page=await context.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
  page.on('response',lambda r:errors.append('HTTP '+str(r.status)+' '+r.url) if r.status>=400 and r.url.startswith('http://localhost:8080') else None)
  try:
   await page.goto('http://localhost:8080/auth?redirect=/minha-parceria',wait_until='domcontentloaded')
   await page.get_by_label('Digite seu email de acesso',exact=True).fill(USER['email']);await page.get_by_label('Digite sua senha',exact=True).fill('fixture-password');await page.get_by_role('button',name='Entrar',exact=True).click()
   await expect(page.get_by_role('heading',name='Painel do Parceiro',exact=True)).to_be_visible()
   await page.get_by_role('button',name='Adicionar plano',exact=True).click();dlg=page.get_by_role('dialog',name='Adicionar plano à carteira',exact=True)
   await expect(dlg).to_be_visible();await dlg.get_by_label('Plano adicional',exact=True).click();await page.get_by_role('option',name='Diamond — R$ 25.000,00',exact=True).click()
   await expect(dlg.get_by_text('R$ 125.000,00',exact=True)).to_be_visible();await expect(dlg.get_by_text('R$ 250.000,00',exact=True)).to_be_visible();await expect(dlg.get_by_text('R$ 3.125,00',exact=True)).to_be_visible()
   await dlg.screenshot(path=str(ROOT/'desktop.png'));print('check 1 ok: smaller plan, correct totals, larger plan preserved')
   await dlg.get_by_label('Cotas do plano adicional',exact=True).click();await page.get_by_role('option',name='2 cotas',exact=True).click();await expect(dlg.get_by_text('R$ 150.000,00',exact=True)).to_be_visible()
   await dlg.get_by_label('Cotas do plano adicional',exact=True).click();await page.get_by_role('option',name='1 cota',exact=True).click()
   await page.set_viewport_size({'width':390,'height':844});await expect(dlg.get_by_role('button',name='Gerar PIX do adicional',exact=True)).to_be_visible();assert await page.evaluate('document.documentElement.scrollWidth<=innerWidth');await dlg.screenshot(path=str(ROOT/'mobile.png'));print('check 2 ok: two cotas and mobile without horizontal overflow')
   await dlg.get_by_role('button',name='Gerar PIX do adicional',exact=True).click();pix=page.get_by_role('dialog',name='Pagamento PIX - Plano adicional',exact=True);await expect(pix).to_be_visible();await expect(pix.get_by_text('R$ 25.000,00',exact=True)).to_be_visible();await expect(pix.get_by_text('Aguardando pagamento',exact=True)).to_be_visible()
   assert len(writes)==1;print('check 3 ok: only one mocked purchase, no real PIX')
   state['paid']=True;c.update({'aporte_value':125000,'total_cap':250000,'weekly_cap':3125,'additional_aporte':25000})
   await pix.get_by_role('button',name='Já fiz o pagamento',exact=True).click()
   await expect(page.get_by_role('heading',name='Planos adicionais na carteira',exact=True)).to_be_visible();await expect(page.get_by_text('Diamond — 1 cota',exact=True)).to_be_visible();await expect(page.get_by_text('R$ 125.000,00',exact=True).filter(visible=True).first).to_be_visible();print('check 4 ok: confirmed fixture updates portfolio and history')
   await page.set_viewport_size({'width':1280,'height':1800});await page.get_by_role('button',name='Fazer Upgrade',exact=True).click();await expect(page.get_by_role('dialog',name='Upgrade de Plano',exact=True)).to_be_visible();print('check 5 ok: traditional upgrade remains available')
   await page.keyboard.press('Escape');state['pending']=True
   await page.get_by_role('button',name='Adicionar plano',exact=True).click();await expect(dlg.get_by_role('button',name='Desistir do adicional pendente',exact=True)).to_be_visible();await dlg.get_by_role('button',name='Desistir do adicional pendente',exact=True).click();await expect(page.get_by_text('Desistência registrada',exact=True)).to_be_visible();await expect(dlg.get_by_role('button',name='Desistir do adicional pendente',exact=True)).to_be_hidden();print('check 6 ok: own pending request can be abandoned without a real transaction')
   await page.keyboard.press('Escape');c['total_received']=200000
   await page.reload(wait_until='domcontentloaded');await expect(page.get_by_role('button',name='Adicionar plano',exact=True)).to_be_disabled();print('check 7 ok: 80% limit preserved in UI')
   if errors:raise AssertionError('; '.join(errors))
  except Exception:
   print('FAILED at',page.url);print(await page.locator('body').aria_snapshot());await page.screenshot(path=str(ROOT/'failure.png'));raise
  finally:await browser.close()
asyncio.run(main())
