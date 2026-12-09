// Manager influencer invites travel in their own URL parameter (?convite=CODE),
// separate from player referrals (?ref=CODE). Only an invite links a new affiliate as influencer.
export const INFLUENCER_INVITE_PARAM = 'convite';
const STORAGE_KEY = 'influencer_invite';
const TTL_MS = 30 * 24 * 60 * 60 * 1000;

export const parseInfluencerInvite = (search: string): string | null => {
  const code = new URLSearchParams(search).get(INFLUENCER_INVITE_PARAM)?.trim();
  return code && /^[A-Za-z0-9_-]{2,40}$/.test(code) ? code : null;
};

export const readStoredInvite = (raw: string | null, now = Date.now()): string | null => {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as { code?: string; at?: number };
    if (!v.code || typeof v.at !== 'number' || now - v.at > TTL_MS) return null;
    return v.code;
  } catch { return null; }
};

export const saveInfluencerInviteFromUrl = (search: string) => {
  const code = parseInfluencerInvite(search);
  if (code) try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ code, at: Date.now() })); } catch { /* noop */ }
};

export const getInfluencerInviteCode = (): string | null => {
  try { return readStoredInvite(localStorage.getItem(STORAGE_KEY)); } catch { return null; }
};

export const buildInfluencerInviteUrl = (origin: string, code: string) =>
  `${origin}/?${INFLUENCER_INVITE_PARAM}=${encodeURIComponent(code)}`;
