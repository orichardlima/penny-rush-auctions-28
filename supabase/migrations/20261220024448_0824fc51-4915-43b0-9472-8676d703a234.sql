-- 1) Pedido de saque recusado para conta bloqueada, com login impedido ou sem cadastro
CREATE OR REPLACE FUNCTION public._withdrawal_block_unavailable_account()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_user uuid; v_blocked boolean;
BEGIN
  SELECT c.user_id INTO v_user FROM public.partner_contracts c WHERE c.id = NEW.partner_contract_id;
  SELECT p.is_blocked INTO v_blocked FROM public.profiles p WHERE p.user_id = v_user;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Saque indisponível: contrato sem cadastro de titular.' USING ERRCODE = '42501';
  END IF;
  IF COALESCE(v_blocked, false) THEN
    RAISE EXCEPTION 'Saque indisponível: conta bloqueada.' USING ERRCODE = '42501';
  END IF;
  IF EXISTS (SELECT 1 FROM auth.users u WHERE u.id = v_user AND u.banned_until IS NOT NULL AND u.banned_until > now()) THEN
    RAISE EXCEPTION 'Saque indisponível: conta bloqueada.' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public._withdrawal_block_unavailable_account() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public._withdrawal_block_unavailable_account() TO service_role;

DROP TRIGGER IF EXISTS trg_withdrawal_block_unavailable_account ON public.partner_withdrawals;
CREATE TRIGGER trg_withdrawal_block_unavailable_account
  BEFORE INSERT ON public.partner_withdrawals
  FOR EACH ROW EXECUTE FUNCTION public._withdrawal_block_unavailable_account();

-- 2) Recebedor do saque não pode ser trocado depois do pedido
CREATE OR REPLACE FUNCTION public._withdrawal_recipient_immutable()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
DECLARE k text;
BEGIN
  FOREACH k IN ARRAY ARRAY['pix_key','pix_key_type','holder_name','tax_id','cpf'] LOOP
    IF (NEW.payment_details->>k) IS DISTINCT FROM (OLD.payment_details->>k) THEN
      RAISE EXCEPTION 'Os dados do recebedor de um saque não podem ser alterados depois do pedido.' USING ERRCODE = '42501';
    END IF;
  END LOOP;
  IF NEW.partner_contract_id IS DISTINCT FROM OLD.partner_contract_id THEN
    RAISE EXCEPTION 'O contrato de um saque não pode ser alterado depois do pedido.' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public._withdrawal_recipient_immutable() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public._withdrawal_recipient_immutable() TO service_role;

DROP TRIGGER IF EXISTS trg_withdrawal_recipient_immutable ON public.partner_withdrawals;
CREATE TRIGGER trg_withdrawal_recipient_immutable
  BEFORE UPDATE OF payment_details, partner_contract_id ON public.partner_withdrawals
  FOR EACH ROW EXECUTE FUNCTION public._withdrawal_recipient_immutable();

-- 3) Alerta quando a chave PIX já foi usada por outra conta
CREATE OR REPLACE FUNCTION public._withdrawal_flag_shared_pix_key()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_user uuid; v_key text; v_others int;
BEGIN
  v_key := lower(btrim(COALESCE(NEW.payment_details->>'pix_key', '')));
  IF v_key = '' THEN RETURN NEW; END IF;
  SELECT c.user_id INTO v_user FROM public.partner_contracts c WHERE c.id = NEW.partner_contract_id;
  SELECT count(DISTINCT x.user_id) INTO v_others FROM (
    SELECT c.user_id FROM public.partner_withdrawals w
      JOIN public.partner_contracts c ON c.id = w.partner_contract_id
     WHERE w.id <> NEW.id AND lower(btrim(w.payment_details->>'pix_key')) = v_key
    UNION ALL
    SELECT c.user_id FROM public.partner_contracts c WHERE lower(btrim(c.pix_key)) = v_key
  ) x WHERE x.user_id IS DISTINCT FROM v_user;
  IF v_others > 0 THEN
    INSERT INTO public.withdrawal_integrity_issues (withdrawal_id, issue, details)
    VALUES (NEW.id, 'pix_key_shared_with_other_account', jsonb_build_object('other_accounts', v_others));
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public._withdrawal_flag_shared_pix_key() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public._withdrawal_flag_shared_pix_key() TO service_role;

DROP TRIGGER IF EXISTS trg_withdrawal_flag_shared_pix_key ON public.partner_withdrawals;
CREATE TRIGGER trg_withdrawal_flag_shared_pix_key
  AFTER INSERT ON public.partner_withdrawals
  FOR EACH ROW EXECUTE FUNCTION public._withdrawal_flag_shared_pix_key();

-- 4) Auditoria da marcação manual como pago gravada pelo banco, na mesma operação
CREATE OR REPLACE FUNCTION public._withdrawal_audit_manual_paid()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_admin uuid := auth.uid();
BEGIN
  IF NEW.status = 'PAID' AND OLD.status IS DISTINCT FROM 'PAID' AND v_admin IS NOT NULL
     AND COALESCE(NEW.payment_details->>'paid_via', 'manual') = 'manual' THEN
    INSERT INTO public.admin_audit_log
      (admin_user_id, admin_name, action_type, target_type, target_id, old_values, new_values, description)
    VALUES (
      v_admin,
      COALESCE((SELECT p.full_name FROM public.profiles p WHERE p.user_id = v_admin), 'Admin'),
      'MANUAL_WITHDRAWAL_PAYMENT', 'partner_withdrawal', NEW.id,
      jsonb_build_object('status', OLD.status),
      jsonb_build_object('status', 'PAID', 'paid_via', 'manual', 'amount', NEW.amount,
                         'net_amount', NEW.net_amount, 'recorded_by', 'database'),
      format('Pagamento manual confirmado: R$ %s para %s',
             to_char(NEW.amount, 'FM999999990.00'),
             COALESCE(NULLIF(NEW.payment_details->>'holder_name', ''), 'parceiro'))
    );
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public._withdrawal_audit_manual_paid() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public._withdrawal_audit_manual_paid() TO service_role;

DROP TRIGGER IF EXISTS trg_withdrawal_audit_manual_paid ON public.partner_withdrawals;
CREATE TRIGGER trg_withdrawal_audit_manual_paid
  AFTER UPDATE OF status ON public.partner_withdrawals
  FOR EACH ROW EXECUTE FUNCTION public._withdrawal_audit_manual_paid();