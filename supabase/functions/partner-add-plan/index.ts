import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.53.0';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'https://esm.sh/zod@3.23.8';
import { createDeposit } from '../_shared/payment-router.ts';
const schema = z.union([z.object({ contractId: z.string().uuid(), planId: z.string().uuid(), cotas: z.number().int().positive() }), z.object({ action:z.literal('cancel'),additionId:z.string().uuid() })]);
const json = (data: unknown, status=200) => new Response(JSON.stringify(data), {status,headers:{...corsHeaders,'Content-Type':'application/json'}});
Deno.serve(async req => {
  if (req.method==='OPTIONS') return new Response('ok',{headers:corsHeaders});
  if (req.method!=='POST') return json({error:'Método não permitido'},405);
  try {
    const url=Deno.env.get('SUPABASE_URL')!, anon=Deno.env.get('SUPABASE_ANON_KEY')!, service=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const authorization=req.headers.get('Authorization')||'';
    if (!authorization.startsWith('Bearer ')) return json({error:'Entre novamente na sua conta.'},401);
    const {data:auth,error:authError}=await createClient(url,anon).auth.getUser(authorization.slice(7));
    if (authError || !auth.user) return json({error:'Entre novamente na sua conta.'},401);
    const parsed=schema.safeParse(await req.json());
    if (!parsed.success) return json({error:'Plano, contrato ou cotas inválidos.'},400);
    const sb=createClient(url,service);
    if ('action' in parsed.data) {
      const {error}=await sb.rpc('partner_cancel_plan_addition',{p_user_id:auth.user.id,p_addition_id:parsed.data.additionId});
      return error ? json({error:'Não foi possível desistir deste adicional.'},409) : json({cancelled:true});
    }
    const {data:raw,error}=await sb.rpc('partner_create_plan_addition',{p_user_id:auth.user.id,p_contract_id:parsed.data.contractId,p_plan_id:parsed.data.planId,p_cotas:parsed.data.cotas});
    const r=Array.isArray(raw) ? raw[0] : raw;
    if (error || !r) return json({error:error?.message||'Não foi possível preparar o adicional.'},400);
    if (r.snapshot.payment_data) return json(r.snapshot.payment_data);
    // Compare-and-set prevents simultaneous clicks issuing multiple charges for the same request.
    const {data:claimed,error:claimError}=await sb.from('partner_plan_additions').update({provider:'creating'}).eq('id',r.id).is('provider',null).select('id').maybeSingle();
    if (claimError || !claimed) return json({error:'O PIX deste adicional está sendo preparado. Tente novamente em instantes.'},409);
    try {
      const deposit=await createDeposit(sb,{amount:Number(r.amount),externalId:`plan-addition:${r.id}`,description:`Plano adicional: ${r.selected_plan_name} (${r.selected_cotas} cotas)`,payerName:auth.user.user_metadata?.full_name||'Parceiro',payerEmail:auth.user.email,payerDocument:r.snapshot.payer_cpf,authorization});
      const paymentData={...deposit,additionId:r.id,externalReference:`plan-addition:${r.id}`,paymentId:deposit.transactionId,contractId:r.partner_contract_id,previousPlanName:r.current_plan_name,newPlanName:r.current_plan_name,selectedPlanName:r.selected_plan_name,differenceToPay:Number(r.amount),newAporteValue:Number(r.snapshot.previous_aporte)+Number(r.amount),newTotalCap:Number(r.snapshot.previous_total_cap)+Number(r.snapshot.cap_delta),newWeeklyCap:Number(r.snapshot.previous_weekly_cap)+Number(r.snapshot.weekly_delta),isAddition:true};
      const {error:saveError}=await sb.from('partner_plan_additions').update({provider:deposit.gateway||'veopag',payment_id:deposit.transactionId,snapshot:{...r.snapshot,payment_data:paymentData}}).eq('id',r.id).eq('status','pending');
      if (saveError) throw new Error('Não foi possível salvar o PIX do adicional.');
      return json(paymentData);
    } catch {
      // Keep an uncertain creation locked: never issue a second PIX after an ambiguous provider response.
      return json({error:'Não foi possível concluir a criação do PIX. Este adicional precisa de conferência antes de uma nova cobrança.'},502);
    }
  } catch { return json({error:'Não foi possível preparar o adicional.'},500); }
});
