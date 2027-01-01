-- Installments only. All three cash movements are transactional and tied to an authenticated offer.
-- Canonical terms and payment markers are not writable via the legacy open docs policy.
create table if not exists public.hc_installment_auth (oid text primary key,data jsonb not null);
alter table public.hc_installment_auth enable row level security;
revoke all on table public.hc_installment_auth from public,anon,authenticated;
create or replace function public.hc_inst_actor()
returns text language sql stable security invoker set search_path='' as $$
 select case when auth.jwt()->>'role'='authenticated' and lower(coalesce(auth.jwt()->>'email','')) ~ '^[a-z0-9_]+@websoccer[.]app$'
 then 'u_'||split_part(lower(auth.jwt()->>'email'),'@',1) end
$$;
revoke all on function public.hc_inst_actor() from public,anon;
grant execute on function public.hc_inst_actor() to authenticated;

create or replace function public.hc_inst_reserve(b jsonb,fee bigint)
returns bigint language sql immutable security invoker set search_path='' as $$
 select (fee+1)/2+greatest(5000000::bigint,
   ((fee/4)+coalesce((select sum((x->>'next')::bigint) from jsonb_array_elements(coalesce(b->'installments','[]'::jsonb)) x where x->>'dir'='out'),0)+1)/2)::bigint
$$;
revoke all on function public.hc_inst_reserve(jsonb,bigint) from public,anon;
grant execute on function public.hc_inst_reserve(jsonb,bigint) to authenticated;

create or replace function public.hc_inst_tail(a jsonb,n int) returns jsonb language sql immutable security invoker set search_path='' as $$
 select coalesce(jsonb_agg(x order by i),'[]'::jsonb) from jsonb_array_elements(a) with ordinality t(x,i) where i>jsonb_array_length(a)-n
$$;
revoke all on function public.hc_inst_tail(jsonb,int) from public,anon;
grant execute on function public.hc_inst_tail(jsonb,int) to authenticated;

-- A CPU seller receives a premium for spreading payments; major unlisted stars
-- use the existing 160% top-three hurdle. Keep a safe squad and 2 goalkeepers.
create or replace function public.hc_inst_cpu_floor(s jsonb,p jsonb)
returns bigint language sql immutable security invoker set search_path='' as $$
 select case
 when p->'ls'->>'ask' is not null then ceil((p->'ls'->>'ask')::numeric*1.10)::bigint
 else ceil((p->>'v')::numeric*(case when (select count(*) from jsonb_array_elements(s->'players') x where (x->>'s')::numeric>(p->>'s')::numeric or ((x->>'s')::numeric=(p->>'s')::numeric and x->>'id'<p->>'id'))<3 then 1.60 else 1.30 end))::bigint end
$$;
revoke all on function public.hc_inst_cpu_floor(jsonb,jsonb) from public,anon;
grant execute on function public.hc_inst_cpu_floor(jsonb,jsonb) to authenticated;
create or replace function public.hc_inst_cpu_squad(s jsonb,p jsonb)
returns boolean language sql immutable security invoker set search_path='' as $$
 select jsonb_array_length(s->'players')>16 and (p->>'p'<>'GK' or (select count(*) from jsonb_array_elements(s->'players') x where x->>'p'='GK')>2)
$$;
revoke all on function public.hc_inst_cpu_squad(jsonb,jsonb) from public,anon;
grant execute on function public.hc_inst_cpu_squad(jsonb,jsonb) to authenticated;

create or replace function public.hc_installment_offer(bid text,sid text,pid text,fee bigint)
returns text language plpgsql security definer set search_path='' as $$
declare actor text:=public.hc_inst_actor(); b jsonb; s jsonb; p jsonb; k text; nowms bigint; st jsonb; o jsonb; cpu boolean;
begin
 if actor is null then raise exception 'Anmeldung erforderlich'; end if;
 if bid !~ '^c[0-9]{2}$' or sid !~ '^c[0-9]{2}$' or bid=sid or fee<60000000 or fee>2000000000 then raise exception 'Ungültiges Ratenangebot';end if;
 select data into st from public.docs where path='draft/state';
 if coalesce(st->>'status','')<>'done' or st->>'startedAt' is null then raise exception 'Draft noch nicht beendet oder keine Saisonkennung';end if;
 perform 1 from public.docs where path in ('clubs/'||bid,'clubs/'||sid) order by path for update;
 select data into b from public.docs where path='clubs/'||bid;select data into s from public.docs where path='clubs/'||sid;
 if b is null or s is null or b->>'owner' is distinct from actor then raise exception 'Nur der eigene Verein darf anbieten';end if;
 select x into p from jsonb_array_elements(s->'players') x where x->>'id'=pid;
 if p is null or p ? 'ln' then raise exception 'Spieler nicht verfügbar';end if;
 if jsonb_array_length(b->'players')>=24 or (b->>'budget')::bigint<public.hc_inst_reserve(b,fee) then raise exception 'Nicht genug Budget inklusive Ratenreserve oder Kader voll';end if;
 if exists(select 1 from public.docs where col='offers' and data->>'from'=bid and data->>'pid'=pid and data->>'st' in ('open','counter','inst_open')) then raise exception 'Ein Angebot ist bereits offen';end if;
 cpu:=coalesce(s->>'owner','')='';
 if cpu and (not public.hc_inst_cpu_squad(s,p) or public.hc_inst_cpu_floor(s,p) is null or fee<public.hc_inst_cpu_floor(s,p)) then raise exception 'Computerverein: Kaderreserve oder Mindestpreis nicht erfüllt (110 Prozent Wunschpreis, sonst 130 bzw. 160 Prozent Marktwert)';end if;
 k:=md5(actor||bid||sid||pid||clock_timestamp()::text||random()::text);
 nowms:=floor(extract(epoch from clock_timestamp())*1000);
 o:=jsonb_build_object('from',bid,'to',sid,'fn',b->>'name','pn',p->>'n','pid',pid,'amt',fee,'st','inst_open','ts',nowms,'inst',true,'instBy',actor,'instSeller',coalesce(s->>'owner',''),'instGeneration',st->>'startedAt');
 if cpu then o:=o||jsonb_build_object('cp',1,'due',nowms+3600000);if p->'ls'->>'ask' is not null then o:=o||jsonb_build_object('ls',1);end if;end if;
 insert into public.hc_installment_auth(oid,data) values(k,o);insert into public.docs(path,col,id,data) values('offers/'||k,'offers',k,o);return k;
end $$;
revoke all on function public.hc_installment_offer(text,text,text,bigint) from public,anon;
grant execute on function public.hc_installment_offer(text,text,text,bigint) to authenticated;

create or replace function public.hc_installment_accept(oid text)
returns text language plpgsql security definer set search_path='' as $$
declare actor text:=public.hc_inst_actor(); o jsonb; signed jsonb; b jsonb;s jsonb;p jsonb;state jsonb;bid text;sid text;fee bigint;up bigint;r2 bigint;r3 bigint;sn int;cpu boolean;nowms bigint; rec jsonb;bl jsonb;sl jsonb;lockholder text:='installment:'||oid;
begin
 if actor is null then raise exception 'Anmeldung erforderlich';end if;
 -- Use the same lease as match simulation. No matchday can start before this transaction commits.
 if not public.acquire_lock('game/lock',lockholder,15000) then return 'BUSY';end if;
 select data into signed from public.hc_installment_auth where hc_installment_auth.oid=$1 for update;
 select data into o from public.docs where path='offers/'||oid for update;
 if signed is null or o is null or (o-'st'-'note') is distinct from (signed-'st'-'note') then raise exception 'Ratenangebot nicht autorisiert';end if;
 if o is null or o->>'inst'<>'true' then raise exception 'Ratenangebot fehlt';end if;
 if o->>'st'='accepted' and o ? 'instSeason' then if signed->>'instSeller'<>'' and actor not in (signed->>'instSeller',signed->>'instBy') then raise exception 'Nicht an diesem Transfer beteiligt';end if;update public.locks set expires=now() where path='game/lock' and holder=lockholder;return '';end if;
 if signed->>'st'<>'inst_open' or o->>'st'<>'inst_open' or o ? 'sw' or o ? 'ty' then raise exception 'Angebot ist nicht offen';end if;
 bid:=o->>'from';sid:=o->>'to';fee:=(o->>'amt')::bigint;
 if bid !~ '^c[0-9]{2}$' or sid !~ '^c[0-9]{2}$' or bid=sid or fee<60000000 or fee>2000000000 then raise exception 'Ungültiges Ratenangebot';end if;
 select data into state from public.docs where path='game/state' for update;sn:=(state->>'season')::int;
 if not exists(select 1 from public.docs where path='draft/state' and data->>'status'='done' and data->>'startedAt'=signed->>'instGeneration') then raise exception 'Draft noch nicht beendet';end if;
 perform 1 from public.docs where path in ('clubs/'||bid,'clubs/'||sid) order by path for update;
 select data into b from public.docs where path='clubs/'||bid;select data into s from public.docs where path='clubs/'||sid;
 if b is null or s is null or b->>'owner' is distinct from o->>'instBy' or coalesce(s->>'owner','') is distinct from o->>'instSeller' then raise exception 'Manager gewechselt';end if;
 cpu:=coalesce(s->>'owner','')='';nowms:=floor(extract(epoch from clock_timestamp())*1000);
 if not cpu and actor<>s->>'owner' then raise exception 'Nur der Verkäufer darf zustimmen';end if;
 if cpu and (o->>'cp'<>'1' or coalesce((o->>'due')::bigint,0)>nowms) then raise exception 'Antwort steht noch aus';end if;
 select x into p from jsonb_array_elements(s->'players') x where x->>'id'=o->>'pid';
 if p is null or p ? 'ln' then raise exception 'Spieler nicht verfügbar';end if;
 if cpu and (not public.hc_inst_cpu_squad(s,p) or public.hc_inst_cpu_floor(s,p) is null or fee<public.hc_inst_cpu_floor(s,p)) then raise exception 'Ratenangebot nicht mehr ausreichend oder CPU-Kaderreserve zu klein';end if;
 if jsonb_array_length(s->'players')<=11 or (p->>'p'='GK' and (select count(*) from jsonb_array_elements(s->'players') x where x->>'p'='GK')<=1) then raise exception 'Verkäufer würde Mindestkader unterschreiten';end if;
 if jsonb_array_length(b->'players')>=24 or exists(select 1 from jsonb_array_elements(b->'players') x where x->>'id'=p->>'id') or (b->>'budget')::bigint<public.hc_inst_reserve(b,fee) then raise exception 'Nicht genug Budget inklusive Ratenreserve oder Kader voll';end if;
 up:=(fee+1)/2;r2:=fee/4;r3:=fee-up-r2;
 rec:=jsonb_build_object('id',oid,'pn',p->>'n','total',fee,'upfront',up,'r2',r2,'r3',r3,'season',sn,'paid',0,'next',r2);
 sl:=coalesce(s->'led','[]'::jsonb)||jsonb_build_array(jsonb_build_array(nowms,'Ratenverkauf: '||left(p->>'n',40),up));
 bl:=coalesce(b->'led','[]'::jsonb)||jsonb_build_array(jsonb_build_array(nowms,'Ratenkauf: '||left(p->>'n',40),-up));
 p:=(p-'ls')||jsonb_build_object('th',public.hc_inst_tail(coalesce(p->'th','[]'::jsonb)||jsonb_build_array(jsonb_build_object('s',sn,'m',(state->>'md')::int,'f',s->>'name','t',b->>'name','a',fee,'y','')),12));
 update public.docs set data=data||jsonb_build_object('budget',(s->>'budget')::bigint+up,'players',(select coalesce(jsonb_agg(x),'[]'::jsonb) from jsonb_array_elements(s->'players') x where x->>'id'<>p->>'id'),'led',public.hc_inst_tail(sl,100),'installments',coalesce(s->'installments','[]'::jsonb)||jsonb_build_array(rec||jsonb_build_object('dir','in','other',bid))),updated_at=now() where path='clubs/'||sid;
 update public.docs set data=data||jsonb_build_object('budget',(b->>'budget')::bigint-up,'players',(b->'players')||jsonb_build_array(p),'led',public.hc_inst_tail(bl,100),'installments',coalesce(b->'installments','[]'::jsonb)||jsonb_build_array(rec||jsonb_build_object('dir','out','other',sid))),updated_at=now() where path='clubs/'||bid;
 update public.docs set data=data||jsonb_build_object('st','accepted','instSeason',sn,'instPaid',0,'instR2',r2,'instR3',r3),updated_at=now() where path='offers/'||oid;
 update public.hc_installment_auth set data=data||jsonb_build_object('st','accepted','instSeason',sn,'instPaid',0,'instR2',r2,'instR3',r3) where hc_installment_auth.oid=$1;
 update public.locks set expires=now() where path='game/lock' and holder=lockholder;return '';
end $$;
revoke all on function public.hc_installment_accept(text) from public,anon;
grant execute on function public.hc_installment_accept(text) to authenticated;

create or replace function public.hc_installment_settle()
returns int language plpgsql security definer set search_path='' as $$
declare actor text:=public.hc_inst_actor();sn int;n int:=0;r record;o jsonb;b jsonb;s jsonb;bid text;sid text;paid int;fee bigint;nowms bigint;nextfee bigint;st jsonb;bl jsonb;sl jsonb;gen text;rec jsonb;
begin
 if actor is null then raise exception 'Anmeldung erforderlich';end if;
 if not exists(select 1 from public.locks where path='game/lock' and holder=actor and expires>=now()) then return 0;end if;
 select data into st from public.docs where path='game/state' for update;sn:=(st->>'season')::int;
 select data->>'startedAt' into gen from public.docs where path='draft/state' and data->>'status'='done';if gen is null then return 0;end if;
 nowms:=floor(extract(epoch from clock_timestamp())*1000);
 for r in select 'offers/'||a.oid as path,a.oid,a.data from public.hc_installment_auth a where a.data->>'st'='accepted' and a.data->>'instGeneration'=gen and (a.data->>'instPaid')::int<2 and (a.data->>'instSeason')::int+(a.data->>'instPaid')::int<sn order by a.oid for update loop
  o:=r.data;bid:=o->>'from';sid:=o->>'to';paid:=(o->>'instPaid')::int;
  perform 1 from public.docs where path in ('clubs/'||bid,'clubs/'||sid) order by path for update;
  select data into b from public.docs where path='clubs/'||bid;select data into s from public.docs where path='clubs/'||sid;
  if b is null or s is null then continue;end if;
  -- Canonical draft generation protects reset. Reconstruct stale/missing UI mirrors.
  rec:=jsonb_build_object('id',r.oid,'pn',o->>'pn','total',(o->>'amt')::bigint,'upfront',((o->>'amt')::bigint+1)/2,'r2',(o->>'instR2')::bigint,'r3',(o->>'instR3')::bigint,'season',(o->>'instSeason')::int,'paid',paid,'next',case when paid=0 then (o->>'instR2')::bigint else (o->>'instR3')::bigint end);
  b:=b||jsonb_build_object('installments',(select coalesce(jsonb_agg(x),'[]'::jsonb) from jsonb_array_elements(coalesce(b->'installments','[]'::jsonb)) x where x->>'id'<>r.oid)||jsonb_build_array(rec||jsonb_build_object('dir','out','other',sid)));
  s:=s||jsonb_build_object('installments',(select coalesce(jsonb_agg(x),'[]'::jsonb) from jsonb_array_elements(coalesce(s->'installments','[]'::jsonb)) x where x->>'id'<>r.oid)||jsonb_build_array(rec||jsonb_build_object('dir','in','other',bid)));
  while paid<2 and (o->>'instSeason')::int+paid<sn loop
    fee:=case when paid=0 then (o->>'instR2')::bigint else (o->>'instR3')::bigint end;
    paid:=paid+1;nextfee:=case when paid=1 then (o->>'instR3')::bigint else 0 end;
    bl:=coalesce(b->'led','[]'::jsonb)||jsonb_build_array(jsonb_build_array(nowms,'Transferrate: '||left(o->>'pn',40),-fee));
    sl:=coalesce(s->'led','[]'::jsonb)||jsonb_build_array(jsonb_build_array(nowms,'Transferrate: '||left(o->>'pn',40),fee));
    b:=b||jsonb_build_object('budget',(b->>'budget')::bigint-fee,'led',public.hc_inst_tail(bl,100),'installments',(select coalesce(jsonb_agg(case when r.path='offers/'||(x->>'id') then x||jsonb_build_object('paid',paid,'next',nextfee) else x end),'[]'::jsonb) from jsonb_array_elements(b->'installments') x where paid<2 or r.path<>'offers/'||(x->>'id')));
    s:=s||jsonb_build_object('budget',(s->>'budget')::bigint+fee,'led',public.hc_inst_tail(sl,100),'installments',(select coalesce(jsonb_agg(case when r.path='offers/'||(x->>'id') then x||jsonb_build_object('paid',paid,'next',nextfee) else x end),'[]'::jsonb) from jsonb_array_elements(s->'installments') x where paid<2 or r.path<>'offers/'||(x->>'id')));
    n:=n+1;
  end loop;
  update public.docs set data=b,updated_at=now() where path='clubs/'||bid;
  update public.docs set data=s,updated_at=now() where path='clubs/'||sid;
  update public.docs set data=data||jsonb_build_object('instPaid',paid),updated_at=now() where path=r.path;
  update public.hc_installment_auth set data=data||jsonb_build_object('instPaid',paid) where oid=r.oid;
 end loop;
 return n;
end $$;
revoke all on function public.hc_installment_settle() from public,anon;
grant execute on function public.hc_installment_settle() to authenticated;

create or replace function public.hc_installment_close(oid text,reject_offer boolean)
returns void language plpgsql security definer set search_path='' as $$
declare actor text:=public.hc_inst_actor();o jsonb; s text;status text;
begin
 if actor is null then raise exception 'Anmeldung erforderlich';end if;
 select data into o from public.hc_installment_auth where hc_installment_auth.oid=$1 for update;
 if o is null or o->>'st'<>'inst_open' then raise exception 'Angebot ist nicht offen';end if;
 if reject_offer then select data->>'owner' into s from public.docs where path='clubs/'||(o->>'to');if s is distinct from actor then raise exception 'Nur der Verkäufer darf ablehnen';end if;status:='rejected';
 else if actor is distinct from o->>'instBy' then raise exception 'Nur der Käufer darf zurückziehen';end if;status:='cancelled';end if;
 update public.hc_installment_auth set data=data||jsonb_build_object('st',status) where hc_installment_auth.oid=$1;
 update public.docs set data=data||jsonb_build_object('st',status),updated_at=now() where path='offers/'||oid;
end $$;
revoke all on function public.hc_installment_close(text,boolean) from public,anon;
grant execute on function public.hc_installment_close(text,boolean) to authenticated;
