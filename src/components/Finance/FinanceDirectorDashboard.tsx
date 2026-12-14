import { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis } from 'recharts';
import { AlertTriangle, Download, HelpCircle, Info } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useToast } from '@/hooks/use-toast';
import { emptyFilters, filterRows, Filters, holderMismatch, isPaidStatus, periodRange, statusInfo, sumBy, toCsv, Tone } from '@/lib/financeDirectorFilters';

const brl = (v: any) => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const dt = (v: any) => (v ? new Date(v).toLocaleDateString('pt-BR') : '—');

const rpc = async (name: string, args?: any) => {
  const { data, error } = await (supabase as any).rpc(name, args);
  if (error) throw error;
  return data;
};
const useList = (name: string) => useQuery({ queryKey: ['finance', name], queryFn: () => rpc(name) as Promise<any[]> });

const toneVariant: Record<Tone, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  success: 'default', info: 'secondary', warning: 'secondary', danger: 'destructive', muted: 'outline',
};
const StatusBadge = ({ s }: { s?: string }) => {
  const i = statusInfo(s);
  return <Badge variant={toneVariant[i.tone]} className="whitespace-nowrap">{i.label}</Badge>;
};

const Help = ({ text }: { text: string }) => (
  <Tooltip><TooltipTrigger asChild><button type="button" aria-label="Ajuda" className="text-muted-foreground"><HelpCircle className="h-4 w-4" /></button></TooltipTrigger>
    <TooltipContent className="max-w-xs">{text}</TooltipContent></Tooltip>
);

const Title = ({ children, help }: { children: React.ReactNode; help?: string }) => (
  <CardTitle as="h2" className="text-base flex items-center gap-2">{children}{help && <Help text={help} />}</CardTitle>
);

const STATUS_OPTIONS = ['Pendente', 'Aprovado', 'Pago', 'Recusado', 'Cancelado'];

const FilterBar = ({ f, set, statuses = STATUS_OPTIONS }: { f: Filters; set: (f: Filters) => void; statuses?: string[] }) => (
  <div className="flex flex-wrap items-end gap-2">
    <Input aria-label="Buscar nome, e-mail, documento ou PIX" className="h-9 w-56" placeholder="Buscar nome, e-mail, documento ou PIX" value={f.search || ''} onChange={e => set({ ...f, search: e.target.value })} />
    <Select value={f.preset} onValueChange={v => set({ ...f, preset: v as Filters['preset'] })}>
      <SelectTrigger aria-label="Período" className="h-9 w-40"><SelectValue /></SelectTrigger>
      <SelectContent>
        <SelectItem value="today">Hoje</SelectItem><SelectItem value="7d">Últimos 7 dias</SelectItem>
        <SelectItem value="30d">Últimos 30 dias</SelectItem><SelectItem value="month">Este mês</SelectItem>
        <SelectItem value="custom">Personalizado</SelectItem><SelectItem value="all">Todo o período</SelectItem>
      </SelectContent>
    </Select>
    {f.preset === 'custom' && <>
      <Input type="date" aria-label="De" className="h-9 w-40" value={f.from || ''} onChange={e => set({ ...f, from: e.target.value })} />
      <Input type="date" aria-label="Até" className="h-9 w-40" value={f.to || ''} onChange={e => set({ ...f, to: e.target.value })} />
    </>}
    {statuses.length > 0 && (
      <Select value={f.status || 'all'} onValueChange={v => set({ ...f, status: v })}>
        <SelectTrigger aria-label="Status" className="h-9 w-36"><SelectValue /></SelectTrigger>
        <SelectContent><SelectItem value="all">Todos os status</SelectItem>{statuses.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
      </Select>)}
    <Input aria-label="Valor mínimo" type="number" className="h-9 w-28" placeholder="Valor mín." value={f.min || ''} onChange={e => set({ ...f, min: e.target.value })} />
    <Input aria-label="Valor máximo" type="number" className="h-9 w-28" placeholder="Valor máx." value={f.max || ''} onChange={e => set({ ...f, max: e.target.value })} />
    <Button variant="ghost" size="sm" onClick={() => set(emptyFilters)}>Limpar filtros</Button>
  </div>
);

interface Col { label: string; cell: (r: any) => React.ReactNode; csv?: (r: any) => any; total?: (rows: any[]) => React.ReactNode }
const PAGE = 25;

const DataList = ({ cols, rows, file, loading }: { cols: Col[]; rows: any[]; file: string; loading?: boolean }) => {
  const [page, setPage] = useState(0);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const p = Math.min(page, pages - 1);
  const shown = rows.slice(p * PAGE, p * PAGE + PAGE);
  const exportCsv = () => {
    const csv = toCsv(cols.filter(c => c.csv).map(c => ({ label: c.label, get: c.csv! })), rows);
    const url = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = `${file}.csv`; a.click(); URL.revokeObjectURL(url);
  };
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span role="status" aria-live="polite" aria-atomic="true">{loading ? "Carregando registros…" : `${rows.length} registro(s)`}</span>
        <Button variant="outline" size="sm" onClick={exportCsv} disabled={!rows.length}><Download className="h-4 w-4 mr-1" />Exportar planilha (CSV)</Button>
      </div>
      <div className="overflow-x-auto"><Table aria-label={file.replace(/-/g, " ")} aria-busy={!!loading}>
        <TableHeader><TableRow>{cols.map(c => <TableHead key={c.label}>{c.label}</TableHead>)}</TableRow></TableHeader>
        <TableBody>
          {rows.length > 0 && <TableRow className="bg-muted/50 font-semibold">{cols.map((c, i) => <TableCell key={c.label}>{i === 0 ? 'Total' : c.total?.(rows) ?? ''}</TableCell>)}</TableRow>}
          {loading ? <TableRow><TableCell colSpan={cols.length} className="text-center text-muted-foreground">Carregando…</TableCell></TableRow>
            : shown.length === 0 ? <TableRow><TableCell colSpan={cols.length} className="text-center text-muted-foreground">Nada encontrado com esses filtros</TableCell></TableRow>
            : shown.map((r, i) => <TableRow key={r.id ?? i}>{cols.map(c => <TableCell key={c.label}>{c.cell(r)}</TableCell>)}</TableRow>)}
        </TableBody>
      </Table></div>
      {pages > 1 && <div className="flex items-center justify-end gap-2 text-sm">
        <Button variant="outline" size="sm" disabled={p === 0} onClick={() => setPage(p - 1)}>Anterior</Button>
        <span>Página {p + 1} de {pages}</span>
        <Button variant="outline" size="sm" disabled={p >= pages - 1} onClick={() => setPage(p + 1)}>Próxima</Button>
      </div>}
    </div>
  );
};

const money = (key: string, label: string): Col => ({ label, cell: r => brl(r[key]), csv: r => Number(r[key] || 0).toFixed(2).replace('.', ','), total: rows => brl(sumBy(rows, key)) });

type Nav = (tab: string, sub?: string) => void;

const SummaryCard = ({ label, value, hint, onClick }: { label: string; value: string; hint: string; onClick?: () => void }) => (
  <Card className={onClick ? 'cursor-pointer transition-colors hover:bg-muted/50' : ''} onClick={onClick} role={onClick ? 'button' : undefined} tabIndex={onClick ? 0 : undefined}
    onKeyDown={onClick ? e => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onClick(); } } : undefined}>
    <CardContent className="p-4 space-y-1">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-2xl font-semibold">{value}</p>
      <p className="text-xs text-muted-foreground">{hint}</p>
    </CardContent>
  </Card>
);

const dayKey = (v: string) => new Date(v).toISOString().slice(0, 10);

const Overview = ({ nav }: { nav: Nav }) => {
  const { data: o } = useQuery({ queryKey: ['finance', 'overview'], queryFn: () => rpc('finance_get_overview') });
  const pw = useList('finance_list_partner_withdrawals');
  const aw = useList('finance_list_affiliate_withdrawals');
  const pu = useList('finance_list_purchases');
  const [f, setF] = useState<Filters>(emptyFilters);
  const p = pw.data || [], a = aw.data || [], b = pu.data || [];
  const st = (r: any) => String(r.status || '').toLowerCase();
  const toPay = p.filter(r => st(r) === 'approved');
  const toReview = [...p.filter(r => st(r) === 'pending'), ...a.filter(r => st(r) === 'pending')];
  const { from, to } = periodRange(f.preset, new Date(), f.from, f.to);
  const inRange = (v: any) => { if (!v) return false; const d = new Date(v); return (!from || d >= from) && (!to || d <= to); };
  const paidOut = p.filter(r => st(r) === 'paid' && inRange(r.paid_at || r.requested_at));
  const paidIn = b.filter(r => isPaidStatus(r.payment_status) && inRange(r.created_at));

  const chart = useMemo(() => {
    const m: Record<string, { dia: string; Entradas: number; Saídas: number }> = {};
    const add = (d: string, k: 'Entradas' | 'Saídas', v: number) => { const key = dayKey(d); m[key] ??= { dia: key.slice(8, 10) + '/' + key.slice(5, 7), Entradas: 0, Saídas: 0 }; m[key][k] += v; };
    paidIn.forEach(r => add(r.created_at, 'Entradas', Number(r.amount_paid || 0)));
    paidOut.forEach(r => add(r.paid_at || r.requested_at, 'Saídas', Number(r.net_amount ?? r.amount ?? 0)));
    return Object.keys(m).sort().map(k => m[k]);
  }, [paidIn, paidOut]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground"><Info className="h-4 w-4" />Clique nos cartões para abrir a lista correspondente.</div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <SummaryCard label="A pagar" value={brl(sumBy(toPay, 'net_amount'))} hint={`${toPay.length} saque(s) de parceiros aprovados aguardando pagamento`} onClick={() => nav('withdrawals', 'approved')} />
        <SummaryCard label="Aguardando análise" value={String(toReview.length)} hint="Pedidos de saque que ainda precisam de aprovação ou recusa" onClick={() => nav('withdrawals', 'pending')} />
        <SummaryCard label="Pago no período" value={brl(sumBy(paidOut, 'net_amount'))} hint={`${paidOut.length} saque(s) de parceiros pagos`} onClick={() => nav('withdrawals', 'paid')} />
        <SummaryCard label="Entradas PIX no período" value={brl(sumBy(paidIn, 'amount_paid'))} hint={`${paidIn.length} compra(s) de lances pagas`} onClick={() => nav('purchases')} />
      </div>

      <Card><CardHeader className="space-y-3">
        <Title help="Entradas = compras de lances pagas. Saídas = valor líquido dos saques de parceiros pagos. Use o período para comparar.">Entradas x saídas por dia</Title>
        <FilterBar f={f} set={setF} statuses={[]} />
      </CardHeader><CardContent>
        {chart.length === 0 ? <p className="text-sm text-muted-foreground">Sem movimentação no período.</p> :
          <div className="h-72"><ResponsiveContainer width="100%" height="100%"><BarChart data={chart}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" /><XAxis dataKey="dia" fontSize={12} /><YAxis fontSize={12} tickFormatter={v => `R$${Math.round(v / 1000)}k`} />
            <RTooltip formatter={(v: any) => brl(v)} /><Legend />
            <Bar dataKey="Entradas" fill="hsl(var(--primary))" /><Bar dataKey="Saídas" fill="hsl(var(--destructive))" />
          </BarChart></ResponsiveContainer></div>}
      </CardContent></Card>

      {o && <Card><CardHeader><Title help="Números acumulados desde o início da plataforma.">Totais gerais</Title></CardHeader><CardContent>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <SummaryCard label="Receita com lances" value={brl(o.bid_revenue)} hint="Total recebido em compras de lances" />
          <SummaryCard label="Lances vendidos" value={Number(o.bids_sold).toLocaleString('pt-BR')} hint="Quantidade de lances comprados" />
          <SummaryCard label="Pedidos de leilões" value={brl(o.orders_revenue)} hint="Valor pago pelos ganhadores dos leilões" />
          <SummaryCard label="Aportes ativos (sem Demo)" value={brl(o.active_investment)} hint="Investimento real dos contratos ativos" />
          <SummaryCard label="Repasses gerados" value={brl(o.payouts_total)} hint="Repasses semanais creditados aos parceiros" />
          <SummaryCard label="Saques de parceiros pagos" value={brl(o.partner_withdrawals_paid)} hint="Já transferido para os parceiros" />
          <SummaryCard label="Saques de parceiros em aberto" value={brl(o.partner_withdrawals_pending)} hint="Pendentes ou aprovados sem pagamento" />
          <SummaryCard label="Saques de afiliados pagos" value={brl(o.affiliate_withdrawals_paid)} hint="Comissões de afiliados já pagas" />
          <SummaryCard label="Saques de afiliados pendentes" value={brl(o.affiliate_withdrawals_pending)} hint="Comissões aguardando pagamento" />
        </div>
      </CardContent></Card>}
    </div>
  );
};

const SUBS: { v: string; label: string; match: (s: string) => boolean }[] = [
  { v: 'pending', label: 'Para analisar', match: s => s === 'pending' },
  { v: 'approved', label: 'Aprovados a pagar', match: s => s === 'approved' },
  { v: 'paid', label: 'Pagos', match: s => s === 'paid' || s === 'completed' },
  { v: 'rejected', label: 'Recusados / cancelados', match: s => ['rejected', 'cancelled', 'canceled'].includes(s) },
  { v: 'all', label: 'Todos', match: () => true },
];

const Withdrawals = ({ sub, setSub }: { sub: string; setSub: (s: string) => void }) => {
  const qc = useQueryClient();
  const { toast } = useToast();
  const pw = useList('finance_list_partner_withdrawals');
  const aw = useList('finance_list_affiliate_withdrawals');
  const po = useList('finance_list_payouts');
  const [f, setF] = useState<Filters>({ ...emptyFilters, preset: 'all' });
  const [fp, setFp] = useState<Filters>(emptyFilters);
  const [busy, setBusy] = useState<string | null>(null);
  const [reject, setReject] = useState<{ row: any; kind: 'partner' | 'affiliate' } | null>(null);
  const [reason, setReason] = useState('');
  const [details, setDetails] = useState<any>(null);

  const act = async (id: string, fn: string, args: any, ok: string) => {
    setBusy(id);
    try {
      await rpc(fn, args);
      toast({ title: ok });
      qc.invalidateQueries({ queryKey: ['finance'] });
      return true;
    } catch (e: any) {
      toast({ variant: 'destructive', title: 'Não foi possível concluir', description: e.message });
      return false;
    } finally { setBusy(null); }
  };

  const confirmReject = async () => {
    if (!reject || !reason.trim()) return;
    const ok = reject.kind === 'partner'
      ? await act(reject.row.id, 'finance_review_partner_withdrawal', { _withdrawal_id: reject.row.id, _action: 'reject', _reason: reason }, 'Saque recusado')
      : await act(reject.row.id, 'finance_reject_affiliate_withdrawal', { _withdrawal_id: reject.row.id, _reason: reason }, 'Saque recusado');
    if (ok) { setReject(null); setReason(''); }
  };

  const subMatch = SUBS.find(s => s.v === sub)!.match;
  const search = ['name', 'email', 'holder_name', 'pix_key'];
  const pRows = filterRows((pw.data || []).filter(r => subMatch(String(r.status).toLowerCase())), f, { dateKey: 'requested_at', amountKey: 'amount', searchKeys: search });
  const aRows = filterRows((aw.data || []).filter(r => subMatch(String(r.status).toLowerCase())), f, { dateKey: 'created_at', amountKey: 'amount', searchKeys: search });
  const payRows = filterRows(po.data || [], fp, { dateKey: 'period_end', amountKey: 'amount', searchKeys: ['name', 'plan_name'] });
  const count = (list: any[] | undefined, m: (s: string) => boolean) => (list || []).filter(r => m(String(r.status).toLowerCase())).length;

  const partnerCols: Col[] = [
    { label: 'Data', cell: r => dt(r.requested_at), csv: r => dt(r.requested_at) },
    { label: 'Parceiro', cell: r => <div><div>{r.name || '—'}</div><div className="text-xs text-muted-foreground">{r.plan_name}</div></div>, csv: r => r.name },
    money('amount', 'Valor'),
    money('net_amount', 'Líquido'),
    { label: 'Titular / PIX', csv: r => `${r.holder_name || ''} ${r.pix_key || ''}`, cell: r => (
      <div className="flex items-start gap-1">
        {holderMismatch(r.name, r.holder_name) && <Tooltip><TooltipTrigger asChild><AlertTriangle className="h-4 w-4 text-destructive shrink-0 mt-0.5" aria-label="Titular diferente" /></TooltipTrigger>
          <TooltipContent className="max-w-xs">O nome do titular da conta PIX parece diferente do nome do cadastro. Pelos Termos, o saque deve ir para a conta do próprio titular.</TooltipContent></Tooltip>}
        <div><div>{r.holder_name || '—'}</div><div className="text-xs text-muted-foreground break-all">{r.pix_key || '—'}</div></div>
      </div>) },
    { label: 'Status', cell: r => <StatusBadge s={r.status} />, csv: r => statusInfo(r.status).label },
    { label: 'Ações', cell: r => (
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant="outline" onClick={() => setDetails(r)}>Detalhes</Button>
        {r.status === 'PENDING' && <Button size="sm" disabled={busy === r.id} onClick={() => act(r.id, 'finance_review_partner_withdrawal', { _withdrawal_id: r.id, _action: 'approve' }, 'Saque aprovado')}>Aprovar</Button>}
        {['PENDING', 'APPROVED'].includes(r.status) && <Button size="sm" variant="destructive" disabled={busy === r.id} onClick={() => { setReason(''); setReject({ row: r, kind: 'partner' }); }}>Recusar</Button>}
        {r.rejection_reason && <span className="text-xs text-muted-foreground">{r.rejection_reason}</span>}
      </div>) },
  ];

  const affCols: Col[] = [
    { label: 'Data', cell: r => dt(r.created_at), csv: r => dt(r.created_at) },
    { label: 'Afiliado', cell: r => r.name || '—', csv: r => r.name },
    money('amount', 'Valor'),
    { label: 'PIX', cell: r => <span className="break-all">{r.pix_key || '—'}</span>, csv: r => r.pix_key },
    { label: 'Status', cell: r => <StatusBadge s={r.status} />, csv: r => statusInfo(r.status).label },
    { label: 'Ações', cell: r => r.status === 'pending'
      ? <Button size="sm" variant="destructive" disabled={busy === r.id} onClick={() => { setReason(''); setReject({ row: r, kind: 'affiliate' }); }}>Recusar</Button>
      : <span className="text-xs text-muted-foreground">{r.rejection_reason || '—'}</span> },
  ];

  const payCols: Col[] = [
    { label: 'Período', cell: r => `${dt(r.period_start)} – ${dt(r.period_end)}`, csv: r => `${dt(r.period_start)} - ${dt(r.period_end)}` },
    { label: 'Parceiro', cell: r => r.name || '—', csv: r => r.name },
    { label: 'Plano', cell: r => r.plan_name, csv: r => r.plan_name },
    { label: 'Tipo', cell: r => r.payout_type, csv: r => r.payout_type },
    money('amount', 'Valor'),
    { label: 'Status', cell: r => <StatusBadge s={r.status} />, csv: r => statusInfo(r.status).label },
  ];

  return (
    <div className="space-y-6">
      <Tabs value={sub} onValueChange={setSub}>
        <TabsList className="flex-wrap h-auto">
          {SUBS.map(s => <TabsTrigger key={s.v} value={s.v}>{s.label}{s.v !== 'all' && ` (${count(pw.data, s.match) + count(aw.data, s.match)})`}</TabsTrigger>)}
        </TabsList>
      <TabsContent value={sub} className="space-y-6">
      <FilterBar f={f} set={setF} statuses={[]} />

      <Card><CardHeader><Title help="Valor = pedido do parceiro. Líquido = valor após a taxa de saque, que é o que deve ser transferido. Clique em Detalhes para ver de onde vem o valor.">Saques de parceiros</Title></CardHeader><CardContent>
        <DataList cols={partnerCols} rows={pRows} file="saques-parceiros" loading={pw.isLoading} />
      </CardContent></Card>

      <Card><CardHeader><Title help="Saques das comissões de afiliados. O diretor financeiro pode recusar pedidos pendentes.">Saques de afiliados</Title></CardHeader><CardContent>
        <DataList cols={affCols} rows={aRows} file="saques-afiliados" loading={aw.isLoading} />
      </CardContent></Card>

      <Card><CardHeader className="space-y-3"><Title help="Repasses semanais creditados aos contratos dos parceiros.">Repasses semanais</Title><FilterBar f={fp} set={setFp} statuses={['Pago', 'Pendente', 'Cancelado']} /></CardHeader><CardContent>
        <DataList cols={payCols} rows={payRows} file="repasses" loading={po.isLoading} />
      </CardContent></Card>
      </TabsContent>
      </Tabs>

      <Dialog open={!!reject} onOpenChange={o => !o && setReject(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Recusar saque</DialogTitle>
            <DialogDescription>{reject?.row.name} · {brl(reject?.row.amount)}. O valor volta para o saldo e o motivo fica registrado.</DialogDescription></DialogHeader>
          <Textarea aria-label="Motivo da recusa (obrigatório)" aria-required="true" placeholder="Motivo da recusa (obrigatório)" value={reason} onChange={e => setReason(e.target.value)} />
          <DialogFooter>
            <Button variant="outline" onClick={() => setReject(null)}>Cancelar</Button>
            <Button variant="destructive" disabled={!reason.trim() || busy === reject?.row.id} onClick={confirmReject}>Confirmar recusa</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!details} onOpenChange={o => !o && setDetails(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Detalhes do saque</DialogTitle><DialogDescription>{details?.name} · {details?.email}</DialogDescription></DialogHeader>
          {details && <div className="space-y-2 text-sm">
            {[['Plano', details.plan_name], ['Solicitado em', dt(details.requested_at)], ['Pagamento previsto', dt(details.expected_payment_at)], ['Pago em', dt(details.paid_at)]].map(([k, v]) =>
              <div key={k} className="flex justify-between"><span className="text-muted-foreground">{k}</span><span>{v || '—'}</span></div>)}
            <div className="border-t pt-2 font-medium">Origem do valor</div>
            <div className="flex justify-between"><span className="text-muted-foreground">Repasses semanais</span><span>{brl(details.repass_amount)}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Bônus (indicação / equipe)</span><span>{brl(details.bonus_amount)}</span></div>
            <div className="flex justify-between font-medium"><span>Valor solicitado</span><span>{brl(details.amount)}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Taxa de saque</span><span>− {brl(details.fee_amount)}</span></div>
            <div className="flex justify-between font-semibold border-t pt-2"><span>Líquido a transferir</span><span>{brl(details.net_amount)}</span></div>
            <div className="border-t pt-2"><span className="text-muted-foreground">Titular / PIX: </span>{details.holder_name || '—'} · <span className="break-all">{details.pix_key || '—'}</span></div>
            {holderMismatch(details.name, details.holder_name) && <p className="flex gap-1 text-destructive"><AlertTriangle className="h-4 w-4 shrink-0" />Titular da conta diferente do nome do cadastro.</p>}
          </div>}
        </DialogContent>
      </Dialog>
    </div>
  );
};

const Purchases = () => {
  const b = useList('finance_list_purchases');
  const o = useList('finance_list_orders');
  const [fb, setFb] = useState<Filters>(emptyFilters);
  const [fo, setFo] = useState<Filters>(emptyFilters);
  const bRows = filterRows(b.data || [], fb, { dateKey: 'created_at', amountKey: 'amount_paid', searchKeys: ['name', 'email'] });
  const oRows = filterRows(o.data || [], fo, { dateKey: 'created_at', amountKey: 'final_price', searchKeys: ['name', 'product_name'] });
  return (
    <div className="space-y-6">
      <Card><CardHeader className="space-y-3"><Title help="Compras de pacotes de lances feitas por PIX.">Compras de lances</Title><FilterBar f={fb} set={setFb} /></CardHeader><CardContent>
        <DataList file="compras-lances" loading={b.isLoading} rows={bRows} cols={[
          { label: 'Data', cell: r => dt(r.created_at), csv: r => dt(r.created_at) },
          { label: 'Cliente', cell: r => <div><div>{r.name || '—'}</div><div className="text-xs text-muted-foreground">{r.email}</div></div>, csv: r => r.name },
          { label: 'Lances', cell: r => Number(r.bids_purchased || 0).toLocaleString('pt-BR'), csv: r => r.bids_purchased, total: rows => sumBy(rows, 'bids_purchased').toLocaleString('pt-BR') },
          money('amount_paid', 'Valor'),
          { label: 'Status', cell: r => <StatusBadge s={r.payment_status} />, csv: r => statusInfo(r.payment_status).label },
        ]} />
      </CardContent></Card>
      <Card><CardHeader className="space-y-3"><Title help="Produtos arrematados nos leilões e o valor que o ganhador paga.">Pedidos de leilões</Title><FilterBar f={fo} set={setFo} /></CardHeader><CardContent>
        <DataList file="pedidos-leiloes" loading={o.isLoading} rows={oRows} cols={[
          { label: 'Data', cell: r => dt(r.created_at), csv: r => dt(r.created_at) },
          { label: 'Ganhador', cell: r => r.name || '—', csv: r => r.name },
          { label: 'Produto', cell: r => r.product_name, csv: r => r.product_name },
          money('final_price', 'Preço final'),
          money('market_value', 'Valor de mercado'),
          { label: 'Status', cell: r => <StatusBadge s={r.status} />, csv: r => statusInfo(r.status).label },
        ]} />
      </CardContent></Card>
    </div>
  );
};

const Contracts = () => {
  const c = useList('finance_list_contracts');
  const [f, setF] = useState<Filters>({ ...emptyFilters, preset: 'all' });
  const [kind, setKind] = useState('all');
  const base = (c.data || []).filter(r => kind === 'all' || (kind === 'demo' ? r.is_demo : !r.is_demo));
  const rows = filterRows(base, f, { dateKey: 'created_at', amountKey: 'aporte_value', searchKeys: ['name', 'email', 'plan_name'] });
  return (
    <Card><CardHeader className="space-y-3">
      <Title help="Aporte = valor investido. Recebido = o que o contrato já gerou. Teto = limite máximo de ganhos do contrato. Contas Demo não representam investimento real.">Contratos</Title>
      <div className="flex flex-wrap gap-2">
        <FilterBar f={f} set={setF} statuses={['Ativo', 'Encerrado', 'Suspenso', 'Cancelado']} />
        <Select value={kind} onValueChange={setKind}><SelectTrigger aria-label="Tipo de conta" className="h-9 w-48"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="all">Todas as contas</SelectItem><SelectItem value="real">Só com investimento</SelectItem><SelectItem value="demo">Só Demo</SelectItem></SelectContent></Select>
      </div>
    </CardHeader><CardContent>
      <DataList file="contratos" loading={c.isLoading} rows={rows} cols={[
        { label: 'Parceiro', cell: r => r.name || '—', csv: r => r.name },
        { label: 'Plano', cell: r => `${r.plan_name}${r.is_demo ? ' (Demo)' : ''}`, csv: r => `${r.plan_name}${r.is_demo ? ' (Demo)' : ''}` },
        money('aporte_value', 'Aporte'),
        money('total_received', 'Recebido'),
        money('total_cap', 'Teto'),
        { label: 'Status', cell: r => <StatusBadge s={r.status} />, csv: r => statusInfo(r.status).label },
      ]} />
    </CardContent></Card>
  );
};

const FinanceDirectorDashboard = () => {
  const [tab, setTab] = useState('overview');
  const [sub, setSub] = useState('pending');
  const nav: Nav = (t, s) => { setTab(t); if (s) setSub(s); };
  return (
    <TooltipProvider>
      <main className="container mx-auto px-4 py-6 space-y-4">
        <div>
          <h1 className="text-2xl font-bold">Painel Financeiro</h1>
          <p className="text-sm text-muted-foreground">Acompanhe entradas, saques, repasses e contratos. Use os filtros de cada lista e exporte para planilha quando precisar.</p>
        </div>
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="flex-wrap h-auto">
            <TabsTrigger value="overview">Resumo</TabsTrigger>
            <TabsTrigger value="withdrawals">Saques e repasses</TabsTrigger>
            <TabsTrigger value="purchases">Compras e pedidos</TabsTrigger>
            <TabsTrigger value="contracts">Contratos</TabsTrigger>
          </TabsList>
          <TabsContent value="overview"><Overview nav={nav} /></TabsContent>
          <TabsContent value="withdrawals"><Withdrawals sub={sub} setSub={setSub} /></TabsContent>
          <TabsContent value="purchases"><Purchases /></TabsContent>
          <TabsContent value="contracts"><Contracts /></TabsContent>
        </Tabs>
      </main>
    </TooltipProvider>
  );
};

export default FinanceDirectorDashboard;
