ALTER POLICY "Users can view own bids" ON public.bids
  USING (user_id = (SELECT auth.uid()));

ALTER POLICY "Admins can view all bids" ON public.bids
  USING ((SELECT public.is_admin_user((SELECT auth.uid()))));

ALTER POLICY "Admins can insert bot bids" ON public.bids
  WITH CHECK (
    (SELECT public.is_admin_user((SELECT auth.uid())))
    AND EXISTS (SELECT 1 FROM public.profiles p WHERE p.user_id = bids.user_id AND p.is_bot = true)
  );

ALTER POLICY "Partners can view daily revenue config" ON public.daily_revenue_config
  USING (EXISTS (SELECT 1 FROM public.partner_contracts pc WHERE pc.user_id = (SELECT auth.uid())));

ALTER POLICY "Partners can view revenue snapshots" ON public.weekly_revenue_snapshots
  USING (EXISTS (SELECT 1 FROM public.partner_contracts pc WHERE pc.user_id = (SELECT auth.uid())));