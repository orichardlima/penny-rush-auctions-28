// Verificação em duas etapas (aal2) para funções administrativas e financeiras sensíveis.
// Use somente DEPOIS de o token ter sido validado (getUser/getClaims): aqui apenas se lê
// o nível de autenticação gravado no token já verificado.
export function sessionHasMfa(authHeader: string | null): boolean {
  try {
    const token = (authHeader ?? '').replace(/^Bearer\s+/i, '');
    const part = token.split('.')[1];
    if (!part) return false;
    const b64 = part.replace(/-/g, '+').replace(/_/g, '/');
    const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4);
    const payload = JSON.parse(atob(padded));
    return payload?.aal === 'aal2';
  } catch {
    return false;
  }
}

export function mfaRequiredResponse(headers: Record<string, string>): Response {
  return new Response(
    JSON.stringify({
      error: 'Confirme o código do aplicativo autenticador para realizar esta operação.',
      code: 'mfa_required',
    }),
    { status: 403, headers: { ...headers, 'Content-Type': 'application/json' } },
  );
}
