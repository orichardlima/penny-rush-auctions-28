REVOKE ALL ON TABLE public.partner_demo_reconciliations FROM anon;
REVOKE ALL ON TABLE public.partner_demo_reconciliations FROM authenticated;
GRANT SELECT ON TABLE public.partner_demo_reconciliations TO authenticated;
GRANT ALL ON TABLE public.partner_demo_reconciliations TO service_role;