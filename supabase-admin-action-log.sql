-- Append-only admin action history. No game records are altered.
create table public.admin_action_log (
  id uuid primary key default gen_random_uuid(),
  ts timestamptz not null default now(),
  actor uuid not null default auth.uid(),
  action text not null check (char_length(action) between 1 and 80),
  target text not null default '' check (char_length(target) <= 180),
  detail text not null default '' check (char_length(detail) <= 500)
);
create index admin_action_log_ts_idx on public.admin_action_log (ts desc);
alter table public.admin_action_log enable row level security;
revoke all on public.admin_action_log from public, anon, authenticated;
grant select on public.admin_action_log to authenticated;
grant insert (action,target,detail) on public.admin_action_log to authenticated;
create policy admin_action_log_read on public.admin_action_log for select to authenticated
using (exists (
  select 1 from public.docs
  where path='config/admin'
    and (select auth.uid()) is not null
    and lower(coalesce((select auth.jwt())->>'email','')) ~ '^[a-z0-9_]+@websoccer[.]app$'
    and data->>'uid' = 'u_' || split_part(lower((select auth.jwt())->>'email'),'@',1)
));
create policy admin_action_log_append on public.admin_action_log for insert to authenticated
with check (actor=(select auth.uid()) and exists (
  select 1 from public.docs
  where path='config/admin'
    and lower(coalesce((select auth.jwt())->>'email','')) ~ '^[a-z0-9_]+@websoccer[.]app$'
    and data->>'uid' = 'u_' || split_part(lower((select auth.jwt())->>'email'),'@',1)
));
