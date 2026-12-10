CREATE OR REPLACE FUNCTION public.finance_list_partner_withdrawals(_limit integer DEFAULT 300)
 RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT public._is_finance_reader(auth.uid()) THEN RAISE EXCEPTION 'Acesso negado'; END IF;
  RETURN coalesce((SELECT jsonb_agg(x ORDER BY x->>'requested_at' DESC) FROM (
    SELECT jsonb_build_object('id', w.id, 'amount', w.amount, 'net_amount', w.net_amount, 'fee_amount', w.fee_amount,
      'status', w.status, 'requested_at', w.requested_at, 'paid_at', w.paid_at, 'balance_source', w.balance_source,
      'repass_amount', w.repass_amount, 'bonus_amount', w.bonus_amount, 'expected_payment_at', w.expected_payment_at,
      'rejection_reason', w.rejection_reason, 'holder_name', w.payment_details->>'holder_name',
      'pix_key', w.payment_details->>'pix_key', 'name', p.full_name, 'email', p.email, 'plan_name', c.plan_name) x
    FROM partner_withdrawals w JOIN partner_contracts c ON c.id = w.partner_contract_id
    LEFT JOIN profiles p ON p.user_id = c.user_id
    ORDER BY w.requested_at DESC LIMIT least(_limit, 1000)) s), '[]'::jsonb);
END $function$;
GRANT EXECUTE ON FUNCTION public.finance_list_partner_withdrawals(integer) TO authenticated;