-- Protect only manager identity and the admin designation. Other game fields
-- retain the existing write model; stale snapshots cannot undo a name change.
create or replace function public.guard_manager_identity()
returns trigger language plpgsql
set search_path = ''
as $guard$
declare
  claims jsonb := coalesce(auth.jwt(),'{}'::jsonb);
  role_name text := claims->>'role';
  email_name text := lower(coalesce(claims->>'email',''));
  actor text;
  admin_uid text;
  is_admin boolean := false;
  old_path text;
  new_path text;
  old_owner text;
  new_owner text;
  old_mgr text;
  new_mgr text;
begin
  if role_name='service_role' or (role_name is null and session_user in ('postgres','supabase_admin','service_role')) then
    if TG_OP='DELETE' then return OLD; end if;
    return NEW;
  end if;
  if TG_OP<>'INSERT' then old_path:=OLD.path; end if;
  if TG_OP<>'DELETE' then new_path:=NEW.path; end if;
  if not (coalesce(old_path,'')='config/admin' or coalesce(new_path,'')='config/admin'
          or coalesce(old_path,'') like 'clubs/%' or coalesce(new_path,'') like 'clubs/%') then
    if TG_OP='DELETE' then return OLD; end if;
    return NEW;
  end if;
  if role_name='authenticated' and email_name ~ '^[a-z0-9_]+@websoccer[.]app$' then
    actor:='u_'||split_part(email_name,'@',1);
  end if;
  if actor is null then raise exception 'Anmeldung erforderlich' using errcode='42501'; end if;
  select data->>'uid' into admin_uid from public.docs where path='config/admin';
  is_admin:=coalesce(actor=admin_uid,false);
  if TG_OP='UPDATE' and (OLD.path is distinct from NEW.path or OLD.col is distinct from NEW.col or OLD.id is distinct from NEW.id) and not is_admin then
    raise exception 'Nur der Admin kann geschützte Einträge verschieben' using errcode='42501';
  end if;
  -- INSERT may be the first stage of a normal UPSERT. The UPDATE trigger
  -- protects the existing record if the conflict actually updates it.
  if TG_OP='INSERT' and exists(select 1 from public.docs where path=NEW.path) then return NEW; end if;
  if old_path='config/admin' or new_path='config/admin' then
    if TG_OP='INSERT' then
      if not is_admin and coalesce(NEW.data->>'uid','') not in ('',actor) then
        raise exception 'Admin kann nur sich selbst eintragen' using errcode='42501';
      end if;
      return NEW;
    elsif TG_OP='DELETE' then
      if not is_admin then raise exception 'Nur der Admin kann den Admin entfernen' using errcode='42501'; end if;
      return OLD;
    else
      if not is_admin and not (coalesce(OLD.data->>'uid','')='' and NEW.data->>'uid'=actor) then
        raise exception 'Nur der Admin kann die Admin-Zuordnung ändern' using errcode='42501';
      end if;
      return NEW;
    end if;
  end if;
  if is_admin then
    if TG_OP='DELETE' then return OLD; end if;
    return NEW;
  end if;
  if TG_OP='DELETE' then raise exception 'Nur der Admin kann Vereine entfernen' using errcode='42501'; end if;
  new_owner:=coalesce(NEW.data->>'owner','');
  new_mgr:=coalesce(NEW.data->>'mgr','');
  if TG_OP='INSERT' then
    if (new_owner='' and new_mgr='') or (new_owner=actor and char_length(btrim(new_mgr)) between 2 and 20) then return NEW; end if;
    raise exception 'Unzulässige Manager-Zuordnung' using errcode='42501';
  end if;
  old_owner:=coalesce(OLD.data->>'owner','');
  old_mgr:=coalesce(OLD.data->>'mgr','');
  if old_owner=new_owner and old_mgr=new_mgr then return NEW; end if;
  -- A free club can be claimed with the manager's initial chosen name.
  if old_owner='' and new_owner=actor and char_length(btrim(new_mgr)) between 2 and 20 then return NEW; end if;
  -- Preserve existing identity instead of aborting unrelated game updates
  -- from a client/bot with a stale snapshot.
  NEW.data:=(NEW.data-'owner'-'mgr')||jsonb_build_object('owner',old_owner,'mgr',old_mgr);
  return NEW;
end;
$guard$;
revoke execute on function public.guard_manager_identity() from public, anon, authenticated;
drop trigger if exists guard_manager_identity on public.docs;
create trigger guard_manager_identity before insert or update or delete on public.docs
for each row execute function public.guard_manager_identity();