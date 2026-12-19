import { securityAlertSchema, securityAlertHtml } from './security-alert.ts';
Deno.test('security alert accepts only bounded distinct event identifiers', () => {
  const id = '00000000-0000-4000-8000-000000000001';
  if (!securityAlertSchema.safeParse({ eventIds: [id] }).success) throw new Error('valid event rejected');
  for (const input of [{ eventIds: [] }, { eventIds: [id, id] }, { eventIds: ['bad'] }, { eventIds: Array(201).fill(id) }, { eventIds: [id], to: 'other@example.invalid' }]) {
    if (securityAlertSchema.safeParse(input).success) throw new Error('unsafe alert accepted');
  }
});
Deno.test('security email contains only count and fixed authenticated panel link', () => {
  const html = securityAlertHtml(3);
  if (!html.includes('3 cadastro(s)') || !html.includes('https://showdelances.com/dashboard?tab=users#cadastros-suspeitos')) throw new Error('missing count or link');
  for (const n of [0, -1, 201, 1.5, NaN]) {
    let rejected = false;
    try { securityAlertHtml(n); } catch { rejected = true; }
    if (!rejected) throw new Error('unsafe count accepted');
  }
});