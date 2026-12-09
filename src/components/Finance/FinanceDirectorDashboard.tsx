import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';

const brl = (v: any) => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const dt = (v: any) => (v ? new Date(v).toLocaleDateString('pt-BR') : '—');

const rpc = async (name: string, args?: any) => {
  const { data, error } = await (supabase as any).rpc(name, args);
  if (error) throw error;
  return data;
};
const useList = (name: string) => useQuery({ queryKey: ['finance', name], queryFn: () => rpc(name) as Promise<any[]> });

const Stat = ({ label, value }: { label: string; value: string }) => (
  <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">{label}</p><p className="text-xl font-semibold">{value}</p></CardContent></Card>
);

const Simple = ({ cols, rows }: { cols: string[]; rows: (string | JSX.Element)[][] }) => (
  <div className="overflow-x-auto"><Table>
    <TableHeader><TableRow>{cols.map(c => <TableHead key={c}>{c}</TableHead>)}</TableRow></TableHeader>
    <TableBody>{rows.length === 0 ? <TableRow><TableCell colSpan={cols.length} className="text-center text-muted-foreground">Nada encontrado</TableCell></TableRow>
      : rows.map((r, i) => <TableRow key={i}>{r.map((c, j) => <TableCell key={j}>{c}</TableCell>)}</TableRow>)}</TableBody>
  </Table></div>
);

const Overview = () => {
  const { data: o } = useQuery({ queryKey: ['finance', 'overview'], queryFn: () => rpc('finance_get_overview') });
  if (!o) return <p className="text-muted-foreground">Carregando…</p>;
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
      <Stat label="Receita com lances" value={brl(o.bid_revenue)} />
      <Stat label="Lances vendidos" value={Number(o.bids_sold).toLocaleString('pt-BR')} />
      <Stat label="Pedidos de leilões" value={brl(o.orders_revenue)} />
      <Stat label="Aportes ativos (sem Demo)" value={brl(o.active_investment)} />
      <Stat label="Repasses gerados" value={brl(o.payouts_total)} />
      <Stat label="Saques de parceiros pagos" value={brl(o.partner_withdrawals_paid)} />
      <Stat label="Saques de parceiros em aberto" value={brl(o.partner_withdrawals_pending)} />
      <Stat label="Saques de afiliados pagos" value={brl(o.affiliate_withdrawals_paid)} />
      <Stat label="Saques de afiliados pendentes" value={brl(o.affiliate_withdrawals_pending)} />
    </div>
  );
};

const Withdrawals = () => {
  const qc = useQueryClient();
  const { toast } = useToast();
  const pw = useList('finance_list_partner_withdrawals');
  const aw = useList('finance_list_affiliate_withdrawals');
  const po = useList('finance_list_payouts');
  const [reason, setReason] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);

  const act = async (id: string, fn: string, args: any, ok: string) => {
    setBusy(id);
    try {
      await rpc(fn, args);
      toast({ title: ok });
      qc.invalidateQueries({ queryKey: ['finance'] });
    } catch (e: any) {
      toast({ variant: 'destructive', title: 'Não foi possível concluir', description: e.message });
    } finally { setBusy(null); }
  };

  const reasonInput = (id: string) => (
    <Input className="h-8 w-40" placeholder="Motivo da recusa" value={reason[id] || ''} onChange={e => setReason(r => ({ ...r, [id]: e.target.value }))} />
  );

  return (
    <div className="space-y-6">
      <Card><CardHeader><CardTitle className="text-base">Saques de parceiros</CardTitle></CardHeader><CardContent>
        <Simple cols={['Data', 'Parceiro', 'Valor', 'Líquido', 'Titular / PIX', 'Status', 'Ações']}
          rows={(pw.data || []).map(w => [dt(w.requested_at), w.name || '—', brl(w.amount), brl(w.net_amount), `${w.holder_name || '—'} · ${w.pix_key || '—'}`,
            <Badge variant="outline">{w.status}</Badge>,
            ['PENDING', 'APPROVED'].includes(w.status) ? (
              <div className="flex flex-wrap items-center gap-2">
                {w.status === 'PENDING' && <Button size="sm" disabled={busy === w.id} onClick={() => act(w.id, 'finance_review_partner_withdrawal', { _withdrawal_id: w.id, _action: 'approve' }, 'Saque aprovado')}>Aprovar</Button>}
                {reasonInput(w.id)}
                <Button size="sm" variant="destructive" disabled={busy === w.id || !reason[w.id]?.trim()} onClick={() => act(w.id, 'finance_review_partner_withdrawal', { _withdrawal_id: w.id, _action: 'reject', _reason: reason[w.id] }, 'Saque recusado')}>Recusar</Button>
              </div>) : (w.rejection_reason || '—')])} />
      </CardContent></Card>

      <Card><CardHeader><CardTitle className="text-base">Saques de afiliados</CardTitle></CardHeader><CardContent>
        <Simple cols={['Data', 'Afiliado', 'Valor', 'PIX', 'Status', 'Ações']}
          rows={(aw.data || []).map(w => [dt(w.created_at), w.name || '—', brl(w.amount), w.pix_key || '—', <Badge variant="outline">{w.status}</Badge>,
            w.status === 'pending' ? (
              <div className="flex flex-wrap items-center gap-2">
                {reasonInput(w.id)}
                <Button size="sm" variant="destructive" disabled={busy === w.id || !reason[w.id]?.trim()} onClick={() => act(w.id, 'finance_reject_affiliate_withdrawal', { _withdrawal_id: w.id, _reason: reason[w.id] }, 'Saque recusado')}>Recusar</Button>
              </div>) : (w.rejection_reason || '—')])} />
      </CardContent></Card>

      <Card><CardHeader><CardTitle className="text-base">Repasses semanais</CardTitle></CardHeader><CardContent>
        <Simple cols={['Período', 'Parceiro', 'Plano', 'Tipo', 'Valor', 'Status']}
          rows={(po.data || []).map(p => [`${dt(p.period_start)} – ${dt(p.period_end)}`, p.name || '—', p.plan_name, p.payout_type, brl(p.amount), p.status])} />
      </CardContent></Card>
    </div>
  );
};

const Purchases = () => {
  const b = useList('finance_list_purchases');
  const o = useList('finance_list_orders');
  return (
    <div className="space-y-6">
      <Card><CardHeader><CardTitle className="text-base">Compras de lances</CardTitle></CardHeader><CardContent>
        <Simple cols={['Data', 'Cliente', 'Lances', 'Valor', 'Status']}
          rows={(b.data || []).map(p => [dt(p.created_at), p.name || '—', String(p.bids_purchased), brl(p.amount_paid), p.payment_status || '—'])} />
      </CardContent></Card>
      <Card><CardHeader><CardTitle className="text-base">Pedidos de leilões</CardTitle></CardHeader><CardContent>
        <Simple cols={['Data', 'Ganhador', 'Produto', 'Preço final', 'Valor de mercado', 'Status']}
          rows={(o.data || []).map(p => [dt(p.created_at), p.name || '—', p.product_name, brl(p.final_price), brl(p.market_value), p.status])} />
      </CardContent></Card>
    </div>
  );
};

const Contracts = () => {
  const c = useList('finance_list_contracts');
  const rows = c.data || [];
  const sum = (k: string) => rows.reduce((s, r) => s + Number(r[k] || 0), 0);
  return (
    <Card><CardHeader><CardTitle className="text-base">Contratos ({rows.length})</CardTitle></CardHeader><CardContent>
      <Simple cols={['Parceiro', 'Plano', 'Aporte', 'Recebido', 'Teto', 'Status']}
        rows={[[<strong>Total</strong>, '', <strong>{brl(sum('aporte_value'))}</strong>, <strong>{brl(sum('total_received'))}</strong>, <strong>{brl(sum('total_cap'))}</strong>, ''],
          ...rows.map(r => [r.name || '—', `${r.plan_name}${r.is_demo ? ' (Demo)' : ''}`, brl(r.aporte_value), brl(r.total_received), brl(r.total_cap), r.status])]} />
    </CardContent></Card>
  );
};

const FinanceDirectorDashboard = () => (
  <div className="container mx-auto px-4 py-6 space-y-4">
    <h1 className="text-2xl font-bold">Painel Financeiro</h1>
    <Tabs defaultValue="overview">
      <TabsList className="flex-wrap h-auto">
        <TabsTrigger value="overview">Financeiro</TabsTrigger>
        <TabsTrigger value="withdrawals">Saques e repasses</TabsTrigger>
        <TabsTrigger value="purchases">Compras e pedidos</TabsTrigger>
        <TabsTrigger value="contracts">Contratos</TabsTrigger>
      </TabsList>
      <TabsContent value="overview"><Overview /></TabsContent>
      <TabsContent value="withdrawals"><Withdrawals /></TabsContent>
      <TabsContent value="purchases"><Purchases /></TabsContent>
      <TabsContent value="contracts"><Contracts /></TabsContent>
    </Tabs>
  </div>
);

export default FinanceDirectorDashboard;
