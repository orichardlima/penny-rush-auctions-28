export interface ContractValueTotals {
  count: number;
  aporte: number;
  received: number;
  cap: number;
}

interface ValuedContract {
  aporte_value?: number | null;
  total_received?: number | null;
  total_cap?: number | null;
}

const toNumber = (value?: number | null): number =>
  typeof value === 'number' && Number.isFinite(value) ? value : 0;

/**
 * Sums the money columns of the contracts currently shown, so the admin can
 * read the totals without adding the rows by hand.
 */
export const sumPartnerContractValues = (
  contracts: readonly ValuedContract[],
): ContractValueTotals =>
  contracts.reduce<ContractValueTotals>(
    (totals, contract) => ({
      count: totals.count + 1,
      aporte: totals.aporte + toNumber(contract.aporte_value),
      received: totals.received + toNumber(contract.total_received),
      cap: totals.cap + toNumber(contract.total_cap),
    }),
    { count: 0, aporte: 0, received: 0, cap: 0 },
  );
