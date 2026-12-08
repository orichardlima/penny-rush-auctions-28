WITH targets AS (
  SELECT r.*, pc.is_demo FROM public.partner_demo_reconciliations r
  JOIN public.partner_contracts pc ON pc.id=r.contract_id
  WHERE r.batch_key='demo-retroactive-approved-2026-12-08'
), tests AS (
  SELECT '41 contratos aprovados continuam Demo' AS rule,
    count(*)=41 AND bool_and(is_demo) AS passed FROM targets
  UNION ALL
  SELECT 'Repasses semanais retroativos zerados',
    count(*)=698 AND bool_and(p.amount=0 AND p.calculated_amount=0 AND p.gross_amount=0 AND p.final_amount=0 AND p.status='CANCELLED')
    FROM public.partner_payouts p JOIN targets t ON t.contract_id=p.partner_contract_id
    WHERE p.source='weekly_aporte' AND p.payout_type='partnership_weekly_repass'
  UNION ALL
  SELECT 'Créditos manuais de repasse autorizados zerados',
    count(*)=3 AND bool_and(m.amount=0)
    FROM public.partner_manual_credits m
    WHERE m.id IN('8c2979fc-5409-42b8-bd55-e758d68695fa','7f00e5e3-d343-456f-b1f9-782bf41f8379','73bf43a5-787e-48ed-9d31-a79b2d383c99')
  UNION ALL
  SELECT 'Pontos de Expansão Demo fora do saldo',
    EXISTS(SELECT 1 FROM public.admin_audit_log WHERE action_type='DEMO_REVERSE_EXPANSION_POINTS')
    AND NOT EXISTS(SELECT 1 FROM public.expansion_points_ledger l JOIN targets t ON t.contract_id=l.contract_id WHERE l.status='CONFIRMED')
  UNION ALL
  SELECT 'Contribuições binárias originadas nos Demo zeradas',
    count(*)>0 AND bool_and(b.points_added=0)
    FROM public.binary_points_log b JOIN targets t ON t.contract_id=b.source_contract_id
  UNION ALL
  SELECT 'Dívida exclui bônus e usa somente repasse já pago',
    count(*)=41 AND bool_and(t.withdrawn_weekly_debt=coalesce((SELECT sum(w.repass_amount) FROM public.partner_withdrawals w WHERE w.partner_contract_id=t.contract_id AND w.status='PAID'),0) AND t.outstanding_debt=t.withdrawn_weekly_debt)
    FROM targets t
  UNION ALL
  SELECT 'Pagamentos realizados preservados',
    count(*)>0 AND bool_and(w.status='PAID' AND w.amount=(j->>'gross_withdrawal')::numeric AND w.repass_amount=(j->>'weekly_component')::numeric AND w.bonus_amount=(j->>'bonus_component')::numeric AND w.paid_at=(j->>'paid_at')::timestamptz)
    FROM targets t CROSS JOIN LATERAL jsonb_array_elements(t.debt_withdrawals) j
    JOIN public.partner_withdrawals w ON w.id=(j->>'withdrawal_id')::uuid
  UNION ALL
  SELECT 'Bônus manual de Tadeu preservado',
    EXISTS(SELECT 1 FROM public.partner_manual_credits WHERE id='6eda23b6-bfba-4862-95fa-284507b20839' AND amount=13000 AND credit_type='bonus')
  UNION ALL
  SELECT 'Bônus financeiros das fotografias preservados',
    count(*)>0 AND bool_and(s.final_bonus IS NOT DISTINCT FROM (a.old_values->>'final_bonus')::numeric AND s.simulated_bonus_value IS NOT DISTINCT FROM (a.old_values->>'simulated_bonus_value')::numeric AND s.status_official IS NOT DISTINCT FROM a.old_values->>'status_official')
    FROM public.admin_audit_log a JOIN public.expansion_period_snapshots s ON s.id=a.target_id
    WHERE a.action_type='DEMO_EXPANSION_SNAPSHOT_POINTS_BEFORE'
  UNION ALL
  SELECT 'Consumos de pontos reconstruídos sem negativos',
    EXISTS(SELECT 1 FROM public.admin_audit_log WHERE action_type='DEMO_EXPANSION_POINT_SNAPSHOTS_RECONCILED')
    AND NOT EXISTS(SELECT 1 FROM public.expansion_team_consumptions c JOIN public.expansion_period_snapshots s ON s.id=c.snapshot_id WHERE s.computation_meta->>'demo_points_reconciled_batch'='demo-retroactive-approved-2026-12-08' AND (c.points_consumed<0 OR c.points_available<0 OR c.balance_after<0 OR c.points_consumed>c.points_available))
  UNION ALL
  SELECT 'Conciliação só pode ser alterada pelo serviço interno',
    has_table_privilege('authenticated','public.partner_demo_reconciliations','SELECT')
    AND NOT has_table_privilege('anon','public.partner_demo_reconciliations','SELECT')
    AND NOT has_table_privilege('authenticated','public.partner_demo_reconciliations','INSERT')
    AND NOT has_table_privilege('authenticated','public.partner_demo_reconciliations','UPDATE')
    AND NOT has_table_privilege('authenticated','public.partner_demo_reconciliations','DELETE')
    AND has_table_privilege('service_role','public.partner_demo_reconciliations','INSERT,UPDATE,DELETE')
)
SELECT rule, passed FROM tests ORDER BY rule;