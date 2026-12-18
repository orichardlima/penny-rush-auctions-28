-- Conferências da restauração do incidente de 17/12/2026. Todas as linhas devem voltar ok = true.
SELECT 'nenhum repasse semanal pago em 17/12 (dia do ataque)' AS regra,
       NOT EXISTS (SELECT 1 FROM public.partner_payouts WHERE paid_at >= '2026-12-17 13:25:35+00' AND paid_at < '2026-12-18 00:00+00'
                   AND COALESCE(payout_type,'partnership_weekly_repass') = 'partnership_weekly_repass') AS ok
UNION ALL SELECT 'nenhum saque com a chave PIX do invasor',
       NOT EXISTS (SELECT 1 FROM public.partner_withdrawals WHERE payment_details->>'pix_key' = '9305a56e-e28d-429f-95c9-b90455964bcf')
UNION ALL SELECT 'nenhum contrato em conta de teste do invasor',
       NOT EXISTS (SELECT 1 FROM public.partner_contracts c JOIN public.profiles p ON p.user_id = c.user_id
                   WHERE p.created_at >= '2026-12-17 13:25:35+00' AND p.created_at < '2026-12-18 00:00+00' AND p.full_name ~ '(Probe|Renamed)')
UNION ALL SELECT 'total recebido de cada contrato = soma dos repasses semanais pagos',
       NOT EXISTS (SELECT 1 FROM public.partner_contracts c WHERE abs(c.total_received - COALESCE((SELECT sum(y.amount) FROM public.partner_payouts y
                   WHERE y.partner_contract_id = c.id AND y.status = 'PAID' AND COALESCE(y.payout_type,'partnership_weekly_repass') = 'partnership_weekly_repass'),0)) > 0.02)
UNION ALL SELECT 'nenhum aporte ou teto fora da escala dos planos',
       NOT EXISTS (SELECT 1 FROM public.partner_contracts WHERE aporte_value > 1500000 OR total_cap > 3000000)
UNION ALL SELECT 'um contrato ativo por conta',
       NOT EXISTS (SELECT 1 FROM public.partner_contracts WHERE status = 'ACTIVE' GROUP BY user_id HAVING count(*) > 1)
UNION ALL SELECT 'cópia integral anterior à restauração preservada',
       (SELECT count(*) FROM information_schema.tables WHERE table_schema = 'restore_20261218') >= 56;
