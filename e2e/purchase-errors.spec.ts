import { test, expect } from '@playwright/test';
import { purchaseErrorMessage, SESSION_EXPIRED_PURCHASE_MESSAGE } from '../src/lib/purchaseErrors';

test.describe('mensagem de erro na compra de lances', () => {
  test('pede novo login quando o servidor recusa a sessão', () => {
    expect(purchaseErrorMessage('Sessão inválida')).toBe(SESSION_EXPIRED_PURCHASE_MESSAGE);
    expect(purchaseErrorMessage('Sessão obrigatória para gerar PIX MagenPay')).toBe(SESSION_EXPIRED_PURCHASE_MESSAGE);
  });

  test('mantém a mensagem genérica nas demais falhas', () => {
    expect(purchaseErrorMessage('Valor do PIX divergente')).toBe('Erro ao gerar pagamento PIX');
    expect(purchaseErrorMessage(undefined)).toBe('Erro ao gerar pagamento PIX');
  });
});
