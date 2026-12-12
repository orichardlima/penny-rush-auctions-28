-- lovable-cron-fallback-reviewed: wake-on-enqueue recovery backstop for missed provider webhooks; unschedules itself after drain
CREATE TABLE public.mercadopago_charges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tx_id text NOT NULL UNIQUE,
  external_reference text NOT NULL,
  user_id uuid NOT NULL,
  amount numeric NOT NULL,
  payer_cpf text NOT NULL,
  pix_copy_paste text,
  snapshot jsonb NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  attempts integer NOT NULL DEFAULT 0,
  next_retry_at timestamptz NOT NULL DEFAULT now() + interval '2 minutes',
  retry_until timestamptz NOT NULL DEFAULT now() + interval '12 hours',
  lease_until timestamptz,
  last_error text,
  processed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.mercadopago_charges TO service_role;
GRANT SELECT ON public.mercadopago_charges TO authenticated;
ALTER TABLE public.mercadopago_charges ENABLE ROW LEVEL SECURITY;
CREATE INDEX mercadopago_charges_pending_idx ON public.mercadopago_charges(next_retry_at) WHERE status='pending';
CREATE INDEX mercadopago_charges_ref_idx ON public.mercadopago_charges(user_id, external_reference);
CREATE TRIGGER mercadopago_charges_updated BEFORE UPDATE ON public.mercadopago_charges FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TABLE public.mercadopago_recovery_tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  expires_at timestamptz NOT NULL DEFAULT now() + interval '2 minutes',
  used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.mercadopago_recovery_tickets TO service_role;
ALTER TABLE public.mercadopago_recovery_tickets ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.mercadopago_claim_pending()
RETURNS SETOF public.mercadopago_charges LANGUAGE sql SECURITY DEFINER SET search_path TO 'public' AS $f$
 UPDATE public.mercadopago_charges SET lease_until=now()+interval '90 seconds', attempts=attempts+1
 WHERE id IN (SELECT id FROM public.mercadopago_charges WHERE status='pending' AND next_retry_at<=now() AND retry_until>now() AND (lease_until IS NULL OR lease_until<now()) ORDER BY next_retry_at FOR UPDATE SKIP LOCKED LIMIT 20)
 RETURNING *;
$f$;

CREATE OR REPLACE FUNCTION public.mercadopago_consume_recovery_ticket(p_ticket uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $f$
BEGIN UPDATE public.mercadopago_recovery_tickets SET used_at=now() WHERE id=p_ticket AND used_at IS NULL AND expires_at>now(); RETURN FOUND; END $f$;

CREATE OR REPLACE FUNCTION public.mercadopago_refresh_recovery()
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $f$
DECLARE ticket uuid; job bigint; publishable text;
BEGIN
  PERFORM pg_advisory_xact_lock(59281647);
  UPDATE public.mercadopago_charges SET status='review', last_error='Recovery window elapsed; manual verification required'
  WHERE status='pending' AND retry_until<=now();
  SELECT jobid INTO job FROM cron.job WHERE jobname='mercadopago-pending-recovery';
  IF NOT EXISTS (SELECT 1 FROM public.mercadopago_charges WHERE status='pending') THEN
    IF job IS NOT NULL THEN PERFORM cron.unschedule(job); END IF;
    RETURN;
  END IF;
  IF job IS NULL THEN
    PERFORM cron.schedule('mercadopago-pending-recovery','* * * * *','SELECT public.mercadopago_refresh_recovery();');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.mercadopago_charges WHERE status='pending' AND next_retry_at<=now() AND (lease_until IS NULL OR lease_until<now())) THEN RETURN; END IF;
  IF EXISTS (SELECT 1 FROM public.mercadopago_recovery_tickets WHERE used_at IS NULL AND expires_at>now()) THEN RETURN; END IF;
  INSERT INTO public.mercadopago_recovery_tickets DEFAULT VALUES RETURNING id INTO ticket;
  publishable := coalesce(nullif(current_setting('supabase.anon_key', true), ''), 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRsY2RpZGtreGlnb2ZkaHhuenpvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTM0NTY0NzMsImV4cCI6MjA2OTAzMjQ3M30.fzDV-B0p7U5FnbpjpvRH6KI0ldyRPzPXMcuSw3fnv5k');
  PERFORM net.http_post(
    url := 'https://tlcdidkkxigofdhxnzzo.supabase.co/functions/v1/mercadopago-recover-payments',
    headers := jsonb_build_object('Content-Type','application/json','apikey',publishable),
    body := jsonb_build_object('ticket', ticket),
    timeout_milliseconds := 60000);
END $f$;

CREATE OR REPLACE FUNCTION public.mercadopago_wake_recovery()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $f$ BEGIN PERFORM public.mercadopago_refresh_recovery(); RETURN NULL; END $f$;
CREATE TRIGGER mercadopago_wake_on_enqueue AFTER INSERT ON public.mercadopago_charges FOR EACH STATEMENT EXECUTE FUNCTION public.mercadopago_wake_recovery();

CREATE OR REPLACE FUNCTION public.mercadopago_apply_paid(p_charge_id uuid, p_tx_id text, p_amount numeric, p_cpf text, p_confirmed_at timestamp with time zone DEFAULT now())
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE q public.mercadopago_charges%rowtype; c public.partner_contracts%rowtype; b public.bid_purchases%rowtype;
 i public.partner_payment_intents%rowtype; d public.partner_credit_debts%rowtype; o public.orders%rowtype;
 s jsonb; typ text; entity uuid; plan public.partner_plans%rowtype; previous record; commission record; n numeric; v_confirmation uuid;
BEGIN
 SELECT * INTO q FROM public.mercadopago_charges WHERE id=p_charge_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Charge not found'; END IF;
 IF q.tx_id IS DISTINCT FROM p_tx_id OR p_amount IS NULL OR round(p_amount,2)<>round(q.amount,2) OR p_amount<=0 OR p_cpf IS DISTINCT FROM q.payer_cpf THEN RAISE EXCEPTION 'Payment identity, amount or payer mismatch'; END IF;
 IF q.status='completed' THEN RETURN jsonb_build_object('status','paid','already_processed',true); END IF;
 IF q.status<>'pending' THEN RAISE EXCEPTION 'Charge requires review'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.profiles WHERE user_id=q.user_id AND cpf=q.payer_cpf AND NOT coalesce(is_blocked,false) AND profile_complete) THEN RAISE EXCEPTION 'Profile not eligible'; END IF;
 s:=q.snapshot; typ:=s->>'type'; entity:=(s->>'entity_id')::uuid;
 PERFORM pg_advisory_xact_lock(hashtextextended(q.user_id::text,9281));
 SELECT * INTO previous FROM public.payment_confirmations WHERE provider='mercadopago' AND (external_transaction_id=q.tx_id OR external_reference=q.id::text) LIMIT 1;
 IF FOUND THEN RAISE EXCEPTION 'Payment already used; review required'; END IF;
 INSERT INTO public.payment_confirmations(provider,external_transaction_id,external_reference,entity_type,amount,raw_payload)
 VALUES('mercadopago',q.tx_id,q.id::text,typ,q.amount,jsonb_build_object('charge_id',q.id,'reference',q.external_reference,'source','authenticated_api_status')) RETURNING id INTO v_confirmation;
 IF typ='bid_purchase' THEN
  SELECT * INTO b FROM public.bid_purchases WHERE id=entity FOR UPDATE;
  IF NOT FOUND OR b.user_id<>q.user_id OR b.payment_id IS DISTINCT FROM q.tx_id OR b.amount_paid<>q.amount OR b.payment_status<>'pending' THEN RAISE EXCEPTION 'Purchase changed or already paid'; END IF;
  UPDATE public.bid_purchases SET payment_status='completed',payment_confirmed_at=p_confirmed_at,webhook_received_at=now(),gateway_event_id=q.tx_id WHERE id=b.id;
  PERFORM public.credit_paid_bid_purchase(b.user_id,b.id,b.bids_purchased,b.amount_paid,'production','mercadopago',NULL,q.tx_id,q.tx_id,md5(q.tx_id),b.created_at,p_confirmed_at,now());
  FOR commission IN SELECT * FROM public.affiliate_commissions WHERE purchase_id=b.id AND status='pending' FOR UPDATE LOOP
   UPDATE public.affiliate_commissions SET status='approved',approved_at=now() WHERE id=commission.id;
   UPDATE public.affiliates SET commission_balance=coalesce(commission_balance,0)+commission.commission_amount,total_commission_earned=coalesce(total_commission_earned,0)+commission.commission_amount,total_conversions=coalesce(total_conversions,0)+1 WHERE id=commission.affiliate_id;
  END LOOP;
 ELSIF typ='partner_intent' THEN
  SELECT * INTO i FROM public.partner_payment_intents WHERE id=entity FOR UPDATE;
  IF NOT FOUND OR i.user_id<>q.user_id OR i.payment_id IS DISTINCT FROM q.tx_id OR i.aporte_value<>q.amount OR i.payment_status<>'pending' THEN RAISE EXCEPTION 'Intent changed or already paid'; END IF;
  IF EXISTS(SELECT 1 FROM public.partner_contracts WHERE user_id=q.user_id AND status='ACTIVE') THEN RAISE EXCEPTION 'Active contract exists; review required'; END IF;
  INSERT INTO public.partner_contracts(user_id,plan_name,aporte_value,weekly_cap,total_cap,cotas,status,payment_status,payment_id,referred_by_user_id,referral_code,bonus_bids_received)
  VALUES(i.user_id,i.plan_name,i.aporte_value,i.weekly_cap,i.total_cap,coalesce(i.cotas,1),'ACTIVE','completed',q.tx_id,i.referred_by_user_id,upper(substr(replace(gen_random_uuid()::text,'-',''),1,8)),coalesce(i.bonus_bids,0));
  UPDATE public.partner_payment_intents SET payment_status='approved' WHERE id=i.id;
 ELSIF typ='order' THEN
  SELECT * INTO o FROM public.orders WHERE id=entity FOR UPDATE;
  IF NOT FOUND OR o.winner_id<>q.user_id OR o.payment_id IS DISTINCT FROM q.tx_id OR o.final_price<>q.amount OR o.status<>'awaiting_payment' THEN RAISE EXCEPTION 'Order changed or already paid'; END IF;
  UPDATE public.orders SET status='paid',payment_method='PIX' WHERE id=o.id;
 ELSIF typ='credit' THEN
  SELECT * INTO d FROM public.partner_credit_debts WHERE id=entity FOR UPDATE;
  IF NOT FOUND OR d.user_id<>q.user_id OR d.status IN ('PAID','WRITTEN_OFF') OR d.amount-coalesce(d.paid_amount,0)<q.amount THEN RAISE EXCEPTION 'Debt changed or already paid'; END IF;
  n:=coalesce(d.paid_amount,0)+q.amount;
  UPDATE public.partner_credit_debts SET paid_amount=n,status=CASE WHEN n>=amount THEN 'PAID' ELSE status END,paid_at=CASE WHEN n>=amount THEN now() ELSE paid_at END,payment_transaction_id=q.tx_id WHERE id=d.id;
  UPDATE public.partner_credit_lines SET used_amount=greatest(0,used_amount-q.amount) WHERE id=d.credit_line_id;
  INSERT INTO public.partner_credit_transactions(credit_line_id,user_id,debt_id,tx_type,amount,description) VALUES(d.credit_line_id,d.user_id,d.id,'REPAYMENT',q.amount,'Devolução PIX Mercado Pago: '||q.tx_id);
 ELSIF typ IN ('regularize','upgrade','cotas-upgrade') THEN
  SELECT * INTO c FROM public.partner_contracts WHERE id=entity FOR UPDATE;
  IF NOT FOUND OR c.user_id<>q.user_id OR c.status<>'ACTIVE' THEN RAISE EXCEPTION 'Contract not eligible'; END IF;
  IF typ='regularize' THEN
   IF c.financial_status='paid' OR c.aporte_value<>q.amount THEN RAISE EXCEPTION 'Contract changed or regularized'; END IF;
   UPDATE public.partner_contracts SET financial_status='paid',financial_status_note='Pagamento regularizado via PIX Mercado Pago',financial_status_updated_at=now() WHERE id=c.id;
  ELSE
   IF c.total_received>=c.total_cap*0.8 OR c.plan_name IS DISTINCT FROM s->>'previous_plan_name' OR c.cotas<>(s->>'previous_cotas')::integer OR c.aporte_value<>(s->>'previous_aporte')::numeric THEN RAISE EXCEPTION 'Upgrade eligibility or source changed'; END IF;
   IF (s->>'new_aporte')::numeric-c.aporte_value<>q.amount THEN RAISE EXCEPTION 'Upgrade amount mismatch'; END IF;
   INSERT INTO public.partner_upgrades(partner_contract_id,previous_plan_name,previous_aporte_value,previous_weekly_cap,previous_total_cap,new_plan_name,new_aporte_value,new_weekly_cap,new_total_cap,total_received_at_upgrade,difference_paid,notes)
   VALUES(c.id,c.plan_name,c.aporte_value,c.weekly_cap,c.total_cap,s->>'new_plan_name',(s->>'new_aporte')::numeric,(s->>'new_weekly_cap')::numeric,(s->>'new_total_cap')::numeric,c.total_received,q.amount,'Mercado Pago TX: '||q.tx_id);
   UPDATE public.partner_contracts SET plan_name=s->>'new_plan_name',cotas=(s->>'new_cotas')::integer,aporte_value=(s->>'new_aporte')::numeric,weekly_cap=(s->>'new_weekly_cap')::numeric,total_cap=(s->>'new_total_cap')::numeric,bonus_bids_received=(s->>'new_bonus_bids')::integer WHERE id=c.id;
  END IF;
 ELSE RAISE EXCEPTION 'Unsupported Mercado Pago charge'; END IF;
 UPDATE public.mercadopago_charges SET status='completed',processed_at=now(),lease_until=NULL,last_error=NULL WHERE id=q.id;
 RETURN jsonb_build_object('status','paid','processed',true);
END; $function$;

REVOKE ALL ON FUNCTION public.mercadopago_apply_paid(uuid,text,numeric,text,timestamptz) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.mercadopago_claim_pending() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.mercadopago_consume_recovery_ticket(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.mercadopago_refresh_recovery() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.mercadopago_wake_recovery() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.mercadopago_apply_paid(uuid,text,numeric,text,timestamptz) TO service_role;
GRANT EXECUTE ON FUNCTION public.mercadopago_claim_pending() TO service_role;
GRANT EXECUTE ON FUNCTION public.mercadopago_consume_recovery_ticket(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.mercadopago_refresh_recovery() TO service_role;
CREATE POLICY "No client access" ON public.mercadopago_recovery_tickets FOR ALL TO authenticated USING (false) WITH CHECK (false);
CREATE POLICY "Admins read Mercado Pago charges" ON public.mercadopago_charges FOR SELECT TO authenticated USING (public.is_admin_user((select auth.uid())));