import { getAdCenterRule } from './ad-center-rule.ts';

const required = ['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-20'];
function check(actual: number, expected: number) {
  if (actual !== expected) throw new Error(`Expected ${expected}, received ${actual}`);
}
Deno.test('faltas apenas em 17–19/12 não reduzem o repasse da semana autorizada', () => {
  const rule = getAdCenterRule('2026-12-14', '2026-12-20', required);
  check(rule.percentage, 100);
  check(rule.requiredDays, 4);
});
Deno.test('cada um dos demais dias continua obrigatório, sem compensação por dia dispensado', () => {
  for (const missing of required) {
    const dates = [...required.filter(d => d !== missing), '2026-12-17', '2026-12-18', '2026-12-19'];
    check(getAdCenterRule('2026-12-14', '2026-12-20', dates).percentage, 40);
  }
});
Deno.test('semanas anteriores e seguintes continuam exigindo sete confirmações', () => {
  for (const start of ['2026-12-07', '2026-12-21']) {
    const dates = Array.from({ length: 7 }, (_, i) => `2026-12-${String(Number(start.slice(-2)) + i).padStart(2, '0')}`);
    const end = dates[6];
    check(getAdCenterRule(start, end, dates).percentage, 100);
    check(getAdCenterRule(start, end, dates.slice(0, 6)).percentage, 40);
    check(getAdCenterRule(start, end, dates).requiredDays, 7);
  }
});
Deno.test('duplicatas e confirmações fora da semana não substituem faltas', () => {
  check(getAdCenterRule('2026-12-14', '2026-12-20', [...required.slice(0, 3), required[0], '2026-12-21']).percentage, 40);
});