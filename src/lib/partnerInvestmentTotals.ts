interface InvestmentContract {
  status: string;
  is_demo?: boolean | null;
  aporte_value: number;
}

export const calculateTotalPartnerInvestment = (
  contracts: readonly InvestmentContract[],
): number => contracts.reduce(
  (total, contract) => contract.status === 'ACTIVE' && contract.is_demo !== true
    ? total + contract.aporte_value
    : total,
  0,
);