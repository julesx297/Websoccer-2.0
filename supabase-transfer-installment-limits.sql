-- Enforce the transfer-frequency limit on the private canonical ledger, not the UI.
-- Existing contracts remain exactly as agreed. Buyer-row locks serialize offers/acceptances.
create or replace function public.hc_inst_quota(bid text,gen text,sn int,check_pending boolean)
returns void language plpgsql security invoker set search_path='' as $$
begin
 if sn is null or gen is null then raise exception 'Saisonkennung fehlt';end if;
 if exists(select 1 from public.hc_installment_auth a where a.data->>'from'=bid and a.data->>'instGeneration'=gen and a.data->>'st'='accepted' and (a.data->>'instSeason')::int=sn) then
  raise exception 'Pro Verein ist nur ein Ratenkauf pro Saison erlaubt';
 end if;
 if (select count(*) from public.hc_installment_auth a where a.data->>'from'=bid and a.data->>'instGeneration'=gen and a.data->>'st'='accepted' and (a.data->>'instPaid')::int<2)>=2 then
  raise exception 'Maximal zwei laufende Ratenkäufe pro Verein erlaubt';
 end if;
 if check_pending and exists(select 1 from public.hc_installment_auth a join public.docs d on d.path='offers/'||a.oid where a.data->>'from'=bid and a.data->>'instGeneration'=gen and a.data->>'st'='inst_open' and d.data->>'st'='inst_open') then
  raise exception 'Pro Verein ist nur ein offenes Ratenangebot erlaubt';
 end if;
end $$;
revoke all on function public.hc_inst_quota(text,text,int,boolean) from public,anon,authenticated;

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
 perform public.hc_inst_quota(bid,st->>'startedAt',(select (data->>'season')::int from public.docs where path='game/state'),true);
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
 perform public.hc_inst_quota(bid,signed->>'instGeneration',sn,false);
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
