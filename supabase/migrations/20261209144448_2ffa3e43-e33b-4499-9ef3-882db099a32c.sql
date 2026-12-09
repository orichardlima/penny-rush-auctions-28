ALTER TABLE public.affiliate_manager_audit
DROP CONSTRAINT affiliate_manager_audit_action_type_check;

ALTER TABLE public.affiliate_manager_audit
ADD CONSTRAINT affiliate_manager_audit_action_type_check
CHECK (action_type = ANY (ARRAY[
  'linked'::text,
  'unlinked'::text,
  'status_changed'::text,
  'override_changed'::text,
  'override_rate_changed'::text,
  'commission_rates_changed'::text
]));
