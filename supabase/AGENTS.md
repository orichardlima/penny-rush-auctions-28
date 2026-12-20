# supabase
- Withdrawal recipient immutability, blocked/ownerless-account refusal, shared-PIX-key alerts and manual-paid audit live in `_withdrawal_*` triggers on `partner_withdrawals`; the weekly close skips contracts whose owner profile is missing or blocked and fails closed if that read fails. Why: UI or per-path checks let the 17/12 attacker redirect payouts.
