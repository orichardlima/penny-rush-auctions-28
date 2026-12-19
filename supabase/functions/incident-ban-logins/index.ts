import { createClient } from 'npm:@supabase/supabase-js@2.120.1';
import { corsHeaders } from 'npm:@supabase/supabase-js@2.120.1/cors';
import { z } from 'npm:zod@3.23.8';
import { authorizationAction, completionAction, purpose, validScope, resetPurpose, resetAuthorizationAction, resetTarget, validResetScope, probePurpose, probeAuthorizationAction, validProbeScope } from './scope.ts';

const schema = z.object({ ticket: z.string().uuid(), operation: z.enum(['ban', 'reset-josilene', 'ban-new-probes']).default('ban') }).strict();
const response = (status: number, data: object) => new Response(JSON.stringify(data), {
  status, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
});

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return response(405, { error: 'method_not_allowed' });
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return response(401, { error: 'unauthorized' });
  const url = Deno.env.get('SUPABASE_URL');
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !key) return response(503, { error: 'unavailable' });
  const client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const resetting = parsed.data.operation === 'reset-josilene';
  const probes = parsed.data.operation === 'ban-new-probes';
  const ticket = await client.rpc('consume_internal_function_ticket', {
    p_purpose: resetting ? resetPurpose : probes ? probePurpose : purpose, p_ticket: parsed.data.ticket,
  });
  if (ticket.error || ticket.data !== true) return response(401, { error: 'unauthorized' });
  const { data: rows, error } = await client.from('admin_audit_log')
    .select('target_id,admin_user_id,admin_name,old_values').eq('action_type', resetting ? resetAuthorizationAction : probes ? probeAuthorizationAction : authorizationAction);
  if (error || !rows || !(resetting ? validResetScope(rows) : probes ? validProbeScope(rows) : validScope(rows))) return response(409, { error: 'scope_mismatch' });
  if (resetting) {
    const row = rows[0];
    const { data: profile, error: profileError } = await client.from('profiles')
      .select('is_blocked').eq('user_id', resetTarget).single();
    if (profileError || profile?.is_blocked !== true) return response(409, { error: 'account_not_blocked' });
    const { data: current, error: userError } = await client.auth.admin.getUserById(resetTarget);
    if (userError || !current.user || !('banned_until' in current.user)
      || Date.parse(String(current.user.banned_until)) <= Date.now()
      || !Number.isFinite(Date.parse(String(current.user.banned_until)))) return response(409, { error: 'login_not_banned' });
    // Ephemeral replacement is discarded, never logged, persisted or returned.
    const result = await client.auth.admin.updateUserById(resetTarget, { password: crypto.randomUUID() + crypto.randomUUID() });
    if (result.error || !result.data.user) return response(500, { error: 'password_reset_failed' });
    const audit = await client.from('admin_audit_log').insert({
      admin_user_id: row.admin_user_id, admin_name: row.admin_name,
      action_type: 'incident_password_invalidated_20261218', target_type: 'profile', target_id: resetTarget,
      old_values: { authorization_record: resetAuthorizationAction },
      new_values: { password_invalidated: true, official_auth_api: true },
      description: 'Senha de Josilene invalidada pela API oficial de autenticação com autorização de Richard de 18/12/2026 05:09 UTC. Substituição aleatória descartada; bloqueios preservados; nenhuma transferência.',
    });
    return audit.error ? response(500, { error: 'audit_failed_after_reset' }) : response(200, { completed: 1 });
  }
  let completed = 0;
  let failed = 0;
  for (const row of rows) {
    const { data: profile, error: profileError } = await client.from('profiles')
      .select('is_blocked').eq('user_id', row.target_id).single();
    if (profileError || profile?.is_blocked !== true) { failed++; continue; }
    const { data, error: banError } = await client.auth.admin.updateUserById(row.target_id, { ban_duration: '876000h' });
    if (banError || !data.user) { failed++; continue; }
    // The approved scope includes revoking refresh sessions; bans alone do not revoke them.
    // Auth invalidates sessions when an admin replaces the password. Discard the value.
    if (probes) {
      const reset = await client.auth.admin.updateUserById(row.target_id, { password: crypto.randomUUID() + crypto.randomUUID() });
      if (reset.error || !reset.data.user) { failed++; continue; }
    }
    const audit = await client.from('admin_audit_log').insert({
      admin_user_id: row.admin_user_id, admin_name: row.admin_name,
      action_type: probes ? 'incident_new_probe_banned_20261218' : completionAction, target_type: 'profile', target_id: row.target_id,
      old_values: { banned_until: row.old_values?.banned_until ?? null },
      new_values: { login_banned: true, ...(probes ? { password_invalidated: true, official_auth_api: true } : {}) },
      description: probes
        ? 'Três novas contas de teste: login bloqueado e senha invalidada para encerrar sessões pela API oficial, conforme plano aprovado por Richard. Evidências e dados financeiros preservados.'
        : 'Login bloqueado pela API oficial de autenticação, conforme autorização de Richard de 18/12/2026 05:03 UTC. Registros e saldos preservados; nenhuma transferência.',
    });
    if (audit.error) { failed++; continue; }
    completed++;
  }
  return response(failed ? 500 : 200, { completed, failed });
});