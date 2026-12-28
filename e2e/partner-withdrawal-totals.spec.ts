import { expect, test } from '@playwright/test';
import { sumPaidWithdrawals } from '../src/lib/partnerWithdrawalTotals';

test('sums only withdrawals marked as PAID', () => {
  expect(sumPaidWithdrawals([
    { status: 'PAID', amount: 100, net_amount: 95 },
    { status: 'PAID', amount: 200, net_amount: 190 },
    { status: 'PENDING', amount: 500, net_amount: 475 },
    { status: 'APPROVED', amount: 400, net_amount: 380 },
    { status: 'REJECTED', amount: 300, net_amount: 285 },
  ])).toEqual({ count: 2, gross: 300, net: 285 });
});

test('uses the gross amount as the net fallback for legacy withdrawals', () => {
  expect(sumPaidWithdrawals([
    { status: 'PAID', amount: 250, net_amount: null },
    { status: 'PAID', amount: 150 },
  ])).toEqual({ count: 2, gross: 400, net: 400 });
});

test('an empty list totals zero', () => {
  expect(sumPaidWithdrawals([])).toEqual({ count: 0, gross: 0, net: 0 });
});

test('missing or invalid amounts do not break the paid totals', () => {
  expect(sumPaidWithdrawals([
    { status: 'PAID', amount: Number.NaN, net_amount: 10 },
    { status: 'PAID', amount: 20, net_amount: Number.NaN },
    { status: 'PAID' },
  ])).toEqual({ count: 3, gross: 20, net: 10 });
});
