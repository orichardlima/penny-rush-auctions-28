import { createClient } from 'npm:@supabase/supabase-js@2.120.1';
import { corsHeaders } from 'npm:@supabase/supabase-js@2.120.1/cors';
import { z } from 'npm:zod@3.23.8';
import { authorizationAction, completionAction, purpose, validScope } from './scope.ts';

const schema = z.object({ ticket: z.string().uuid() }).strict();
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
  const ticket = await client.rpc('consume_internal_function_ticket', {
    p_purpose: purpose, p_ticket: parsed.data.ticket,
  });
  if (ticket.error || ticket.data !== true) return response(401, { error: 'unauthorized' });
  const { data: rows, error } = await client.from('admin_audit_log')
    .select('target_id,admin_user_id,admin_name,old_values').eq('action_type', authorizationAction);
  if (error || !rows || !validScope(rows)) return response(409, { error: 'scope_mismatch' });
  let completed = 0;
  let failed = 0;
  for (const row of rows) {
    const { data: profile, error: profileError } = await client.from('profiles')
      .select('is_blocked').eq('user_id', row.target_id).single();
    if (profileError || profile?.is_blocked !== true) { failed++; continue; }
    const { data, error: banError } = await client.auth.admin.updateUserById(row.target_id, { ban_duration: '876000h' });
    if (banError || !data.user) { failed++; continue; }
    const audit = await client.from('admin_audit_log').insert({
      admin_user_id: row.admin_user_id, admin_name: row.admin_name,
      action_type: completionAction, target_type: 'profile', target_id: row.target_id,
      old_values: { banned_until: row.old_values?.banned_until ?? null },
      new_values: { login_banned: true },
      description: 'Login bloqueado pela API oficial de autenticação, conforme autorização de Richard de 18/12/2026 05:03 UTC. Registros e saldos preservados; nenhuma transferência.',
    });
    if (audit.error) { failed++; continue; }
    completed++;
  }
  return response(failed ? 500 : 200, { completed, failed });
});