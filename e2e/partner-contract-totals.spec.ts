import { expect, test } from '@playwright/test';
import { sumPartnerContractValues } from '../src/lib/partnerContractTotals';

const contracts = [
  { aporte_value: 25000, total_received: 1200.5, total_cap: 50000 },
  { aporte_value: 50000, total_received: 800, total_cap: 100000 },
  { aporte_value: null, total_cap: 20000 },
];

test('sums aporte, received and cap of the contracts shown', () => {
  expect(sumPartnerContractValues(contracts)).toEqual({
    count: 3,
    aporte: 75000,
    received: 2000.5,
    cap: 170000,
  });
});

test('treats missing or invalid amounts as zero instead of breaking the sum', () => {
  expect(
    sumPartnerContractValues([
      { aporte_value: undefined, total_received: undefined, total_cap: undefined },
      { aporte_value: Number.NaN, total_received: 10, total_cap: 20 },
    ]),
  ).toEqual({ count: 2, aporte: 0, received: 10, cap: 20 });
});

test('an empty list totals zero', () => {
  expect(sumPartnerContractValues([])).toEqual({ count: 0, aporte: 0, received: 0, cap: 0 });
});

test('the sum does not modify the contract rows', () => {
  const frozen = contracts.map((c) => Object.freeze({ ...c }));
  sumPartnerContractValues(frozen);
  expect(frozen[0].aporte_value).toBe(25000);
  expect(frozen[2].total_received).toBeUndefined();
});
