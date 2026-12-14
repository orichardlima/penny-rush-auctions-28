"""Verificações finais de acessibilidade com todos os dados externos simulados.

Não envia cadastros, lances, pagamentos ou qualquer escrita ao backend.
Saídas e capturas ficam somente em /tmp/browser/a11y-final.
"""
import asyncio
import json
from pathlib import Path
from playwright.async_api import async_playwright, expect

AXE = Path('/dev-server/node_modules/axe-core/axe.min.js').read_text()
OUT = Path('/tmp/browser/a11y-final')
OUT.mkdir(parents=True, exist_ok=True)
AUC = [{
    'id': 'a1', 'title': 'Produto teste', 'description': 'Descrição',
    'image_url': None, 'current_price': 1.23, 'market_value': 500,
    'status': 'active', 'time_left': 300, 'ends_at': None,
    'starts_at': '2026-12-13T00:00:00Z', 'total_bids': 12,
    'participants_count': 3, 'bid_increment': 0.01, 'bid_cost': 1,
    'last_bidders': [], 'winner_name': None, 'created_at': '2026-12-13T00:00:00Z'
}]


async def axe_violations(page):
    await page.add_script_tag(content=AXE)
    return await page.evaluate("""
      axe.run(document, {runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']})
        .then(r => r.violations.map(v => ({id: v.id, nodes: v.nodes.length})))
    """)


async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        context = await browser.new_context(
            viewport={'width': 1280, 'height': 1800},
            permissions=['clipboard-read', 'clipboard-write'],
        )
        writes = []

        async def mock(route):
            request = route.request
            if request.method not in ['GET', 'OPTIONS', 'HEAD'] and '/rpc/get_site_maintenance_status' not in request.url:
                writes.append(request.url)
            data = AUC if '/rest/v1/auctions' in request.url else []
            await route.fulfill(status=200, content_type='application/json', body=json.dumps(data))

        await context.route('https://*.supabase.co/**', mock)
        page = await context.new_page()
        results = {}

        # Central, navegação e preferências opcionais.
        await page.goto('http://localhost:8080/acessibilidade', wait_until='load')
        await page.evaluate("localStorage.setItem('cookie_consent', 'accepted')")
        await page.reload(wait_until='load')
        await expect(page.get_by_role('heading', name='Central de Acessibilidade', exact=True)).to_be_visible()
        assert await page.locator('main').count() == 1
        assert await page.get_by_role('link', name='Acessibilidade', exact=True).count() == 1
        assert await page.get_by_role('link', name='Central de Acessibilidade', exact=True).count() == 1
        results['central_axe'] = await axe_violations(page)
        assert not results['central_axe'], results['central_axe']
        await page.get_by_role('button', name='Acessibilidade', exact=True).first.click()
        switches = page.get_by_role('switch')
        assert await switches.count() == 4
        for i in range(4):
            assert not await switches.nth(i).is_checked(), f'preferência {i} não estava desligada'
        assert await page.evaluate("document.documentElement.className.includes('a11y-large-text')") is False
        shortcut = page.get_by_role('switch', name='Atalho L para ouvir o resumo do leilão')
        await shortcut.check()
        await page.keyboard.press('Escape')
        await page.reload(wait_until='load')
        await page.get_by_role('button', name='Acessibilidade', exact=True).first.click()
        await expect(page.get_by_role('switch', name='Atalho L para ouvir o resumo do leilão')).to_be_checked()
        await page.get_by_role('switch', name='Atalho L para ouvir o resumo do leilão').uncheck()
        await page.keyboard.press('Escape')
        results['preferences_default_off_and_persistent'] = True
        await page.screenshot(path=str(OUT / 'central-desktop.png'))

        # Celular estreito e menu principal móvel.
        await page.set_viewport_size({'width': 320, 'height': 900})
        assert await page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        await page.get_by_role('button', name='Abrir menu de navegação').click()
        await expect(page.get_by_role('link', name='Central de Acessibilidade', exact=True).first).to_be_visible()
        await page.keyboard.press('Escape')
        results['central_mobile_axe'] = await axe_violations(page)
        assert not results['central_mobile_axe'], results['central_mobile_axe']
        await page.screenshot(path=str(OUT / 'central-mobile.png'))
        await page.set_viewport_size({'width': 1280, 'height': 1800})

        # Dicas para gerenciadores de senha e colagem real via área de transferência.
        await page.goto('http://localhost:8080/auth', wait_until='load')
        email = page.get_by_label('Digite seu email de acesso', exact=True)
        password = page.get_by_label('Digite sua senha', exact=True)
        assert await email.get_attribute('autocomplete') == 'username'
        assert await password.get_attribute('autocomplete') == 'current-password'
        await page.evaluate("navigator.clipboard.writeText('senha-fixture-123')")
        await password.focus()
        await page.keyboard.press('Control+V')
        assert await password.input_value() == 'senha-fixture-123'
        await page.get_by_role('tab', name='Cadastrar', exact=True).click()
        signup_password = page.get_by_label('Crie uma senha segura com no mínimo 6 caracteres', exact=True)
        assert await signup_password.get_attribute('autocomplete') == 'new-password'
        assert await page.locator('#fullName').get_attribute('autocomplete') == 'name'
        assert await page.locator('#phone').get_attribute('autocomplete') == 'tel'
        assert await page.locator('#cep').get_attribute('autocomplete') == 'postal-code'
        await page.evaluate("navigator.clipboard.writeText('nova-senha-fixture-456')")
        await signup_password.fill('')
        await signup_password.focus()
        await page.keyboard.press('Control+V')
        pasted_signup = await signup_password.input_value()
        print('signup paste:', repr(pasted_signup))
        assert pasted_signup == 'nova-senha-fixture-456'
        results['password_autocomplete_and_paste'] = True

        await page.goto('http://localhost:8080/reset-password', wait_until='load')
        new_password = page.get_by_label('Digite sua nova senha', exact=True)
        confirm_password = page.get_by_label('Confirme sua nova senha', exact=True)
        assert await new_password.get_attribute('autocomplete') == 'new-password'
        assert await confirm_password.get_attribute('autocomplete') == 'new-password'
        await page.evaluate("navigator.clipboard.writeText('redefinicao-fixture-789')")
        await new_password.focus()
        await page.keyboard.press('Control+V')
        await confirm_password.focus()
        await page.keyboard.press('Control+V')
        assert await new_password.input_value() == 'redefinicao-fixture-789'
        assert await confirm_password.input_value() == 'redefinicao-fixture-789'
        results['reset_password_paste'] = True

        # Atalho L: desligado, ligado, inerte durante digitação e desligável.
        await page.goto('http://localhost:8080/leiloes', wait_until='load')
        article = page.get_by_role('article', name='Produto teste', exact=True)
        await expect(article).to_be_visible()
        await article.evaluate('(el) => { el.tabIndex = -1; }')
        await article.focus()
        await page.keyboard.press('l')
        await page.wait_for_timeout(100)
        assert await page.locator('#a11y-live-polite').inner_text() == ''
        await page.get_by_role('button', name='Acessibilidade', exact=True).first.click()
        await page.get_by_role('switch', name='Atalho L para ouvir o resumo do leilão').check()
        await page.keyboard.press('Escape')
        await article.focus()
        await page.keyboard.press('L')
        await expect(page.locator('#a11y-live-polite')).to_contain_text('Produto teste')
        await page.evaluate("""
          document.querySelector('#a11y-live-polite').textContent = '';
          const input = document.createElement('input');
          input.id = 'a11y-typing-fixture';
          input.setAttribute('aria-label', 'Campo de digitação fictício');
          document.querySelector('[role="article"]').appendChild(input);
        """)
        await page.locator('#a11y-typing-fixture').focus()
        await page.keyboard.press('L')
        await page.wait_for_timeout(100)
        assert await page.locator('#a11y-live-polite').inner_text() == ''
        await page.get_by_role('button', name='Acessibilidade', exact=True).first.click()
        await page.get_by_role('switch', name='Atalho L para ouvir o resumo do leilão').uncheck()
        await page.keyboard.press('Escape')
        await page.reload(wait_until='load')
        article = page.get_by_role('article', name='Produto teste', exact=True)
        await expect(article).to_be_visible()
        await article.evaluate('(el) => { el.tabIndex = -1; }')
        await article.focus()
        await page.keyboard.press('L')
        await page.wait_for_timeout(100)
        assert await page.locator('#a11y-live-polite').inner_text() == ''
        results['shortcut_default_off_typing_safe_and_disable'] = True
        assert not writes, writes
        results['external_writes'] = writes
        await context.close()

        # Preferência nativa de redução de movimento, sem opção manual ligada.
        native = await browser.new_context(reduced_motion='reduce')
        await native.route('https://*.supabase.co/**', mock)
        native_page = await native.new_page()
        await native_page.goto('http://localhost:8080/', wait_until='load')
        duration = await native_page.evaluate("""
          (() => {
            const el = document.querySelector('.animate-pulse');
            return el ? getComputedStyle(el).animationDuration : null;
          })()
        """)
        assert duration is not None and float(duration.replace('s', '')) <= 0.001, duration
        assert await native_page.evaluate("document.documentElement.classList.contains('a11y-reduce-motion')") is False
        results['native_reduced_motion'] = duration
        await native.close()
        await browser.close()

        (OUT / 'results.json').write_text(json.dumps(results, ensure_ascii=False, indent=2))
        print(json.dumps(results, ensure_ascii=False, indent=2))


asyncio.run(main())
