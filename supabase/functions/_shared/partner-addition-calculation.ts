export interface AdditionPlan { aporte_value: number; total_cap: number; weekly_cap: number; max_cotas: number; bonus_bids?: number }
export interface AdditionContract { aporte_value: number; total_cap: number; weekly_cap: number; total_received: number; status: string; financial_status?: string; is_demo?: boolean }
export const money = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
export function calculatePlanAddition(contract: AdditionContract, current: AdditionPlan, selected: AdditionPlan, cotas: number) {
  if (contract.status !== 'ACTIVE' || contract.financial_status !== 'paid' || contract.is_demo) throw new Error('Contrato não elegível para adicionar plano.');
  if (!(contract.total_cap > 0) || contract.total_received >= contract.total_cap * .8) throw new Error('Adicional bloqueado: 80% do teto atual atingido.');
  if (!Number.isInteger(cotas) || cotas < 1 || cotas > (selected.max_cotas || 1)) throw new Error('Quantidade de cotas inválida.');
  if (!(current.aporte_value > 0) || !(selected.aporte_value > 0)) throw new Error('Plano inválido.');
  const amount = money(selected.aporte_value * cotas);
  const newAporte = money(contract.aporte_value + amount);
  if (newAporte > current.aporte_value * (current.max_cotas || 1)) throw new Error('Adicional ultrapassa o máximo do plano atual.');
  return { amount, newAporte, newTotalCap: money(contract.total_cap + amount * current.total_cap / current.aporte_value), newWeeklyCap: money(contract.weekly_cap + amount * current.weekly_cap / current.aporte_value) };
}
/** Values at a São Paulo calendar date; historical upgrades already use calendar-day accrual. */
export function additionAccrualAdjustment(additions: {amount: number; confirmed_at: string}[], date: string, percentage: number) {
  return additions.reduce((sum, a) => {
    const starts = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(a.confirmed_at));
    return sum + (date < starts ? Number(a.amount) * percentage / 100 : 0);
  }, 0);
}
