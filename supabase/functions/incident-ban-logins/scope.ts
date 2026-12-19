export const authorizationAction = 'incident_login_ban_authorized_20261218';
export const completionAction = 'incident_login_banned_20261218';
export const purpose = 'incident-ban-logins-20261218';
export const resetPurpose = 'incident-reset-josilene-20261218';
export const resetAuthorizationAction = 'incident_password_reset_authorized_20261218';
export const resetTarget = '43fb175e-b727-4959-a6c3-58c263716af1';
export const probePurpose = 'incident-new-probes-20261218';
export const probeAuthorizationAction = 'incident_new_probe_authorized_20261218';
export const probeTargets = ['22f329a3-6301-4c8d-8322-75af2e503ab7', '931d66a1-d48b-4471-92a1-764a1d329ce7', 'c609e8bb-7c73-4584-aabd-183670459d57'];
export function validProbeScope(rows: { target_id: string }[]): boolean {
  return rows.length === 3 && new Set(rows.map(row => row.target_id)).size === 3
    && rows.every(row => probeTargets.includes(row.target_id));
}
export function validResetScope(rows: { target_id: string }[]): boolean {
  return rows.length === 1 && rows[0].target_id === resetTarget;
}
export function validScope(rows: { target_id: string }[]): boolean {
  return rows.length === 121 && new Set(rows.map(row => row.target_id)).size === 121
    && !rows.some(row => row.target_id === '6edd281f-2d89-4168-96cf-5335be82f01c');
}