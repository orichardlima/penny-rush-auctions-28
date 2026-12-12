CREATE POLICY "No client access" ON public.cajupay_recovery_tickets FOR ALL TO authenticated USING (false) WITH CHECK (false);
CREATE POLICY "No client access" ON public.cajupay_webhook_events FOR ALL TO authenticated USING (false) WITH CHECK (false);
DROP POLICY "Admins read CajuPay charges" ON public.cajupay_charges;
CREATE POLICY "Admins read CajuPay charges" ON public.cajupay_charges FOR SELECT TO authenticated USING (public.is_admin_user((select auth.uid())));