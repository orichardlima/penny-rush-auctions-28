DO $$ BEGIN
  CREATE TYPE public.app_role AS ENUM ('admin','finance_director');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid,
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own roles" ON public.user_roles FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_admin_user(auth.uid()));

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public._is_finance_reader(_uid uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT _uid IS NOT NULL AND (coalesce(public.is_admin_user(_uid), false) OR public.has_role(_uid, 'finance_director'))
$$;
REVOKE EXECUTE ON FUNCTION public._is_finance_reader(uuid) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public._is_finance_reader(uuid) TO service_role;

-- Overview
CREATE OR REPLACE FUNCTION public.finance_get_overview()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE r jsonb;
BEGIN
  IF NOT public._is_finance_reader(auth.uid()) THEN RAISE EXCEPTION 'Acesso negado'; END IF;
  SELECT jsonb_build_object(
    'bid_revenue', (SELECT coalesce(sum(amount_paid),0) FROM bid_purchases WHERE payment_status IN ('completed','approved','paid')),
    'bid_purchases_count', (SELECT count(*) FROM bid_purchases WHERE payment_status IN ('completed','approved','paid')),
    'bids_sold', (SELECT coalesce(sum(bids_purchased),0) FROM bid_purchases WHERE payment_status IN ('completed','approved','paid')),
    'orders_revenue', (SELECT coalesce(sum(final_price),0) FROM orders WHERE status NOT IN ('cancelled')),
    'active_investment', (SELECT coalesce(sum(aporte_value),0) FROM partner_contracts WHERE status='ACTIVE' AND NOT coalesce(is_demo,false)),
    'active_contracts', (SELECT count(*) FROM partner_contracts WHERE status='ACTIVE'),
    'payouts_total', (SELECT coalesce(sum(amount),0) FROM partner_payouts WHERE status <> 'CANCELLED'),
    'partner_withdrawals_paid', (SELECT coalesce(sum(amount),0) FROM partner_withdrawals WHERE status='PAID'),
    'partner_withdrawals_pending', (SELECT coalesce(sum(amount),0) FROM partner_withdrawals WHERE status IN ('PENDING','APPROVED','PROCESSING')),
    'affiliate_withdrawals_paid', (SELECT coalesce(sum(amount),0) FROM affiliate_withdrawals WHERE status='completed'),
    'affiliate_withdrawals_pending', (SELECT coalesce(sum(amount),0) FROM affiliate_withdrawals WHERE status='pending')
  ) INTO r;
  RETURN r;
END $$;

CREATE OR REPLACE FUNCTION public.finance_list_partner_withdrawals(_limit int DEFAULT 300)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public._is_finance_reader(auth.uid()) THEN RAISE EXCEPTION 'Acesso negado'; END IF;
  RETURN coalesce((SELECT jsonb_agg(x ORDER BY x->>'requested_at' DESC) FROM (
    SELECT jsonb_build_object('id', w.id, 'amount', w.amount, 'net_amount', w.net_amount, 'fee_amount', w.fee_amount,
      'status', w.status, 'requested_at', w.requested_at, 'paid_at', w.paid_at, 'balance_source', w.balance_source,
      'rejection_reason', w.rejection_reason, 'holder_name', w.payment_details->>'holder_name',
      'pix_key', w.payment_details->>'pix_key', 'name', p.full_name, 'email', p.email, 'plan_name', c.plan_name) x
    FROM partner_withdrawals w JOIN partner_contracts c ON c.id = w.partner_contract_id
    LEFT JOIN profiles p ON p.user_id = c.user_id
    ORDER BY w.requested_at DESC LIMIT least(_limit, 1000)) s), '[]'::jsonb);
END $$;

CREATE OR REPLACE FUNCTION public.finance_list_affiliate_withdrawals(_limit int DEFAULT 300)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public._is_finance_reader(auth.uid()) THEN RAISE EXCEPTION 'Acesso negado'; END IF;
  RETURN coalesce((SELECT jsonb_agg(x ORDER BY x->>'created_at' DESC) FROM (
    SELECT jsonb_build_object('id', w.id, 'amount', w.amount, 'net_amount', w.net_amount, 'status', w.status,
      'created_at', w.created_at, 'processed_at', w.processed_at, 'rejection_reason', w.rejection_reason,
      'pix_key', w.payment_details->>'pix_key', 'name', p.full_name, 'email', p.email) x
    FROM affiliate_withdrawals w JOIN affiliates a ON a.id = w.affiliate_id
    LEFT JOIN profiles p ON p.user_id = a.user_id
    ORDER BY w.created_at DESC LIMIT least(_limit, 1000)) s), '[]'::jsonb);
END $$;

CREATE OR REPLACE FUNCTION public.finance_list_payouts(_limit int DEFAULT 500)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public._is_finance_reader(auth.uid()) THEN RAISE EXCEPTION 'Acesso negado'; END IF;
  RETURN coalesce((SELECT jsonb_agg(x ORDER BY x->>'period_start' DESC) FROM (
    SELECT jsonb_build_object('id', o.id, 'amount', o.amount, 'status', o.status, 'period_start', o.period_start,
      'period_end', o.period_end, 'payout_type', o.payout_type, 'name', p.full_name, 'plan_name', c.plan_name) x
    FROM partner_payouts o JOIN partner_contracts c ON c.id = o.partner_contract_id
    LEFT JOIN profiles p ON p.user_id = c.user_id
    WHERE o.status <> 'CANCELLED'
    ORDER BY o.period_start DESC, o.created_at DESC LIMIT least(_limit, 2000)) s), '[]'::jsonb);
END $$;

CREATE OR REPLACE FUNCTION public.finance_list_purchases(_limit int DEFAULT 500)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public._is_finance_reader(auth.uid()) THEN RAISE EXCEPTION 'Acesso negado'; END IF;
  RETURN coalesce((SELECT jsonb_agg(x ORDER BY x->>'created_at' DESC) FROM (
    SELECT jsonb_build_object('id', b.id, 'amount_paid', b.amount_paid, 'bids_purchased', b.bids_purchased,
      'payment_status', b.payment_status, 'created_at', b.created_at, 'name', p.full_name, 'email', p.email) x
    FROM bid_purchases b LEFT JOIN profiles p ON p.user_id = b.user_id
    ORDER BY b.created_at DESC LIMIT least(_limit, 2000)) s), '[]'::jsonb);
END $$;

CREATE OR REPLACE FUNCTION public.finance_list_orders(_limit int DEFAULT 500)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public._is_finance_reader(auth.uid()) THEN RAISE EXCEPTION 'Acesso negado'; END IF;
  RETURN coalesce((SELECT jsonb_agg(x ORDER BY x->>'created_at' DESC) FROM (
    SELECT jsonb_build_object('id', o.id, 'product_name', o.product_name, 'final_price', o.final_price,
      'market_value', o.market_value, 'status', o.status, 'created_at', o.created_at, 'name', p.full_name) x
    FROM orders o LEFT JOIN profiles p ON p.user_id = o.winner_id
    ORDER BY o.created_at DESC LIMIT least(_limit, 2000)) s), '[]'::jsonb);
END $$;

CREATE OR REPLACE FUNCTION public.finance_list_contracts()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public._is_finance_reader(auth.uid()) THEN RAISE EXCEPTION 'Acesso negado'; END IF;
  RETURN coalesce((SELECT jsonb_agg(x ORDER BY x->>'created_at' DESC) FROM (
    SELECT jsonb_build_object('id', c.id, 'plan_name', c.plan_name, 'aporte_value', c.aporte_value,
      'total_received', c.total_received, 'total_cap', c.total_cap, 'status', c.status, 'is_demo', coalesce(c.is_demo,false),
      'created_at', c.created_at, 'name', p.full_name) x
    FROM partner_contracts c LEFT JOIN profiles p ON p.user_id = c.user_id) s), '[]'::jsonb);
END $$;

-- Review actions
CREATE OR REPLACE FUNCTION public.finance_review_partner_withdrawal(_withdrawal_id uuid, _action text, _reason text DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_uid uuid := auth.uid(); w record; v_name text;
BEGIN
  IF NOT public._is_finance_reader(v_uid) THEN RAISE EXCEPTION 'Acesso negado'; END IF;
  IF _action NOT IN ('approve','reject') THEN RAISE EXCEPTION 'Ação inválida'; END IF;
  IF _action = 'reject' AND coalesce(btrim(_reason),'') = '' THEN RAISE EXCEPTION 'Informe o motivo da recusa'; END IF;
  SELECT * INTO w FROM partner_withdrawals WHERE id = _withdrawal_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Saque não encontrado'; END IF;
  IF _action = 'approve' AND w.status <> 'PENDING' THEN RAISE EXCEPTION 'Só saques pendentes podem ser aprovados'; END IF;
  IF _action = 'reject' AND w.status NOT IN ('PENDING','APPROVED') THEN RAISE EXCEPTION 'Este saque não pode ser recusado'; END IF;
  IF _action = 'approve' THEN
    UPDATE partner_withdrawals SET status='APPROVED', approved_at=now(), approved_by=v_uid, updated_at=now() WHERE id=_withdrawal_id;
  ELSE
    UPDATE partner_withdrawals SET status='REJECTED', rejection_reason=_reason, updated_at=now() WHERE id=_withdrawal_id;
  END IF;
  SELECT full_name INTO v_name FROM profiles WHERE user_id = v_uid;
  INSERT INTO admin_audit_log(admin_user_id, admin_name, action_type, target_type, target_id, old_values, new_values, description)
  VALUES (v_uid, v_name, 'FINANCE_PARTNER_WITHDRAWAL_'||upper(_action), 'partner_withdrawal', _withdrawal_id,
    jsonb_build_object('status', w.status), jsonb_build_object('status', CASE WHEN _action='approve' THEN 'APPROVED' ELSE 'REJECTED' END, 'reason', _reason),
    'Revisão de saque pelo painel financeiro');
END $$;

CREATE OR REPLACE FUNCTION public.finance_reject_affiliate_withdrawal(_withdrawal_id uuid, _reason text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_uid uuid := auth.uid(); w record; v_name text;
BEGIN
  IF NOT public._is_finance_reader(v_uid) THEN RAISE EXCEPTION 'Acesso negado'; END IF;
  IF coalesce(btrim(_reason),'') = '' THEN RAISE EXCEPTION 'Informe o motivo da recusa'; END IF;
  SELECT * INTO w FROM affiliate_withdrawals WHERE id = _withdrawal_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Saque não encontrado'; END IF;
  IF w.status <> 'pending' THEN RAISE EXCEPTION 'Só saques pendentes podem ser recusados'; END IF;
  UPDATE affiliate_withdrawals SET status='rejected', rejection_reason=_reason, processed_at=now(), processed_by=v_uid WHERE id=_withdrawal_id;
  SELECT full_name INTO v_name FROM profiles WHERE user_id = v_uid;
  INSERT INTO admin_audit_log(admin_user_id, admin_name, action_type, target_type, target_id, old_values, new_values, description)
  VALUES (v_uid, v_name, 'FINANCE_AFFILIATE_WITHDRAWAL_REJECT', 'affiliate_withdrawal', _withdrawal_id,
    jsonb_build_object('status', w.status), jsonb_build_object('status','rejected','reason',_reason), 'Recusa de saque de afiliado pelo painel financeiro');
END $$;

-- Role management (admin only)
CREATE OR REPLACE FUNCTION public.admin_set_finance_director(_user_id uuid, _enabled boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_uid uuid := auth.uid(); v_name text;
BEGIN
  IF NOT coalesce(public.is_admin_user(v_uid), false) THEN RAISE EXCEPTION 'Acesso negado'; END IF;
  IF NOT EXISTS (SELECT 1 FROM profiles WHERE user_id = _user_id) THEN RAISE EXCEPTION 'Usuário não encontrado'; END IF;
  IF _enabled THEN
    INSERT INTO user_roles(user_id, role, created_by) VALUES (_user_id, 'finance_director', v_uid) ON CONFLICT DO NOTHING;
  ELSE
    DELETE FROM user_roles WHERE user_id = _user_id AND role = 'finance_director';
  END IF;
  SELECT full_name INTO v_name FROM profiles WHERE user_id = v_uid;
  INSERT INTO admin_audit_log(admin_user_id, admin_name, action_type, target_type, target_id, new_values, description)
  VALUES (v_uid, v_name, CASE WHEN _enabled THEN 'FINANCE_DIRECTOR_GRANTED' ELSE 'FINANCE_DIRECTOR_REVOKED' END, 'user', _user_id,
    jsonb_build_object('enabled', _enabled), 'Perfil Diretor Financeiro');
END $$;

DO $$ DECLARE f text; BEGIN
  FOREACH f IN ARRAY ARRAY['finance_get_overview()','finance_list_partner_withdrawals(int)','finance_list_affiliate_withdrawals(int)',
    'finance_list_payouts(int)','finance_list_purchases(int)','finance_list_orders(int)','finance_list_contracts()',
    'finance_review_partner_withdrawal(uuid,text,text)','finance_reject_affiliate_withdrawal(uuid,text)','admin_set_finance_director(uuid,boolean)'] LOOP
    EXECUTE format('REVOKE EXECUTE ON FUNCTION public.%s FROM public, anon', f);
    EXECUTE format('GRANT EXECUTE ON FUNCTION public.%s TO authenticated, service_role', f);
  END LOOP;
END $$;