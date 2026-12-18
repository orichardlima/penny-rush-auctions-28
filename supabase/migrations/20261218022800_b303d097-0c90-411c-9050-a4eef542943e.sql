-- ===== Etapa 2: configurações públicas x administrativas =====
CREATE OR REPLACE FUNCTION public.system_setting_is_public(p_key text)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $$
  SELECT p_key LIKE 'launch\_banner\_%'
      OR p_key LIKE 'promo\_multiplier\_%'
      OR p_key = ANY (ARRAY[
        'finished_auctions_display_hours',
        'site_maintenance_enabled','site_maintenance_message',
        'contract_bettor_text','contract_partner_text',
        'current_bettor_contract_version','current_partner_contract_version',
        'contract_reaccept_enforcement_enabled',
        'termination_refund_sla_days',
        'withdrawals_enabled','withdrawal_allowed_days','withdrawal_start_hour','withdrawal_end_hour',
        'withdrawal_fee_percentage','withdrawal_zero_fee_last_monday','withdrawal_min_interval_hours',
        'withdrawal_max_requests_per_period','withdrawal_max_requests_period_days',
        'withdrawal_analysis_days','withdrawal_payment_days',
        'partner_min_withdrawal','partner_max_withdrawal','affiliate_min_withdrawal',
        'partner_daily_closing_time','partner_weekly_payment_day',
        'binary_bonus_percentage','binary_point_value',
        'affiliate_basic_commission_rate','affiliate_basic_repurchase_rate',
        'affiliate_default_commission_rate','affiliate_repurchase_commission_rate',
        'affiliate_manager_commission_rate','affiliate_manager_repurchase_rate',
        'affiliate_influencer_commission_rate','affiliate_influencer_repurchase_rate',
        'affiliate_default_override_rate'
      ]);
$$;
REVOKE ALL ON FUNCTION public.system_setting_is_public(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.system_setting_is_public(text) TO authenticated, service_role;

DROP POLICY IF EXISTS "Authenticated can read system settings" ON public.system_settings;
CREATE POLICY "Authenticated can read public system settings"
  ON public.system_settings FOR SELECT TO authenticated
  USING (public.system_setting_is_public(setting_key));

-- ===== Etapa 3: lances =====
CREATE OR REPLACE FUNCTION public.get_auction_recent_bidders(p_auction_id uuid)
RETURNS TABLE(full_name text, created_at timestamptz)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT p.full_name, b.created_at
  FROM (
    SELECT bb.user_id, bb.created_at
    FROM public.bids bb
    WHERE bb.auction_id = p_auction_id
    ORDER BY bb.created_at DESC
    LIMIT 5
  ) b
  LEFT JOIN public.profiles p ON p.user_id = b.user_id
  ORDER BY b.created_at DESC;
$$;
REVOKE ALL ON FUNCTION public.get_auction_recent_bidders(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_auction_recent_bidders(uuid) TO anon, authenticated, service_role;

DROP POLICY IF EXISTS "Authenticated can view all bids" ON public.bids;
CREATE POLICY "Users can view own bids"
  ON public.bids FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Bots can insert bids" ON public.bids;
CREATE POLICY "Admins can insert bot bids"
  ON public.bids FOR INSERT TO authenticated
  WITH CHECK (
    public.is_admin_user(auth.uid())
    AND EXISTS (SELECT 1 FROM public.profiles p WHERE p.user_id = bids.user_id AND p.is_bot = true)
  );

-- ===== Etapa 4: legado binário e arquivos =====
DROP POLICY IF EXISTS "Authenticated can view binary cycles" ON public.binary_cycle_closures;

DROP POLICY IF EXISTS "Authenticated can read platform-downloads" ON storage.objects;
CREATE POLICY "Authenticated can read active platform-downloads"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'platform-downloads'
    AND (
      public.is_admin_user(auth.uid())
      OR EXISTS (
        SELECT 1 FROM public.platform_downloads d
        WHERE d.storage_path = storage.objects.name AND d.is_active = true
      )
    )
  );

-- ===== Etapa 5: outras leituras amplas =====
DROP POLICY IF EXISTS "Authenticated users can view daily revenue config" ON public.daily_revenue_config;
CREATE POLICY "Partners can view daily revenue config"
  ON public.daily_revenue_config FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.partner_contracts pc WHERE pc.user_id = auth.uid()));

DROP POLICY IF EXISTS "Authenticated can view revenue snapshots" ON public.weekly_revenue_snapshots;
CREATE POLICY "Partners can view revenue snapshots"
  ON public.weekly_revenue_snapshots FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.partner_contracts pc WHERE pc.user_id = auth.uid()));

DROP POLICY IF EXISTS "read rules" ON public.points_rules;
DROP POLICY IF EXISTS "ecc_read" ON public.expansion_career_config;