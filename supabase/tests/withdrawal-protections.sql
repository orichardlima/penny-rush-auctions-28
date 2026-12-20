-- Proteções dos saques de parceiros (retomada de 20/12/2026). Somente leitura: cada linha deve voltar ok = true.
SELECT 'pedido de saque confere bloqueio e cadastro do titular' AS regra,
       EXISTS (SELECT 1 FROM pg_trigger WHERE tgrelid = 'public.partner_withdrawals'::regclass
               AND tgname = 'trg_withdrawal_block_unavailable_account' AND tgenabled = 'O') AS ok
UNION ALL SELECT 'recebedor do saque não muda depois do pedido',
       EXISTS (SELECT 1 FROM pg_trigger WHERE tgrelid = 'public.partner_withdrawals'::regclass
               AND tgname = 'trg_withdrawal_recipient_immutable' AND tgenabled = 'O')
UNION ALL SELECT 'chave PIX usada por outra conta gera alerta',
       EXISTS (SELECT 1 FROM pg_trigger WHERE tgrelid = 'public.partner_withdrawals'::regclass
               AND tgname = 'trg_withdrawal_flag_shared_pix_key' AND tgenabled = 'O')
UNION ALL SELECT 'marcação manual como pago é auditada pelo banco',
       EXISTS (SELECT 1 FROM pg_trigger WHERE tgrelid = 'public.partner_withdrawals'::regclass
               AND tgname = 'trg_withdrawal_audit_manual_paid' AND tgenabled = 'O')
UNION ALL SELECT 'rotinas das proteções fechadas para visitantes e contas comuns',
       NOT EXISTS (SELECT 1 FROM pg_proc p WHERE p.pronamespace = 'public'::regnamespace AND p.proname LIKE '\_withdrawal\_%'
                   AND (has_function_privilege('anon', p.oid, 'EXECUTE') OR has_function_privilege('authenticated', p.oid, 'EXECUTE')))
UNION ALL SELECT 'nenhum saque pago manualmente desde 20/12 sem auditoria',
       NOT EXISTS (SELECT 1 FROM public.partner_withdrawals w WHERE w.status = 'PAID' AND w.paid_at >= '2026-12-20 03:00+00'
                   AND COALESCE(w.payment_details->>'paid_via', 'manual') = 'manual'
                   AND NOT EXISTS (SELECT 1 FROM public.admin_audit_log a WHERE a.target_id = w.id AND a.action_type = 'MANUAL_WITHDRAWAL_PAYMENT'));
