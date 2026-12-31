ALTER POLICY "Owner reads plan additions" ON public.partner_plan_additions USING (user_id=(select auth.uid()));
DO $$ DECLARE d text; BEGIN
 SELECT pg_get_functiondef(oid) INTO d FROM pg_proc WHERE pronamespace='public'::regnamespace AND proname='partner_apply_plan_addition';
 d:=replace(d,'IF r.provider IS NOT NULL AND (r.provider IS DISTINCT FROM p_provider OR r.payment_id IS DISTINCT FROM p_tx_id) THEN', 'IF r.provider IS NOT NULL AND r.provider<>''creating'' AND (r.provider IS DISTINCT FROM p_provider OR r.payment_id IS DISTINCT FROM p_tx_id) THEN');
 EXECUTE d;
END $$;
CREATE FUNCTION public.partner_preserve_additional_aporte() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE base numeric;
BEGIN
 IF OLD.additional_aporte>0 AND (NEW.plan_name IS DISTINCT FROM OLD.plan_name OR NEW.cotas IS DISTINCT FROM OLD.cotas) THEN
  SELECT aporte_value INTO base FROM public.partner_plans WHERE name=NEW.plan_name;
  IF NEW.additional_aporte IS DISTINCT FROM OLD.additional_aporte OR NEW.aporte_value<coalesce(base,0)*NEW.cotas+OLD.additional_aporte THEN RAISE EXCEPTION 'Upgrade não pode descartar planos adicionais já pagos'; END IF;
 END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.partner_preserve_additional_aporte() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.partner_preserve_additional_aporte() TO service_role;
CREATE TRIGGER trg_preserve_additional_aporte BEFORE UPDATE ON public.partner_contracts FOR EACH ROW EXECUTE FUNCTION public.partner_preserve_additional_aporte();