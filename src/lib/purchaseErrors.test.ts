import { describe, expect, it } from 'vitest';
import { purchaseErrorMessage, SESSION_EXPIRED_PURCHASE_MESSAGE } from './purchaseErrors';

describe('purchaseErrorMessage', () => {
  it('pede novo login quando o servidor recusa a sessão', () => {
    expect(purchaseErrorMessage('Sessão inválida')).toBe(SESSION_EXPIRED_PURCHASE_MESSAGE);
    expect(purchaseErrorMessage('Sessão obrigatória para gerar PIX MagenPay')).toBe(SESSION_EXPIRED_PURCHASE_MESSAGE);
  });

  it('mantém a mensagem genérica nas demais falhas', () => {
    expect(purchaseErrorMessage('Valor do PIX divergente')).toBe('Erro ao gerar pagamento PIX');
    expect(purchaseErrorMessage(undefined)).toBe('Erro ao gerar pagamento PIX');
  });
});
