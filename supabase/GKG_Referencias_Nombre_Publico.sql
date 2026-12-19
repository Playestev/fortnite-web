-- Ejecuta una vez en Supabase > SQL Editor, después de
-- GKG_Referencias_Usuario_y_Foto.sql. No revela el nombre de autores anteriores.
begin;

do $setup$
begin
  if to_regprocedure('public.gkg_register_named_draw_review(uuid,text,integer,text,text,text,text)') is null
    or to_regprocedure('public.gkg_raffle_reference_safe(integer,text)') is null then
    raise exception 'Instala primero GKG_Referencias_Usuario_y_Foto.sql y sus migraciones anteriores.';
  end if;
end;
$setup$;

alter table public.gkg_shop_references
  alter column public_name set default 'Referencia anónima',
  add column if not exists legacy_name_visible boolean not null default false;

create or replace function public.gkg_reference_username(p_user uuid)
returns text language sql stable set search_path='' as $$
  select choice.handle
  from public.profiles p
  cross join lateral (values (1,btrim(p.ganker_user)),(2,btrim(p.fortnite_user))) as choice(priority,handle)
  where p.id=p_user and nullif(to_jsonb(p)->>'deleted_at','') is null
    and length(choice.handle) between 1 and 80 and choice.handle !~ '[[:cntrl:]]'
    and lower(choice.handle) not in ('cliente de ganker games','usuario de ganker games','referencia anónima','referencia anonima','anonymous review')
    and public.gkg_raffle_reference_safe(5,choice.handle)
  order by choice.priority limit 1
$$;

-- The API uses the authenticated account ID, never an ID sent by the caller.
-- Only already-public reviews by that same author may gain a name. Revoking
-- this choice also clears previously opted-in reviews hidden by a moderator.
create or replace function public.gkg_set_legacy_reference_name(p_user uuid,p_show boolean)
returns jsonb language plpgsql set search_path='' as $$
declare player text; affected bigint;
begin
  if p_show is true then
    player:=public.gkg_reference_username(p_user);
    if player is null then return jsonb_build_object('error','profile'); end if;
    update public.gkg_shop_references r
    set public_name=player,legacy_name_visible=true
    from public.giveaway_entries e
    where e.user_id=p_user and e.id::text=r.source_entry and e.publish_reference is true and r.hidden_at is null
      and (lower(btrim(r.public_name)) in ('cliente de ganker games','usuario de ganker games','referencia anónima','referencia anonima','anonymous review')
        or (r.legacy_name_visible and r.public_name is distinct from player));
  elsif p_show is false then
    update public.gkg_shop_references r
    set public_name='Referencia anónima',legacy_name_visible=false
    from public.giveaway_entries e
    where e.user_id=p_user and e.id::text=r.source_entry and r.legacy_name_visible;
  else
    return jsonb_build_object('error','invalid');
  end if;
  get diagnostics affected=row_count;
  return jsonb_build_object('updated',affected);
end;
$$;

create or replace function public.gkg_register_named_draw_review(
  p_user uuid,p_token text,p_rating int,p_comment text,p_ip text,p_device text,p_jpeg text default null
)
returns text language plpgsql set search_path='' as $$
declare player text; saved text; photo bytea; affected bigint;
begin
  player:=public.gkg_reference_username(p_user);
  if player is null then return 'profile'; end if;
  if p_jpeg is not null then
    if length(p_jpeg) not between 40 and 262144 or length(p_jpeg)%4<>0 or p_jpeg !~ '^[A-Za-z0-9+/]+={0,2}$'
      then return 'photo'; end if;
    photo:=decode(p_jpeg,'base64');
    if octet_length(photo) not between 30 and 196608 or substring(photo from 1 for 2)<>decode('ffd8','hex') or
      substring(photo from octet_length(photo)-1 for 2)<>decode('ffd9','hex') then return 'photo'; end if;
  end if;
  saved:=public.gkg_register_coupon_draw_entry(p_user,p_token,p_rating,p_comment,true,p_ip,p_device);
  if saved is distinct from 'ok' then return saved; end if;
  if public.gkg_raffle_reference_safe(p_rating,p_comment) then
    update public.gkg_shop_references r set public_name=player,reference_jpeg=photo
    from public.giveaway_entries e join public.giveaway_invites i on i.id=e.invite_id
    where i.token=p_token and e.user_id=p_user and r.source_entry=e.id::text and e.publish_reference is true
      and i.used_by=p_user and i.active=false and r.hidden_at is null;
    get diagnostics affected=row_count;
    if affected<>1 then raise exception 'No fue posible vincular la referencia nueva a su autor.'; end if;
  end if;
  return 'ok';
end;
$$;

revoke all on function public.gkg_reference_username(uuid),public.gkg_set_legacy_reference_name(uuid,boolean),
  public.gkg_register_named_draw_review(uuid,text,int,text,text,text,text) from public,anon,authenticated;
grant execute on function public.gkg_reference_username(uuid),public.gkg_set_legacy_reference_name(uuid,boolean),
  public.gkg_register_named_draw_review(uuid,text,int,text,text,text,text),public.gkg_raffle_reference_safe(int,text) to service_role;

notify pgrst,'reload schema';
commit;
