// Anúncios para leitores de tela: cada mensagem substitui a anterior (sem fila).
// Não faz requisições; usa apenas o estado que a tela já tem.

export type AnnouncePriority = 'polite' | 'assertive';

let clearTimer: ReturnType<typeof setTimeout> | null = null;

export function announce(message: string, priority: AnnouncePriority = 'polite') {
  if (typeof document === 'undefined' || !message) return;
  const region = document.getElementById(`a11y-live-${priority}`);
  const other = document.getElementById(`a11y-live-${priority === 'polite' ? 'assertive' : 'polite'}`);
  if (!region) return;
  if (other) other.textContent = '';
  // Limpar e reescrever garante que a mesma frase seja lida de novo, sem acumular.
  region.textContent = '';
  if (clearTimer) clearTimeout(clearTimer);
  requestAnimationFrame(() => { region.textContent = message; });
  clearTimer = setTimeout(() => { region.textContent = ''; }, 7000);
}

export interface AuctionSnapshot {
  status: 'waiting' | 'active' | 'finished';
  totalBids: number;
  balance: number;
  winnerName?: string | null;
}

export interface AnnouncerState {
  ownBidPending: boolean;
  leading: boolean;
  /** Durante um lance próprio: já vimos o saldo cair / o total de lances subir. */
  sawBalance?: boolean;
  sawBid?: boolean;
}

export interface AnnouncementResult {
  message: string | null;
  priority: AnnouncePriority;
  state: AnnouncerState;
}

/**
 * Decide o que anunciar entre dois estados do mesmo leilão.
 * Prioridades: encerramento > confirmação do próprio lance > perda da liderança.
 * Lances de outros participantes não são anunciados um a um.
 */
export function decideAuctionAnnouncement(
  prev: AuctionSnapshot,
  next: AuctionSnapshot,
  state: AnnouncerState,
  focused: boolean,
): AnnouncementResult {
  let s = { ...state };

  if (prev.status !== 'finished' && next.status === 'finished') {
    s = { ownBidPending: false, leading: false };
    if (!focused && !state.leading) return { message: null, priority: 'polite', state: s };
    const winner = next.winnerName ? ` Ganhador: ${next.winnerName}.` : '';
    return { message: `Leilão encerrado.${winner}`, priority: 'assertive', state: s };
  }

  if (s.ownBidPending) {
    const sawBalance = s.sawBalance || next.balance < prev.balance;
    const sawBid = s.sawBid || next.totalBids > prev.totalBids;
    if (sawBalance && !s.sawBalance) {
      s = { ...s, sawBalance, sawBid, leading: true, ownBidPending: !sawBid };
      return { message: 'Seu lance foi registrado. Você está liderando.', priority: 'assertive', state: s };
    }
    s = { ...s, sawBalance, sawBid, ownBidPending: !(sawBalance && sawBid) };
    return { message: null, priority: 'polite', state: s };
  }

  if (next.totalBids > prev.totalBids && s.leading) {
    s = { ...s, leading: false };
    return { message: 'Você perdeu a liderança.', priority: 'assertive', state: s };
  }

  return { message: null, priority: 'polite', state: s };
}

export function auctionSummaryText(p: {
  title: string; price: string; timeLeft: number; status: string;
  leader?: string | null; bidCost: string; balance: number;
}) {
  const status = p.status === 'active' ? `Faltam ${p.timeLeft} segundos.` :
    p.status === 'waiting' ? 'Aguardando início.' : 'Leilão encerrado.';
  const leader = p.leader ? `Liderando: ${p.leader}.` : 'Ainda sem líder.';
  return `${p.title}. Preço atual ${p.price}. ${status} ${leader} Cada lance custa ${p.bidCost}. Seu saldo: ${p.balance} lances.`;
}
