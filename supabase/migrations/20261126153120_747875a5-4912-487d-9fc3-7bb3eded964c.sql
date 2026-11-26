CREATE OR REPLACE FUNCTION public.expansion_get_partner_teams(_user_id uuid DEFAULT auth.uid())
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_ps DATE; v_pe DATE; v_total NUMERIC := 0; v_largest UUID; v_res JSONB;
BEGIN
  IF _user_id IS NULL THEN RETURN '[]'::jsonb; END IF;
  IF _user_id <> auth.uid() AND NOT public.is_admin_user(auth.uid()) THEN RETURN '[]'::jsonb; END IF;
  SELECT period_start, period_end INTO v_ps, v_pe FROM public.expansion_current_period();

  SELECT COALESCE(SUM(points_available),0) INTO v_total
    FROM public.expansion_team_balances(_user_id, v_pe) WHERE points_available>0;

  SELECT team_root_user_id INTO v_largest
    FROM public.expansion_team_balances(_user_id, v_pe)
   WHERE points_available>0 ORDER BY points_available DESC, team_root_user_id ASC LIMIT 1;

  SELECT COALESCE(jsonb_agg(t ORDER BY (t->>'points_available')::numeric DESC), '[]'::jsonb) INTO v_res
  FROM (
    SELECT jsonb_build_object(
      'team_root_user_id', b.team_root_user_id,
      'name', COALESCE(p.full_name, p.email, 'Parceiro'),
      'avatar_url', p.avatar_url,
      'plan_name', (SELECT plan_name FROM public.partner_contracts c WHERE c.user_id=b.team_root_user_id AND c.status='ACTIVE' ORDER BY c.created_at DESC LIMIT 1),
      'members_count', (SELECT COUNT(DISTINCT m.descendant_user_id) FROM public.expansion_team_memberships m
                         WHERE m.ancestor_user_id=_user_id AND m.team_root_user_id=b.team_root_user_id AND m.effective_to IS NULL),
      'points_earned', b.points_earned,
      'points_consumed', b.points_consumed,
      'points_available', b.points_available,
      'week_points', COALESCE((
         SELECT SUM(l.points) FROM public.expansion_team_memberships m2
          JOIN public.expansion_points_ledger l ON l.user_id=m2.descendant_user_id AND l.status='CONFIRMED'
          WHERE m2.ancestor_user_id=_user_id AND m2.team_root_user_id=b.team_root_user_id
            AND l.created_at >= m2.effective_from
            AND (m2.effective_to IS NULL OR l.created_at < m2.effective_to)
            AND (l.created_at AT TIME ZONE 'America/Bahia')::date BETWEEN v_ps AND v_pe),0),
      'share_pct', CASE WHEN v_total>0 AND b.points_available>0 THEN ROUND(b.points_available*100.0/v_total,1) ELSE 0 END,
      'is_largest', COALESCE(b.team_root_user_id = v_largest, false)
    ) AS t
    FROM (
      SELECT bb.team_root_user_id, bb.points_earned, bb.points_consumed, bb.points_available
        FROM public.expansion_team_balances(_user_id, v_pe) bb
      UNION ALL
      SELECT DISTINCT m.team_root_user_id, 0::numeric, 0::numeric, 0::numeric
        FROM public.expansion_team_memberships m
       WHERE m.ancestor_user_id = _user_id AND m.effective_to IS NULL
         AND m.team_root_user_id NOT IN (SELECT x.team_root_user_id FROM public.expansion_team_balances(_user_id, v_pe) x WHERE x.team_root_user_id IS NOT NULL)
    ) b
    LEFT JOIN public.profiles p ON p.user_id = b.team_root_user_id
  ) s;

  RETURN v_res;
END; $function$;