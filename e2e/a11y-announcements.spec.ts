import { expect, test } from '@playwright/test';
import { decideAuctionAnnouncement, auctionSummaryText, type AuctionSnapshot } from '../src/lib/a11yAnnouncer';

const base: AuctionSnapshot = { status: 'active', totalBids: 10, balance: 5, winnerName: null };
const idle = { ownBidPending: false, leading: false };

test('other people bids are not announced one by one', () => {
  const r = decideAuctionAnnouncement(base, { ...base, totalBids: 11 }, idle, true);
  expect(r.message).toBeNull();
});

test('own bid is confirmed once, whatever order balance and bid count arrive', () => {
  let st = { ownBidPending: true, leading: false, sawBalance: false, sawBid: false };
  let r = decideAuctionAnnouncement(base, { ...base, totalBids: 11 }, st, true);
  expect(r.message).toBeNull();
  r = decideAuctionAnnouncement({ ...base, totalBids: 11 }, { ...base, totalBids: 11, balance: 4 }, r.state, true);
  expect(r.message).toBe('Seu lance foi registrado. Você está liderando.');
  expect(r.state.ownBidPending).toBe(false);
  // balance first, then the count — no false "lost leadership"
  st = { ownBidPending: true, leading: false, sawBalance: false, sawBid: false };
  r = decideAuctionAnnouncement(base, { ...base, balance: 4 }, st, true);
  expect(r.message).toMatch('Seu lance');
  r = decideAuctionAnnouncement({ ...base, balance: 4 }, { ...base, balance: 4, totalBids: 11 }, r.state, true);
  expect(r.message).toBeNull();
  expect(r.state.leading).toBe(true);
});

test('losing the lead is announced after own bid', () => {
  const r = decideAuctionAnnouncement(base, { ...base, totalBids: 11 }, { ownBidPending: false, leading: true }, false);
  expect(r.message).toBe('Você perdeu a liderança.');
});

test('end is announced only for focused auction or when user was leading', () => {
  const end = { ...base, status: 'finished' as const, winnerName: 'Ana' };
  expect(decideAuctionAnnouncement(base, end, idle, false).message).toBeNull();
  expect(decideAuctionAnnouncement(base, end, idle, true).message).toBe('Leilão encerrado. Ganhador: Ana.');
});

test('summary includes price, time, leader, bid cost and balance', () => {
  const t = auctionSummaryText({ title: 'iPhone', price: 'R$ 1,20', timeLeft: 12, status: 'active', leader: 'Ana', bidCost: 'R$ 1,00', balance: 3 });
  expect(t).toBe('iPhone. Preço atual R$ 1,20. Faltam 12 segundos. Liderando: Ana. Cada lance custa R$ 1,00. Seu saldo: 3 lances.');
});
