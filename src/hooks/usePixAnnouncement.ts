import { useEffect } from 'react';
import { announce } from '@/lib/a11yAnnouncer';

/** Avisa o leitor de tela quando o QR Code PIX aparece. Não lê o código PIX. */
export function usePixAnnouncement(open: boolean, hasPix: boolean, amount?: string) {
  useEffect(() => {
    if (!open || !hasPix) return;
    const value = amount ? ` no valor de ${amount}` : '';
    const t = setTimeout(() => announce(`QR Code PIX gerado${value}. Use o botão Copiar código PIX ou escaneie o QR Code. Aguardando pagamento.`), 400);
    return () => clearTimeout(t);
  }, [open, hasPix, amount]);
}
