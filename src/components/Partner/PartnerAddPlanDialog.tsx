import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { FunctionsHttpError } from '@supabase/supabase-js';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Plus } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { PartnerContract, PartnerPlan, PartnerUpgradePaymentData } from '@/hooks/usePartnerContract';
import { calculatePlanAddition } from '@/lib/partnerPlanAddition';
import { useToast } from '@/hooks/use-toast';
const currency = (n: number) => new Intl.NumberFormat('pt-BR', {style:'currency',currency:'BRL'}).format(n);
export default function PartnerAddPlanDialog({contract,plans,onPaymentData}:{contract:PartnerContract;plans:PartnerPlan[];onPaymentData:(data:PartnerUpgradePaymentData)=>void}) {
  const [open,setOpen]=useState(false), [planId,setPlanId]=useState(''), [cotas,setCotas]=useState(1);
  const {toast}=useToast();
  const pendingQuery=useQuery({queryKey:['pending-plan-addition',contract.id],enabled:open,staleTime:0,queryFn:async()=>{
    const {data,error}=await supabase.from('partner_plan_additions').select('id,selected_plan_id,selected_cotas,expires_at').eq('partner_contract_id',contract.id).eq('status','pending').gt('expires_at',new Date().toISOString()).order('created_at',{ascending:false}).limit(1).maybeSingle();
    if(error) throw error;return data;
  }});
  const cancel=useMutation({mutationFn:async()=>{
    const {data,error}=await supabase.functions.invoke('partner-add-plan',{body:{action:'cancel',additionId:pendingQuery.data?.id}});
    if(error||!data?.cancelled) throw new Error('Não foi possível desistir deste adicional.');
  },onSuccess:()=>{pendingQuery.refetch();toast({title:'Desistência registrada',description:'Não pague o PIX anterior. Você pode escolher um novo adicional.'});},onError:e=>toast({title:'Não foi possível desistir',description:e.message,variant:'destructive'})});
  const current=plans.find(p=>p.name===contract.plan_name), selected=plans.find(p=>p.id===planId);
  let preview: ReturnType<typeof calculatePlanAddition>|undefined, problem='';
  if (current && selected) {
    try { preview=calculatePlanAddition(contract,current,selected,cotas); } catch (e) { problem=(e as Error).message; }
  }
  const blocked=contract.status!=='ACTIVE'||contract.financial_status!=='paid'||contract.is_demo||contract.total_received>=contract.total_cap*.8;
  const mutation=useMutation({mutationFn:async()=>{
    const {data,error}=await supabase.functions.invoke('partner-add-plan',{body:{contractId:contract.id,planId,cotas}});
    if (error) {
      let message='Não foi possível preparar o PIX do adicional.';
      if (error instanceof FunctionsHttpError) { try { message=(await error.context.json()).error||message; } catch {} }
      throw new Error(message);
    }
    return data as PartnerUpgradePaymentData;
  },onSuccess:data=>{setOpen(false);onPaymentData(data);},onError:e=>toast({title:'Não foi possível adicionar',description:e.message,variant:'destructive'})});
  return <Dialog open={open} onOpenChange={setOpen}>
    <DialogTrigger asChild><Button variant="outline" disabled={blocked} title={blocked?'Disponível para contrato ativo e pago, abaixo de 80% do teto.':undefined}><Plus className="w-4 h-4 mr-2"/>Adicionar plano</Button></DialogTrigger>
    <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
      <DialogHeader><DialogTitle>Adicionar plano à carteira</DialogTitle></DialogHeader>
      <DialogDescription>Seu plano <strong>{contract.plan_name}</strong> será mantido. O plano escolhido define o valor da compra; os ganhos e limites seguem as proporções do seu plano atual. Seus créditos anteriores permanecem intactos.</DialogDescription>
      {pendingQuery.data && <Alert><AlertDescription>Existe um adicional pendente. Desistir não cancela uma transferência bancária: não pague o PIX anterior depois da desistência.<div className="flex gap-2 flex-wrap mt-2"><Button variant="outline" size="sm" onClick={()=>{setPlanId(pendingQuery.data.selected_plan_id);setCotas(pendingQuery.data.selected_cotas);}}>Retomar seleção pendente</Button><Button variant="outline" size="sm" disabled={cancel.isPending} onClick={()=>cancel.mutate()}>Desistir do adicional pendente</Button></div></AlertDescription></Alert>}
      <div className="space-y-2"><Label htmlFor="additional-plan">Plano adicional</Label><Select value={planId} onValueChange={id=>{setPlanId(id);setCotas(1);}}><SelectTrigger id="additional-plan"><SelectValue placeholder="Escolha um plano"/></SelectTrigger><SelectContent>{plans.filter(p=>p.is_active).map(p=><SelectItem key={p.id} value={p.id}>{p.display_name} — {currency(p.aporte_value)}</SelectItem>)}</SelectContent></Select></div>
      {selected && <div className="space-y-2"><Label htmlFor="additional-cotas">Cotas do plano adicional</Label><Select value={String(cotas)} onValueChange={v=>setCotas(Number(v))}><SelectTrigger id="additional-cotas"><SelectValue/></SelectTrigger><SelectContent>{Array.from({length:selected.max_cotas||1},(_,i)=><SelectItem key={i} value={String(i+1)}>{i+1} cota{i?'s':''}</SelectItem>)}</SelectContent></Select></div>}
      {preview && <dl className="space-y-2 text-sm rounded-lg border p-4" aria-label="Resumo da compra adicional">{[['Plano atual mantido',contract.plan_name],['Aporte atual',currency(contract.aporte_value)],['Valor a pagar por PIX',currency(preview.amount)],['Novo aporte na carteira',currency(preview.newAporte)],['Aumento do teto',currency(preview.newTotalCap-contract.total_cap)],['Novo teto total',currency(preview.newTotalCap)],['Novo limite semanal',currency(preview.newWeeklyCap)]].map(([title,value])=><div key={title} className="flex justify-between gap-4"><dt>{title}</dt><dd className="font-semibold text-right">{value}</dd></div>)}</dl>}
      {problem && <Alert variant="destructive"><AlertDescription role="alert">{problem}</AlertDescription></Alert>}
      <p className="text-xs text-muted-foreground">O adicional será registrado após a confirmação do PIX. Limites não representam garantia de repasse.</p>
      <Button disabled={!preview||mutation.isPending} onClick={()=>mutation.mutate()}>{mutation.isPending?'Preparando PIX...':'Gerar PIX do adicional'}</Button>
    </DialogContent>
  </Dialog>;
}
