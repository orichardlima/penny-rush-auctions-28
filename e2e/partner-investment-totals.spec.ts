import { expect, test } from '@playwright/test';
import { calculateTotalPartnerInvestment } from '../src/lib/partnerInvestmentTotals';

test('Demo contributions do not count as invested capital', () => {
  expect(calculateTotalPartnerInvestment([
    { status: 'ACTIVE', is_demo: false, aporte_value: 767039 },
    { status: 'ACTIVE', is_demo: true, aporte_value: 1068461 },
  ])).toBe(767039);
});

test('Only active investments count and legacy non-Demo contracts remain included', () => {
  expect(calculateTotalPartnerInvestment([
    { status: 'ACTIVE', is_demo: false, aporte_value: 25000 },
    { status: 'ACTIVE', is_demo: null, aporte_value: 1000 },
    { status: 'ACTIVE', aporte_value: 500 },
    { status: 'CLOSED', is_demo: false, aporte_value: 50000 },
  ])).toBe(26500);
});

test('Investment totals never modify the underlying contracts', () => {
  const contracts = [Object.freeze({ status: 'ACTIVE', is_demo: true, aporte_value: 25000 })];
  expect(calculateTotalPartnerInvestment(contracts)).toBe(0);
  expect(contracts[0].aporte_value).toBe(25000);
});