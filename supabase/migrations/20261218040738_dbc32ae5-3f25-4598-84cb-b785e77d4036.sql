DO $$
DECLARE d text;
BEGIN
  SELECT pg_get_functiondef('restore_20261218.run(boolean)'::regprocedure) INTO d;
  IF position($q$PERFORM set_config('session_replication_role','replica',true);$q$ in d) = 0 THEN RAISE EXCEPTION 'trecho nao encontrado'; END IF;
  d := replace(d, $q$PERFORM set_config('session_replication_role','replica',true);$q$,
                  $q$IF current_setting('session_replication_role') <> 'replica' THEN RAISE EXCEPTION 'executar em modo replica'; END IF;$q$);
  EXECUTE d;
END $$;
REVOKE ALL ON FUNCTION restore_20261218.run(boolean) FROM PUBLIC, anon, authenticated;