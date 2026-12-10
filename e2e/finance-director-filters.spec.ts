import { expect, test } from '@playwright/test';
import { filterRows, holderMismatch, periodRange, statusInfo, sumBy } from '../src/lib/financeDirectorFilters';

const now = new Date('2026-12-09T15:00:00');
const rows = [
  { id: 1, status: 'APPROVED', amount: 1064, name: 'Rubem Pacheco', requested_at: '2026-12-07T10:00:00' },
  { id: 2, status: 'PAID', amount: 9873.77, name: 'DNGG Marketing', requested_at: '2026-12-07T11:00:00' },
  { id: 3, status: 'REJECTED', amount: 500, name: 'Fulano', requested_at: '2026-10-01T11:00:00' },
];
const opts = { dateKey: 'requested_at', amountKey: 'amount', searchKeys: ['name'] };

test('translates statuses to Portuguese', () => {
  expect(statusInfo('APPROVED').label).toBe('Aprovado');
  expect(statusInfo('paid').label).toBe('Pago');
});

test('period, status, amount and search filters combine', () => {
  expect(filterRows(rows, { preset: '30d' }, opts, now).map(r => r.id)).toEqual([1, 2]);
  expect(filterRows(rows, { preset: 'all', status: 'Pago' }, opts, now).map(r => r.id)).toEqual([2]);
  expect(filterRows(rows, { preset: 'all', min: '1000' }, opts, now).map(r => r.id)).toEqual([1, 2]);
  expect(filterRows(rows, { preset: 'all', search: 'rubem' }, opts, now).map(r => r.id)).toEqual([1]);
});

test('custom period includes the whole last day', () => {
  const r = periodRange('custom', now, '2026-12-07', '2026-12-07');
  expect(filterRows(rows, { preset: 'custom', from: '2026-12-07', to: '2026-12-07' }, opts, now)).toHaveLength(2);
  expect(r.to!.getHours()).toBe(23);
});

test('totals follow the filtered rows', () => {
  expect(sumBy(filterRows(rows, { preset: '30d' }, opts, now), 'amount')).toBeCloseTo(10937.77);
});

test('flags PIX holder different from account owner', () => {
  expect(holderMismatch('Rubem pacheco dos Santos junior', 'Rubem Pacheco dos Santos Júnior')).toBe(false);
  expect(holderMismatch('SIMARA SERRA DOS SANTOS SANTIAGO', 'José Nilton Silva de Oliveira')).toBe(true);
});
