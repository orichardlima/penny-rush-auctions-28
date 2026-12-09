import { expect, test } from '@playwright/test';
import {
  INFLUENCER_COMMISSION_LIMITS,
  parseCommissionRate,
  roundCommissionRate,
  validateInfluencerCommissionRates,
} from '../src/lib/influencerCommissionRates';

test('Manager can keep the approved maximum rates of 80% and 20%', () => {
  expect(validateInfluencerCommissionRates(80, 20)).toBeNull();
  expect(INFLUENCER_COMMISSION_LIMITS).toEqual({ firstPurchase: 80, repurchase: 20 });
});

test('Manager can reduce both rates, including to zero', () => {
  expect(validateInfluencerCommissionRates(0, 0)).toBeNull();
  expect(validateInfluencerCommissionRates(39.9, 9.5)).toBeNull();
});

test('First purchase cannot exceed 80%', () => {
  expect(validateInfluencerCommissionRates(80.01, 20)).toContain('0% e 80%');
});

test('Repurchase cannot exceed 20%', () => {
  expect(validateInfluencerCommissionRates(80, 20.01)).toContain('0% e 20%');
});

test('Negative, blank and non-numeric rates are rejected', () => {
  expect(validateInfluencerCommissionRates(-0.01, 10)).toContain('0% e 80%');
  expect(validateInfluencerCommissionRates(40, -0.01)).toContain('0% e 20%');
  expect(validateInfluencerCommissionRates(parseCommissionRate(''), 10)).toContain('números válidos');
  expect(validateInfluencerCommissionRates(parseCommissionRate('abc'), 10)).toContain('números válidos');
});

test('Decimal comma is accepted and stored rates have at most two decimals', () => {
  expect(parseCommissionRate('39,75')).toBe(39.75);
  expect(roundCommissionRate(39.755)).toBe(39.76);
});
