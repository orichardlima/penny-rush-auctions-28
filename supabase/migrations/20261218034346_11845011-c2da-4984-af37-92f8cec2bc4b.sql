CREATE OR REPLACE FUNCTION public.points_reserve(p_user uuid, p_amount bigint, p_redemption uuid, p_idem text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE v_a bigint; v_r bigint; v_ledger uuid; v_status public.points_wallet_status; BEGIN
  IF p_amount <= 0 THEN RAISE EXCEPTION 'invalid_amount'; END IF;
  PERFORM public._points_ensure_wallet(p_user);
  SELECT available_points, reserved_points, status INTO v_a, v_r, v_status
    FROM public.points_wallets WHERE user_id = p_user FOR UPDATE;
  IF v_status IN ('SUSPENDED','BLOCKED','CLOSED') THEN
    RAISE EXCEPTION 'wallet_not_active' USING ERRCODE = '42501';
  END IF;
  IF v_a < p_amount THEN RAISE EXCEPTION 'insufficient_points'; END IF;
  UPDATE public.points_wallets
     SET available_points = available_points - p_amount,
         reserved_points  = reserved_points  + p_amount,
         updated_at = now()
   WHERE user_id = p_user;
  INSERT INTO public.points_ledger(
    user_id, transaction_type, points_delta,
    available_before, available_after, reserved_before, reserved_after,
    redemption_id, reason, idempotency_key)
  VALUES (p_user, 'RESERVE_REDEMPTION', -p_amount,
          v_a, v_a - p_amount, v_r, v_r + p_amount,
          p_redemption, 'reserve for redemption', p_idem)
  RETURNING id INTO v_ledger;
  RETURN v_ledger;
END $function$;

REVOKE ALL ON FUNCTION public.points_reserve(uuid, bigint, uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.points_reserve(uuid, bigint, uuid, text) TO service_role;