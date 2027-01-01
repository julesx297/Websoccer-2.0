-- Reserve the owner's roster place while a player is at a development partner.
-- Only change the capacity guard of the already deployed transactional purchase functions.
create or replace function public.hc_owned_count(c jsonb) returns integer
language sql immutable security invoker set search_path='' as $$
 select jsonb_array_length(coalesce(c->'players','[]'::jsonb))+
        case when jsonb_typeof(c->'mg'->'fLoans')='array' then jsonb_array_length(c->'mg'->'fLoans') else 0 end
$$;
revoke all on function public.hc_owned_count(jsonb) from public,anon,authenticated;
do $$
declare f regprocedure; def text; old text; fixed text;
begin
 foreach f in array array['public.hc_installment_offer(text,text,text,bigint)'::regprocedure,'public.hc_installment_accept(text)'::regprocedure,'public.hc_scout_sign(text,text)'::regprocedure] loop
   def:=pg_get_functiondef(f);
   if f='public.hc_scout_sign(text,text)'::regprocedure then
     old:='jsonb_array_length(coalesce(c->''players'',''[]''::jsonb))>=24';
     fixed:='public.hc_owned_count(c)>=24';
   else
     old:='jsonb_array_length(b->''players'')>=24';
     fixed:='public.hc_owned_count(b)>=24';
   end if;
   if position(fixed in def)>0 then continue;end if;
   if position(old in def)=0 then raise exception 'Unexpected capacity check for %',f;end if;
   execute replace(def,old,fixed);
 end loop;
end $$;
