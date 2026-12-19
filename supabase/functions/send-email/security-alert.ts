import { z } from 'npm:zod@3.23.8';

export const securityAlertSchema = z.object({
  eventIds: z.array(z.string().uuid()).min(1).max(200),
}).strict().refine(value => new Set(value.eventIds).size === value.eventIds.length);

export function securityAlertHtml(count: number): string {
  if (!Number.isSafeInteger(count) || count < 1 || count > 200) throw new Error('invalid_count');
  return `<p>${count} cadastro(s) sinalizado(s) para revisão.</p><p>Isso não confirma fraude e não bloqueia clientes automaticamente.</p><p><a href="https://showdelances.com/dashboard?tab=users#cadastros-suspeitos">Revisar no painel com autenticador</a></p>`;
}