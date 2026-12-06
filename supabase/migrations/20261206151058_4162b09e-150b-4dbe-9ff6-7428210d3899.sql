CREATE OR REPLACE FUNCTION public.create_referral_link_for_affiliate()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE v_active boolean;
BEGIN
  BEGIN
    SELECT (status='active') INTO v_active FROM affiliates WHERE id = NEW.id;
    INSERT INTO referral_links(partner_user_id, referral_code, is_active, source)
    VALUES (NEW.user_id, NEW.affiliate_code, COALESCE(v_active, NEW.status='active'), 'affiliate_mirror')
    ON CONFLICT (referral_code) DO NOTHING;
  EXCEPTION WHEN OTHERS THEN
    INSERT INTO performance_audit_logs(action, target_partner_user_id, error_message, metadata)
    VALUES ('create_link_on_affiliate_error', NEW.user_id, SQLERRM, jsonb_build_object('code', NEW.affiliate_code));
  END;
  RETURN NEW;
END;
$function$;