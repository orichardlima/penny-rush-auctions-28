CREATE OR REPLACE FUNCTION public.partner_get_display_payouts(p_contract_id uuid)
RETURNS TABLE(id uuid, partner_contract_id uuid, period_start date, period_end date, calculated_amount numeric, amount numeric, final_amount numeric, weekly_cap_applied boolean, total_cap_applied boolean, status text, paid_at timestamptz, created_at timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  c record; v_override numeric; v_week date; v_end date; v_start date; v_pct numeric; v_calc numeric; v_amt numeric;
  v_acc numeric := 0; v_wcap boolean; v_tcap boolean; v_ads int; v_days int; v_cur_monday date;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
  SELECT pc.* INTO c FROM partner_contracts pc WHERE pc.id = p_contract_id;
  IF NOT FOUND OR c.user_id <> auth.uid() THEN RAISE EXCEPTION 'forbidden'; END IF;
  IF c.is_demo IS NOT TRUE THEN RETURN; END IF;

  SELECT o.weekly_percentage INTO v_override FROM partner_revenue_overrides o
   WHERE o.user_id = c.user_id AND o.is_active = true LIMIT 1;

  v_start := (c.created_at AT TIME ZONE 'America/Bahia')::date;
  v_cur_monday := date_trunc('week', (now() AT TIME ZONE 'America/Bahia'))::date;
  v_week := date_trunc('week', v_start)::date;

  WHILE v_week < v_cur_monday AND v_acc < c.total_cap LOOP
    v_end := v_week + 6;
    v_days := (v_end - greatest(v_week, v_start)) + 1;
    IF v_override IS NOT NULL AND v_override > 0 THEN
      v_pct := v_override * least(1, v_days / 7.0);
    ELSE
      SELECT coalesce(sum(d.percentage),0) INTO v_pct FROM daily_revenue_config d
       WHERE d.date BETWEEN greatest(v_week, v_start) AND v_end;
    END IF;
    IF v_pct > 0 THEN
      v_calc := c.aporte_value * v_pct / 100;
      v_wcap := v_calc > c.weekly_cap;
      v_amt := least(v_calc, c.weekly_cap);
      v_tcap := v_amt > c.total_cap - v_acc;
      v_amt := least(v_amt, c.total_cap - v_acc);
      SELECT count(*) INTO v_ads FROM ad_center_completions a
       WHERE a.partner_contract_id = c.id AND a.completion_date BETWEEN v_week AND v_end;
      v_amt := round(v_amt * (CASE WHEN v_ads >= 7 THEN 1 ELSE 0.4 END), 2);
      v_acc := v_acc + v_amt;
      id := md5(c.id::text || v_week::text)::uuid; partner_contract_id := c.id;
      period_start := v_week; period_end := v_end; calculated_amount := round(v_calc,2);
      amount := v_amt; final_amount := v_amt; weekly_cap_applied := v_wcap; total_cap_applied := v_tcap;
      status := 'PAID'; paid_at := (v_end::timestamp + time '23:00') AT TIME ZONE 'America/Bahia'; created_at := paid_at;
      RETURN NEXT;
    END IF;
    v_week := v_week + 7;
  END LOOP;
END $$;
REVOKE ALL ON FUNCTION public.partner_get_display_payouts(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.partner_get_display_payouts(uuid) TO authenticated, service_role;