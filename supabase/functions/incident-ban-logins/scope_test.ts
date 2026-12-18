import { validScope, validResetScope, resetTarget } from './scope.ts';
Deno.test('accepts exactly the 121 distinct authorized accounts', () => {
  if (!validScope(Array.from({ length: 121 }, (_, i) => ({ target_id: `authorized-${i}` })))) throw new Error('rejected authorized scope');
});
Deno.test('password invalidation accepts only the single authorized Josilene account', () => {
  if (!validResetScope([{ target_id: resetTarget }])) throw new Error('rejected authorized account');
  for (const rows of [[], [{ target_id: 'other' }], [{ target_id: resetTarget }, { target_id: resetTarget }]]) {
    if (validResetScope(rows)) throw new Error('accepted unauthorized reset scope');
  }
});
Deno.test('rejects extra, missing, duplicate and separately authorized suspect accounts', () => {
  const rows = Array.from({ length: 121 }, (_, i) => ({ target_id: `authorized-${i}` }));
  for (const invalid of [rows.slice(1), [...rows, { target_id: 'extra' }], [...rows.slice(1), rows[1]], [...rows.slice(1), { target_id: '6edd281f-2d89-4168-96cf-5335be82f01c' }]]) {
    if (validScope(invalid)) throw new Error('accepted unauthorized scope');
  }
});