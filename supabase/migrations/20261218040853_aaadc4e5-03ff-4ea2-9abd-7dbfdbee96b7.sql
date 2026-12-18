DO $$
DECLARE d text; a text := $q$(SELECT DISTINCT contract_id, user_id FROM expansion_points_ledger WHERE created_at < t0) e$q$;
        b text := $q$(SELECT contract_id, min(user_id::text)::uuid AS user_id FROM expansion_points_ledger GROUP BY 1 HAVING count(DISTINCT user_id) = 1) e$q$;
BEGIN
  SELECT pg_get_functiondef('restore_20261218.run(boolean)'::regprocedure) INTO d;
  IF position(a in d) = 0 THEN RAISE EXCEPTION 'trecho nao encontrado'; END IF;
  EXECUTE replace(d, a, b);
END $$;
REVOKE ALL ON FUNCTION restore_20261218.run(boolean) FROM PUBLIC, anon, authenticated;