export const authorizationAction = 'incident_login_ban_authorized_20261218';
export const completionAction = 'incident_login_banned_20261218';
export const purpose = 'incident-ban-logins-20261218';
export const resetPurpose = 'incident-reset-josilene-20261218';
export const resetAuthorizationAction = 'incident_password_reset_authorized_20261218';
export const resetTarget = '43fb175e-b727-4959-a6c3-58c263716af1';
export function validResetScope(rows: { target_id: string }[]): boolean {
  return rows.length === 1 && rows[0].target_id === resetTarget;
}
export function validScope(rows: { target_id: string }[]): boolean {
  return rows.length === 121 && new Set(rows.map(row => row.target_id)).size === 121
    && !rows.some(row => row.target_id === '6edd281f-2d89-4168-96cf-5335be82f01c');
}