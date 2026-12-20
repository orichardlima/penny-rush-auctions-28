// Exceção expressamente autorizada por Richard; não grava confirmações.
export function getAdCenterRule(weekStart: string, weekEnd: string, completionDates: string[]) {
  const waivedDates = weekStart === '2026-12-14' && weekEnd === '2026-12-20'
    ? ['2026-12-17', '2026-12-18', '2026-12-19'] : [];
  const completedDays = new Set(completionDates.filter(date =>
    date >= weekStart && date <= weekEnd && !waivedDates.includes(date)
  )).size;
  const requiredDays = 7 - waivedDates.length;
  return { completedDays, requiredDays, waivedDates, percentage: completedDays >= requiredDays ? 100 : 40 };
}