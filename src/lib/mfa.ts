/** Etapa da verificação em duas etapas exigida de administradores e do diretor financeiro. */
export type MfaStep = 'not_required' | 'ok' | 'challenge' | 'enroll';

export interface MfaState {
  /** A conta tem permissão de administrador ou de diretor financeiro. */
  isStaff: boolean;
  /** Nível da sessão atual informado pelo serviço de autenticação. */
  currentLevel: string | null | undefined;
  /** Existe um aplicativo autenticador já confirmado na conta. */
  hasVerifiedFactor: boolean;
}

export function mfaStep({ isStaff, currentLevel, hasVerifiedFactor }: MfaState): MfaStep {
  if (!isStaff) return 'not_required';
  if (currentLevel === 'aal2' && hasVerifiedFactor) return 'ok';
  return hasVerifiedFactor ? 'challenge' : 'enroll';
}

/** Mantém apenas os seis dígitos do código do autenticador. */
export function normalizeMfaCode(raw: string): string {
  return (raw || '').replace(/\D/g, '').slice(0, 6);
}
