create or replace function public.partner_get_referral_level_counts()
returns table(level int, people int)
language sql stable security definer set search_path=public as $$
  with recursive tree as (
    select c.user_id, 1 as lvl from partner_contracts c
    where c.referred_by_user_id = auth.uid() and c.status='ACTIVE' and c.user_id <> auth.uid()
    union
    select c.user_id, t.lvl+1 from partner_contracts c join tree t on c.referred_by_user_id = t.user_id
    where t.lvl < 3 and c.status='ACTIVE' and c.user_id <> auth.uid()
  )
  select lvl, count(distinct user_id)::int from tree where auth.uid() is not null group by lvl;
$$;
revoke all on function public.partner_get_referral_level_counts() from public, anon;
grant execute on function public.partner_get_referral_level_counts() to authenticated;