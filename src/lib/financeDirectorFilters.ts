export type Tone = 'warning' | 'info' | 'success' | 'danger' | 'muted';
const STATUS: Record<string, [string, Tone]> = {
  pending: ['Pendente', 'warning'], approved: ['Aprovado', 'info'], paid: ['Pago', 'success'],
  completed: ['Pago', 'success'], credited: ['Creditado', 'success'], rejected: ['Recusado', 'danger'],
  failed: ['Falhou', 'danger'], cancelled: ['Cancelado', 'muted'], canceled: ['Cancelado', 'muted'],
  active: ['Ativo', 'success'], closed: ['Encerrado', 'muted'], suspended: ['Suspenso', 'danger'],
  expired: ['Expirado', 'muted'], reserved: ['Reservado', 'info'], processing: ['Processando', 'info'],
  delivered: ['Entregue', 'success'], shipped: ['Enviado', 'info'], pending_payment: ['Aguardando pagamento', 'warning'],
};
export const statusInfo = (s?: string | null): { label: string; tone: Tone } => {
  const hit = STATUS[String(s || '').toLowerCase()];
  return hit ? { label: hit[0], tone: hit[1] } : { label: s || '—', tone: 'muted' };
};
export const isPaidStatus = (s?: string | null) => ['paid', 'completed', 'approved', 'credited'].includes(String(s || '').toLowerCase());

export type Preset = 'all' | 'today' | '7d' | '30d' | 'month' | 'custom';
export const periodRange = (preset: Preset, now = new Date(), from?: string, to?: string): { from?: Date; to?: Date } => {
  const start = new Date(now); start.setHours(0, 0, 0, 0);
  if (preset === 'today') return { from: start };
  if (preset === '7d') { start.setDate(start.getDate() - 6); return { from: start }; }
  if (preset === '30d') { start.setDate(start.getDate() - 29); return { from: start }; }
  if (preset === 'month') { start.setDate(1); return { from: start }; }
  if (preset === 'custom') {
    const f = from ? new Date(`${from}T00:00:00`) : undefined;
    const t = to ? new Date(`${to}T23:59:59.999`) : undefined;
    return { from: f, to: t };
  }
  return {};
};

export interface Filters { preset: Preset; from?: string; to?: string; search?: string; status?: string; min?: string; max?: string }
export const emptyFilters: Filters = { preset: '30d', search: '', status: 'all', min: '', max: '' };

const norm = (v: any) => String(v ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export function filterRows<T extends Record<string, any>>(rows: T[], f: Filters, opts: { dateKey: string; amountKey: string; searchKeys: string[] }, now = new Date()): T[] {
  const { from, to } = periodRange(f.preset, now, f.from, f.to);
  const q = norm(f.search).trim();
  const qDigits = q.replace(/\D/g, '');
  const min = f.min ? Number(f.min) : undefined;
  const max = f.max ? Number(f.max) : undefined;
  return rows.filter(r => {
    const d = r[opts.dateKey] ? new Date(r[opts.dateKey]) : null;
    if (from && (!d || d < from)) return false;
    if (to && (!d || d > to)) return false;
    if (f.status && f.status !== 'all' && statusInfo(r.status ?? r.payment_status).label !== f.status) return false;
    const a = Number(r[opts.amountKey] || 0);
    if (min !== undefined && a < min) return false;
    if (max !== undefined && a > max) return false;
    if (q) {
      const hay = opts.searchKeys.map(k => norm(r[k])).join(' ');
      if (!hay.includes(q) && !(qDigits.length >= 3 && hay.replace(/\D/g, '').includes(qDigits))) return false;
    }
    return true;
  });
}

export const sumBy = (rows: any[], key: string) => rows.reduce((s, r) => s + Number(r[key] || 0), 0);

/** True when the PIX holder name clearly differs from the account name (Termos: só conta do titular). */
export const holderMismatch = (name?: string | null, holder?: string | null) => {
  const a = norm(name).replace(/\b(ltda|me|eireli|s\/?a)\b/g, '').replace(/[^a-z ]/g, ' ').split(/\s+/).filter(w => w.length > 2);
  const b = new Set(norm(holder).replace(/[^a-z ]/g, ' ').split(/\s+/).filter(w => w.length > 2));
  if (!a.length || !b.size) return false;
  const shared = a.filter(w => b.has(w)).length;
  return shared < Math.min(2, a.length);
};

export const toCsv = (cols: { label: string; get: (r: any) => any }[], rows: any[]) => {
  const esc = (v: any) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  return [cols.map(c => esc(c.label)).join(';'), ...rows.map(r => cols.map(c => esc(c.get(r))).join(';'))].join('\n');
};
