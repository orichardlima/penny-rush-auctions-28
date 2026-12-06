DROP POLICY IF EXISTS "Users can insert own affiliate account (restricted)" ON public.affiliates;
CREATE POLICY "Users can insert own affiliate account (restricted)" ON public.affiliates
FOR INSERT TO authenticated
WITH CHECK (
  auth.uid() = user_id AND status = 'pending' AND (
    (role = 'manager' AND EXISTS (SELECT 1 FROM public.partner_contracts pc WHERE pc.user_id = auth.uid() AND pc.status = 'ACTIVE'))
    OR (role = 'influencer' AND source_manager_affiliate_id IS NOT NULL AND public._is_active_manager_affiliate(source_manager_affiliate_id))
    OR (role = 'affiliate' AND source_manager_affiliate_id IS NULL)
  )
);

CREATE OR REPLACE FUNCTION public._affiliates_force_basic_rates()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_c numeric; v_r numeric;
BEGIN
  IF NEW.role = 'affiliate' AND NOT public.is_admin_user(auth.uid()) THEN
    SELECT NULLIF(setting_value,'')::numeric INTO v_c FROM public.system_settings WHERE setting_key='affiliate_basic_commission_rate';
    SELECT NULLIF(setting_value,'')::numeric INTO v_r FROM public.system_settings WHERE setting_key='affiliate_basic_repurchase_rate';
    NEW.commission_rate := COALESCE(v_c, 40);
    NEW.repurchase_commission_rate := COALESCE(v_r, 10);
  END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public._affiliates_force_basic_rates() FROM public, anon, authenticated;

DROP TRIGGER IF EXISTS trg_affiliates_force_basic_rates ON public.affiliates;
CREATE TRIGGER trg_affiliates_force_basic_rates BEFORE INSERT ON public.affiliates
FOR EACH ROW EXECUTE FUNCTION public._affiliates_force_basic_rates();