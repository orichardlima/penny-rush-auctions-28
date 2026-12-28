export interface PartnerWithdrawalTotalRow {
  status?: string | null;
  amount?: number | null;
  net_amount?: number | null;
}

export interface PaidWithdrawalTotals {
  count: number;
  gross: number;
  net: number;
}

const toNumber = (value?: number | null): number =>
  typeof value === 'number' && Number.isFinite(value) ? value : 0;

export const sumPaidWithdrawals = (
  withdrawals: readonly PartnerWithdrawalTotalRow[],
): PaidWithdrawalTotals =>
  withdrawals.reduce<PaidWithdrawalTotals>(
    (totals, withdrawal) => {
      if (withdrawal.status !== 'PAID') return totals;

      const gross = toNumber(withdrawal.amount);
      const net = toNumber(withdrawal.net_amount ?? withdrawal.amount);

      return {
        count: totals.count + 1,
        gross: totals.gross + gross,
        net: totals.net + net,
      };
    },
    { count: 0, gross: 0, net: 0 },
  );
