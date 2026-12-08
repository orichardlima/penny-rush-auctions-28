export interface ContractFilterState {
  search: string;
  status: string;
  plan: string;
  financial: string;
  demo: string;
}

interface FilterableContract {
  user_name?: string;
  user_email?: string;
  status: string;
  plan_name: string;
  financial_status: string;
  is_demo?: boolean | null;
}

export const filterPartnerContracts = <T extends FilterableContract>(
  contracts: readonly T[],
  filters: ContractFilterState,
): T[] => {
  const searchLower = filters.search.toLowerCase();

  return contracts.filter((contract) => {
    const matchesSearch =
      !filters.search ||
      contract.user_name?.toLowerCase().includes(searchLower) ||
      contract.user_email?.toLowerCase().includes(searchLower);
    const matchesStatus = filters.status === 'all' || contract.status === filters.status;
    const matchesPlan = filters.plan === 'all' || contract.plan_name === filters.plan;
    const matchesFinancial =
      filters.financial === 'all' || contract.financial_status === filters.financial;
    const matchesDemo =
      filters.demo === 'all' ||
      (filters.demo === 'demo' ? contract.is_demo === true : contract.is_demo !== true);

    return matchesSearch && matchesStatus && matchesPlan && matchesFinancial && matchesDemo;
  });
};
