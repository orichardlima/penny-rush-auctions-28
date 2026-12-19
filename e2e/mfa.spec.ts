import { expect, test } from '@playwright/test';
import { mfaStep, normalizeMfaCode } from '../src/lib/mfa';
import { sessionHasMfa } from '../supabase/functions/_shared/mfa';
import { INCIDENT_LOCK, incidentLockResponse } from '../supabase/functions/_shared/incident-lock';

const token = (payload: object) =>
  `Bearer h.${Buffer.from(JSON.stringify(payload)).toString('base64url')}.s`;

test('contas comuns não passam pela verificação em duas etapas', () => {
  expect(mfaStep({ isStaff: false, currentLevel: 'aal1', hasVerifiedFactor: false })).toBe('not_required');
});

test('administrador sem autenticador precisa configurar antes de abrir o painel', () => {
  expect(mfaStep({ isStaff: true, currentLevel: 'aal1', hasVerifiedFactor: false })).toBe('enroll');
});

test('administrador com autenticador precisa digitar o código a cada entrada', () => {
  expect(mfaStep({ isStaff: true, currentLevel: 'aal1', hasVerifiedFactor: true })).toBe('challenge');
  expect(mfaStep({ isStaff: true, currentLevel: null, hasVerifiedFactor: true })).toBe('challenge');
});

test('painel só abre com a sessão confirmada pelo código', () => {
  expect(mfaStep({ isStaff: true, currentLevel: 'aal2', hasVerifiedFactor: true })).toBe('ok');
  expect(mfaStep({ isStaff: true, currentLevel: 'aal2', hasVerifiedFactor: false })).toBe('enroll');
});

test('código aceita só seis dígitos', () => {
  expect(normalizeMfaCode(' 12a3 456 789')).toBe('123456');
});

test('operações sensíveis recusam sessão feita só com senha', () => {
  expect(sessionHasMfa(token({ sub: 'u', aal: 'aal1' }))).toBe(false);
  expect(sessionHasMfa(token({ sub: 'u' }))).toBe(false);
  expect(sessionHasMfa(null)).toBe(false);
  expect(sessionHasMfa('Bearer lixo')).toBe(false);
  expect(sessionHasMfa(token({ sub: 'u', aal: 'aal2' }))).toBe(true);
});

test('reabertura autorizada das funções administrativas não dispensa MFA', () => {
  expect(INCIDENT_LOCK).toBe(false);
  expect(sessionHasMfa(token({ sub: 'u', aal: 'aal1' }))).toBe(false);
  expect(sessionHasMfa(token({ sub: 'u', aal: 'aal2' }))).toBe(true);
});

test('trava de emergência permanece disponível para um novo incidente', async () => {
  const response = incidentLockResponse({ 'Access-Control-Allow-Origin': '*' });
  expect(response.status).toBe(503);
  expect(response.headers.get('Access-Control-Allow-Origin')).toBe('*');
  expect((await response.json()).code).toBe('incident_lock');
});
