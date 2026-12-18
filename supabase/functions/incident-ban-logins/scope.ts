export const authorizationAction = 'incident_login_ban_authorized_20261218';
export const completionAction = 'incident_login_banned_20261218';
export const purpose = 'incident-ban-logins-20261218';
export function validScope(rows: { target_id: string }[]): boolean {
  return rows.length === 121 && new Set(rows.map(row => row.target_id)).size === 121
    && !rows.some(row => row.target_id === '6edd281f-2d89-4168-96cf-5335be82f01c');
}