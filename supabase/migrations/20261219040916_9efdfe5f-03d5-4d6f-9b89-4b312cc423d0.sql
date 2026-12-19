GRANT SELECT ON public.signup_risk_events TO authenticated;
CREATE POLICY "MFA admins read signup risk events" ON public.signup_risk_events FOR SELECT TO authenticated USING (public.is_admin_user(auth.uid()));
ALTER FUNCTION public.admin_get_signup_risks(integer,integer) SECURITY INVOKER;