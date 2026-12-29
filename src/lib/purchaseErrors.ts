export const SESSION_EXPIRED_PURCHASE_MESSAGE =
  'Sua sessão expirou. Entre novamente na sua conta para gerar o PIX.';

const GENERIC_PURCHASE_MESSAGE = 'Erro ao gerar pagamento PIX';

/** Mensagem exibida ao cliente quando a geração do PIX da compra de lances falha. */
export function purchaseErrorMessage(serverMessage?: string | null): string {
  if (serverMessage && /^Sessão (inválida|obrigatória)/.test(serverMessage)) {
    return SESSION_EXPIRED_PURCHASE_MESSAGE;
  }
  return GENERIC_PURCHASE_MESSAGE;
}
