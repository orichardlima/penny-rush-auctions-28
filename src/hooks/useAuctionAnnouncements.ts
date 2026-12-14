import { useEffect, useRef, useState } from 'react';
import { announce, decideAuctionAnnouncement, type AuctionSnapshot, type AnnouncerState } from '@/lib/a11yAnnouncer';
import { loadPrefs } from '@/lib/a11yPreferences';

/** Anúncios de um leilão para leitores de tela, derivados só do estado já exibido. */
export function useAuctionAnnouncements(snapshot: AuctionSnapshot, getSummary: () => string) {
  const [focused, setFocused] = useState(false);
  const prevRef = useRef<AuctionSnapshot>(snapshot);
  const stateRef = useRef<AnnouncerState>({ ownBidPending: false, leading: false });
  const summaryRef = useRef(getSummary);
  summaryRef.current = getSummary;

  useEffect(() => {
    const r = decideAuctionAnnouncement(prevRef.current, snapshot, stateRef.current, focused);
    stateRef.current = r.state;
    prevRef.current = snapshot;
    if (r.message) announce(r.message, r.priority);
  }, [snapshot.status, snapshot.totalBids, snapshot.balance, snapshot.winnerName, focused]);

  const markOwnBid = () => { stateRef.current = { ...stateRef.current, ownBidPending: true, sawBalance: false, sawBid: false }; };

  const containerProps = {
    onFocus: () => setFocused(true),
    onBlur: (e: React.FocusEvent<HTMLElement>) => {
      if (!e.currentTarget.contains(e.relatedTarget as Node)) setFocused(false);
    },
    onKeyDown: (e: React.KeyboardEvent<HTMLElement>) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if ((e.key === 'l' || e.key === 'L') && loadPrefs().summaryShortcut) {
        const t = e.target as HTMLElement;
        if (t.closest('input, textarea, [contenteditable="true"]')) return;
        announce(summaryRef.current(), 'polite');
      }
    },
  };

  return { markOwnBid, containerProps };
}
