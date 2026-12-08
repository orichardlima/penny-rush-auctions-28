import { expect, test } from '@playwright/test';
import { filterPartnerContracts } from '../src/lib/partnerContractFilters';

const base = { search: '', status: 'all', plan: 'all', financial: 'all', demo: 'all' };

const contracts = [
  { user_name: 'Simara', user_email: 'simara@x.com', status: 'ACTIVE', plan_name: 'Diamond 3', financial_status: 'paid', is_demo: true },
  { user_name: 'Cássio', user_email: 'cassio@x.com', status: 'ACTIVE', plan_name: 'Diamond', financial_status: 'paid', is_demo: false },
  { user_name: 'Legacy', user_email: 'legacy@x.com', status: 'ACTIVE', plan_name: 'Diamond', financial_status: 'paid' },
  { user_name: 'Adailton', user_email: 'adailton@x.com', status: 'CLOSED', plan_name: 'Diamond', financial_status: 'paid', is_demo: true },
];

test('"Só Demo" keeps only contracts marked Demo', () => {
  expect(filterPartnerContracts(contracts, { ...base, demo: 'demo' }).map((c) => c.user_name)).toEqual([
    'Simara',
    'Adailton',
  ]);
});

test('"Só com Investimento" keeps non-Demo contracts, including legacy rows without the flag', () => {
  expect(filterPartnerContracts(contracts, { ...base, demo: 'real' }).map((c) => c.user_name)).toEqual([
    'Cássio',
    'Legacy',
  ]);
});

test('The Demo filter combines with status, plan and search', () => {
  expect(filterPartnerContracts(contracts, { ...base, demo: 'demo', status: 'ACTIVE' }).map((c) => c.user_name)).toEqual([
    'Simara',
  ]);
  expect(filterPartnerContracts(contracts, { ...base, demo: 'demo', plan: 'Diamond 3' }).map((c) => c.user_name)).toEqual([
    'Simara',
  ]);
  expect(filterPartnerContracts(contracts, { ...base, demo: 'demo', search: 'simara@x.com' }).map((c) => c.user_name)).toEqual([
    'Simara',
  ]);
});

test('"Todas as Contas" leaves the list untouched and does not modify the source rows', () => {
  const frozen = contracts.map((c) => Object.freeze({ ...c }));
  expect(filterPartnerContracts(frozen, base)).toHaveLength(4);
  expect(frozen[0].is_demo).toBe(true);
  expect(frozen[2].is_demo).toBeUndefined();
});
