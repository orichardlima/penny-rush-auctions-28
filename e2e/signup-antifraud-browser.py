"""Controlled UI regression: all external requests are mocked; no real signup or payment."""
import asyncio, base64, json, time
from pathlib import Path
from playwright.async_api import async_playwright, expect

ROOT = Path('/tmp/browser/signup-antifraud')
ROOT.mkdir(parents=True, exist_ok=True)
expect.set_options(timeout=15000)
UID = '00000000-0000-4000-8000-000000000002'
USER = {'id': UID, 'email': 'fixture@example.invalid', 'aud': 'authenticated', 'role': 'authenticated', 'app_metadata': {}, 'user_metadata': {}, 'created_at': '2026-01-01T00:00:00Z', 'factors': [{'id': 'factor-fixture', 'factor_type': 'totp', 'status': 'verified'}]}

def session():
    enc = lambda value: base64.urlsafe_b64encode(json.dumps(value).encode()).decode().rstrip('=')
    token = enc({'alg': 'HS256'}) + '.' + enc({'sub': UID, 'exp': int(time.time()) + 3600, 'aal': 'aal2'}) + '.fixture-not-a-real-signature'
    return {'access_token': token, 'refresh_token': 'fixture-not-real', 'expires_in': 3600, 'token_type': 'bearer', 'user': USER}

async def scenario(browser, admin):
    context = await browser.new_context(viewport={'width': 1280, 'height': 1800})
    writes = []
    async def mock(route):
        request = route.request
        url = request.url
        data = []
        if '/auth/v1/signup' in url:
            writes.append('mock-signup')
            data = {**USER, 'email_confirmed_at': None, 'factors': []}
        elif '/auth/v1/token' in url: data = session()
        elif '/auth/v1/user' in url: data = USER
        elif '/rest/v1/profiles' in url and request.headers.get('accept', '').startswith('application/vnd.pgrst.object'):
            data = {'user_id': UID, 'email': USER['email'], 'full_name': 'Administrador fictício', 'is_admin': admin, 'is_blocked': False, 'profile_complete': True, 'bids_balance': 0}
        elif '/rest/v1/user_roles' in url: data = None
        elif '/rpc/admin_get_signup_risks' in url:
            data = {'total': 3, 'items': [{'id': str(i), 'display_name': 'Cadastro fictício ' + str(i), 'masked_email': 'pr***@example.invalid', 'created_at': '2026-12-18T07:28:57Z', 'reasons': ['Padrão de conta de teste'], 'operations_blocked': True} for i in range(1, 4)]}
        elif '/functions/v1/check-availability' in url:
            data = {'email': {'available': True, 'exists': False}, 'cpf': {'available': True, 'exists': False}}
        elif 'viacep' in url: data = {'logradouro': 'Rua de teste', 'bairro': 'Centro', 'localidade': 'Brasília', 'uf': 'DF'}
        elif request.method not in ['GET', 'OPTIONS'] and '/rpc/' not in url:
            writes.append(url)
        await route.fulfill(status=200, content_type='application/json', body=json.dumps(data))
    await context.route('https://**/*', mock)
    page = await context.new_page()
    page.on('pageerror', lambda error: print('PAGEERROR:', error))
    try:
        await page.goto('http://localhost:8080/auth', wait_until='domcontentloaded')
        if admin:
            await page.get_by_label('Digite seu email de acesso', exact=True).fill(USER['email'])
            await page.get_by_label('Digite sua senha', exact=True).fill('fixture-password')
            await page.get_by_role('button', name='Entrar', exact=True).click()
            await page.wait_for_function("Object.keys(localStorage).some(k => k.includes('auth-token'))")
            await page.goto('http://localhost:8080/dashboard?tab=users', wait_until='domcontentloaded')
            await expect(page.get_by_role('heading', name='Cadastros suspeitos', exact=True)).to_be_visible()
            listing = page.get_by_role('list', name='Lista de cadastros suspeitos', exact=True)
            await expect(listing.get_by_role('listitem')).to_have_count(3)
            await expect(listing.get_by_text('pr***@example.invalid', exact=True)).to_have_count(3)
            await expect(page.get_by_text('3 cadastro(s) sinalizado(s).', exact=True)).to_be_visible()
            await page.get_by_role('button', name='Atualizar cadastros suspeitos', exact=True).click()
            await expect(listing.get_by_role('listitem')).to_have_count(3)
            await expect(listing.get_by_role('button')).to_have_count(0)
            print('check ok: admin MFA list displays three masked fixtures, refreshes, has no financial actions')
            await page.screenshot(path=str(ROOT / 'admin-list.png'))
        else:
            await page.get_by_role('tab', name='Cadastrar', exact=True).click()
            await page.get_by_role('button', name='Pessoa Jurídica (CNPJ)', exact=True).click()
            for name, value in [('Razão Social *', 'Empresa fictícia'), ('Digite seu CNPJ', '11222333000181'), ('Digite seu telefone com DDD', '61981234560'), ('Digite seu CEP', '70000000'), ('Digite sua rua ou avenida', 'Rua de teste'), ('Digite o número do endereço', '1'), ('Digite seu bairro', 'Centro'), ('Digite sua cidade', 'Brasília'), ('Digite seu estado (UF)', 'DF'), ('Digite seu email para criar a conta', 'fixture@example.invalid'), ('Crie uma senha segura com no mínimo 6 caracteres', 'fixture-password')]:
                await page.get_by_label(name, exact=True).fill(value)
            button = page.get_by_role('button', name='Cadastrar', exact=True)
            await expect(button).to_be_enabled()
            await button.click()
            dialog = page.get_by_role('dialog', name='Contrato do Apostador — Show de Lances', exact=True)
            await expect(dialog).to_be_visible()
            await dialog.get_by_role('checkbox').check()
            await dialog.get_by_role('button', name='Aceitar e Cadastrar', exact=True).click()
            await expect(page.get_by_text('Verifique seu email e confirme a conta antes de entrar. Confira também a pasta de spam.', exact=True)).to_be_visible()
            await expect(page.get_by_text('🎉 Bônus Creditado!', exact=True)).to_have_count(0)
            print('check ok: signup without session asks to confirm email, does not promise credited bonus')
            await page.screenshot(path=str(ROOT / 'signup-confirmation.png'))
        if writes != ([] if admin else ['mock-signup']): raise AssertionError('Unexpected mocked writes: ' + str(writes))
    except Exception:
        print('FAILED at', page.url)
        print(await page.locator('body').aria_snapshot())
        await page.screenshot(path=str(ROOT / 'failure.png'))
        raise
    await context.close()

async def main():
    async with async_playwright() as playwright:
        browser = await playwright.chromium.launch(headless=True)
        await scenario(browser, True)
        await scenario(browser, False)
        await browser.close()

asyncio.run(main())