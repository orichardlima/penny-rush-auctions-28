import { test, expect } from '@playwright/test';
import { parseInfluencerInvite, readStoredInvite, buildInfluencerInviteUrl } from '../src/lib/influencerInvite';

test('player referral link is not an influencer invite', () => {
  expect(parseInfluencerInvite('?ref=RICHAR5971')).toBeNull();
});
test('invite link carries the manager code', () => {
  expect(parseInfluencerInvite(new URL(buildInfluencerInviteUrl('https://x.com', 'RICHAR5971')).search)).toBe('RICHAR5971');
});
test('stored invite expires after 30 days', () => {
  const at = 1_000_000;
  expect(readStoredInvite(JSON.stringify({ code: 'A1', at }), at + 29 * 864e5)).toBe('A1');
  expect(readStoredInvite(JSON.stringify({ code: 'A1', at }), at + 31 * 864e5)).toBeNull();
});
