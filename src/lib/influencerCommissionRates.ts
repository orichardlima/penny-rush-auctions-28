export const INFLUENCER_COMMISSION_LIMITS = {
  firstPurchase: 80,
  repurchase: 20,
} as const;

export const parseCommissionRate = (value: string): number => {
  if (!value.trim()) return Number.NaN;
  return Number(value.replace(',', '.'));
};

export const validateInfluencerCommissionRates = (
  firstPurchaseRate: number,
  repurchaseRate: number,
): string | null => {
  if (!Number.isFinite(firstPurchaseRate) || !Number.isFinite(repurchaseRate)) {
    return 'Informe as duas taxas usando números válidos.';
  }

  if (firstPurchaseRate < 0 || firstPurchaseRate > INFLUENCER_COMMISSION_LIMITS.firstPurchase) {
    return 'A comissão da primeira compra deve ficar entre 0% e 80%.';
  }

  if (repurchaseRate < 0 || repurchaseRate > INFLUENCER_COMMISSION_LIMITS.repurchase) {
    return 'A comissão da recompra deve ficar entre 0% e 20%.';
  }

  return null;
};

export const roundCommissionRate = (rate: number): number => Math.round(rate * 100) / 100;
