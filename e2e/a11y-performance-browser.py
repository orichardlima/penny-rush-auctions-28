"""Medição exploratória final de desempenho da prévia de desenvolvimento.

Não faz login nem ações de escrita. Usa apenas as páginas públicas /, /auth e
/acessibilidade. Não é Lighthouse nem medição de produção.
"""
import asyncio
import json
import statistics
from pathlib import Path
from urllib.parse import urlparse
from playwright.async_api import async_playwright

OUT = Path('/tmp/browser/final-performance')
OUT.mkdir(parents=True, exist_ok=True)
BASE = 'http://localhost:8080'
ROUTES = ['/', '/auth', '/acessibilidade']

OBSERVER = r"""
window.__a11yPerf = {lcp: 0, cls: 0, longTasks: 0};
try {
  new PerformanceObserver((list) => {
    const entries = list.getEntries();
    if (entries.length) window.__a11yPerf.lcp = entries[entries.length - 1].startTime;
  }).observe({type: 'largest-contentful-paint', buffered: true});
} catch {}
try {
  new PerformanceObserver((list) => {
    for (const e of list.getEntries()) if (!e.hadRecentInput) window.__a11yPerf.cls += e.value;
  }).observe({type: 'layout-shift', buffered: true});
} catch {}
try {
  new PerformanceObserver((list) => {
    for (const e of list.getEntries()) window.__a11yPerf.longTasks += e.duration;
  }).observe({type: 'longtask', buffered: true});
} catch {}
"""


def number(metrics, name):
    return next((m['value'] for m in metrics if m['name'] == name), 0)


async def measure(browser, route):
    context = await browser.new_context(viewport={'width': 1280, 'height': 1800})
    await context.add_init_script(OBSERVER)
    page = await context.new_page()
    requests = []
    sockets = []
    page.on('request', lambda request: requests.append({'type': request.resource_type, 'method': request.method}))
    page.on('websocket', lambda socket: sockets.append(urlparse(socket.url).hostname))
    session = await context.new_cdp_session(page)
    await session.send('Performance.enable')
    await page.goto(BASE + route, wait_until='load')
    if route == '/auth':
        await page.get_by_role('button', name='Entrar', exact=True).first.wait_for(state='visible')
    elif route == '/acessibilidade':
        await page.get_by_role('heading', name='Central de Acessibilidade', exact=True).wait_for(state='visible')
    else:
        await page.get_by_role('button', name='Acessibilidade', exact=True).first.wait_for(state='visible')
    await page.evaluate('new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))')

    cdp = await session.send('Performance.getMetrics')
    metrics = cdp['metrics']
    timing = await page.evaluate("""(() => {
      const nav = performance.getEntriesByType('navigation')[0];
      return {
        domContentLoaded: nav ? nav.domContentLoadedEventEnd : 0,
        resources: performance.getEntriesByType('resource').length,
        domElements: document.querySelectorAll('*').length,
        observed: window.__a11yPerf,
      };
    })""")
    result = {
        'route': route,
        'lcp_ms': timing['observed']['lcp'],
        'dom_content_loaded_ms': timing['domContentLoaded'],
        'long_tasks_ms': timing['observed']['longTasks'],
        'cls': timing['observed']['cls'],
        'resources': timing['resources'],
        'dom_elements': timing['domElements'],
        'js_heap_used_mb': number(metrics, 'JSHeapUsedSize') / 1048576,
        'js_heap_total_mb': number(metrics, 'JSHeapTotalSize') / 1048576,
        'script_duration_ms': number(metrics, 'ScriptDuration') * 1000,
        'task_duration_ms': number(metrics, 'TaskDuration') * 1000,
        'layout_duration_ms': number(metrics, 'LayoutDuration') * 1000,
        'recalc_style_duration_ms': number(metrics, 'RecalcStyleDuration') * 1000,
        'requests_at_mark': len(requests),
        'request_types_at_mark': {kind: sum(1 for r in requests if r['type'] == kind) for kind in sorted(set(r['type'] for r in requests))},
    }
    await page.wait_for_timeout(1500)
    result['requests_after_realtime_wait'] = len(requests)
    result['websocket_connections'] = len(sockets)
    result['websocket_hosts'] = sorted(set(sockets))
    await context.close()
    return result


def summarize(route, rows):
    keys = [
        'lcp_ms', 'dom_content_loaded_ms', 'long_tasks_ms', 'cls', 'resources',
        'dom_elements', 'js_heap_used_mb', 'js_heap_total_mb', 'script_duration_ms',
        'task_duration_ms', 'layout_duration_ms', 'recalc_style_duration_ms',
        'requests_at_mark', 'requests_after_realtime_wait', 'websocket_connections',
    ]
    return {
        'route': route,
        'samples': len(rows),
        'median': {key: statistics.median(row[key] for row in rows) for key in keys},
        'min': {key: min(row[key] for row in rows) for key in keys},
        'max': {key: max(row[key] for row in rows) for key in keys},
        'websocket_hosts': sorted(set(host for row in rows for host in row['websocket_hosts'])),
        'raw': rows,
    }


async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        report = {
            'method': 'Chromium headless; desenvolvimento localhost; 1280x1800; sem throttling; primeira execução de cada rota descartada; mediana de 4 execuções; marco funcional + 2 RAF; 1,5s adicionais apenas para conexões em tempo real.',
            'baseline_limit': 'Não existe baseline anterior ao início do projeto de acessibilidade. As comparações históricas disponíveis começam apenas na etapa 2.',
            'routes': {},
        }
        for route in ROUTES:
            await measure(browser, route)  # aquecimento, descartado
            rows = []
            for _ in range(4):
                rows.append(await measure(browser, route))
            report['routes'][route] = summarize(route, rows)
            print(route, json.dumps(report['routes'][route]['median'], ensure_ascii=False))
        await browser.close()
        (OUT / 'results.json').write_text(json.dumps(report, ensure_ascii=False, indent=2))


asyncio.run(main())
