// Trava de incidente (17/12/2026): desativa temporariamente funções administrativas
// sensíveis enquanto a conta de administrador está comprometida.
// Richard autorizou a reabertura administrativa em 19/12/2026, mantendo MFA.
// Não controla withdrawals_enabled, contas bloqueadas ou fechamentos agendados.
export const INCIDENT_LOCK = false;

export function incidentLockResponse(headers: Record<string, string>): Response {
  return new Response(
    JSON.stringify({
      error: 'Função temporariamente desativada por segurança. Tente novamente mais tarde.',
      code: 'incident_lock',
    }),
    { status: 503, headers: { ...headers, 'Content-Type': 'application/json' } },
  );
}
