-- Websoccer: Tabellen, Rechte und Sperren (einmal im SQL Editor ausführen)
create table if not exists public.docs (
  path text primary key,
  col text not null,
  id text not null,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
create index if not exists docs_col_idx on public.docs(col);

create table if not exists public.locks (
  path text primary key,
  holder text not null,
  expires timestamptz not null
);

alter table public.docs enable row level security;
alter table public.locks enable row level security;

drop policy if exists docs_all on public.docs;
create policy docs_all on public.docs for all to authenticated using (true) with check (true);

-- Sperre: atomar, gibt true zurück wenn erhalten
create or replace function public.acquire_lock(p text, h text, ttl_ms int)
returns boolean language plpgsql security definer set search_path = public as $$
declare ok boolean;
begin
  insert into locks(path, holder, expires) values (p, h, now() + (ttl_ms || ' milliseconds')::interval)
  on conflict (path) do update set holder = excluded.holder, expires = excluded.expires
    where locks.expires < now() or locks.holder = excluded.holder
  returning true into ok;
  return coalesce(ok, false);
end $$;

-- Teil-Update: führt Felder oberflächlich zusammen (atomar)
create or replace function public.doc_merge(p text, c text, i text, patch jsonb)
returns void language sql security definer set search_path = public as $$
  insert into docs(path, col, id, data) values (p, c, i, patch)
  on conflict (path) do update set data = docs.data || excluded.data, updated_at = now();
$$;

grant execute on function public.acquire_lock(text,text,int) to authenticated;
grant execute on function public.doc_merge(text,text,text,jsonb) to authenticated;

alter publication supabase_realtime add table public.docs;
