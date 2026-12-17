CREATE TABLE public.incident_20261217_partner_contracts AS SELECT now() AS archived_at, c.* FROM public.partner_contracts c;
CREATE TABLE public.incident_20261217_partner_payouts AS SELECT now() AS archived_at, x.* FROM public.partner_payouts x WHERE x.created_at >= '2026-12-17 00:00+00';
CREATE TABLE public.incident_20261217_partner_withdrawals AS SELECT now() AS archived_at, x.* FROM public.partner_withdrawals x WHERE x.created_at >= '2026-12-17 00:00+00' OR x.updated_at >= '2026-12-17 00:00+00';
CREATE TABLE public.incident_20261217_partner_referral_bonuses AS SELECT now() AS archived_at, x.* FROM public.partner_referral_bonuses x WHERE x.created_at >= '2026-12-17 00:00+00';
CREATE TABLE public.incident_20261217_bid_lots AS SELECT now() AS archived_at, x.* FROM public.bid_lots x WHERE x.created_at >= '2026-12-17 00:00+00';
CREATE TABLE public.incident_20261217_bid_purchases AS SELECT now() AS archived_at, x.* FROM public.bid_purchases x WHERE x.created_at >= '2026-12-17 00:00+00';
CREATE TABLE public.incident_20261217_wallet_transactions AS SELECT now() AS archived_at, x.* FROM public.partner_network_wallet_transactions x WHERE x.created_at >= '2026-12-17 00:00+00';
CREATE TABLE public.incident_20261217_partner_upgrades AS SELECT now() AS archived_at, x.* FROM public.partner_upgrades x WHERE x.created_at >= '2026-12-17 00:00+00';
CREATE TABLE public.incident_20261217_admin_audit_log AS SELECT now() AS archived_at, x.* FROM public.admin_audit_log x WHERE x.created_at >= '2026-12-16 00:00+00';
CREATE TABLE public.incident_20261217_impersonation_log AS SELECT now() AS archived_at, x.* FROM public.admin_impersonation_log x WHERE x.started_at >= '2026-12-16 00:00+00';
CREATE TABLE public.incident_20261217_settings_audit AS SELECT now() AS archived_at, x.* FROM public.system_settings_audit x WHERE x.changed_at >= '2026-12-16 00:00+00' AND x.setting_key <> 'auto_replenish_last_run';
CREATE TABLE public.incident_20261217_profiles AS SELECT now() AS archived_at, x.* FROM public.profiles x WHERE x.created_at >= '2026-12-17 00:00+00' OR x.updated_at >= '2026-12-17 00:00+00';
CREATE TABLE public.incident_20261217_auth_audit AS SELECT now() AS archived_at, x.id, x.payload, x.created_at, x.ip_address FROM auth.audit_log_entries x WHERE x.created_at >= '2026-12-17 00:00+00';
CREATE TABLE public.incident_20261217_auth_sessions AS SELECT now() AS archived_at, x.id, x.user_id, x.created_at, x.updated_at, x.refreshed_at, x.not_after, x.ip, x.user_agent FROM auth.sessions x WHERE x.created_at >= '2026-12-17 00:00+00';

DO $$
DECLARE t text;
BEGIN
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname='public' AND tablename LIKE 'incident\_20261217\_%' LOOP
    EXECUTE format('REVOKE ALL ON public.%I FROM PUBLIC, anon, authenticated', t);
    EXECUTE format('GRANT ALL ON public.%I TO service_role', t);
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
  END LOOP;
END $$;