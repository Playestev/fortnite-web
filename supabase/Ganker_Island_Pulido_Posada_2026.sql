-- Ejecuta después de Ganker_Island_Escenario_y_Gestos.sql. No modifica roles,
-- premios, cupones ni mochilas existentes durante la instalación.
begin;
do $verify_base$
begin
  if to_regprocedure('ganker_island_private.fiesta_response(uuid,text)') is null
    or to_regprocedure('public.ganker_island_photo(uuid,uuid,text,text)') is null
    or to_regprocedure('public.ganker_island_send_chat(text,text)') is null then
    raise exception 'Aplica primero Ganker_Island_Escenario_y_Gestos.sql.';
  end if;
end;
$verify_base$;

create table if not exists ganker_island_private.closet (
  owner uuid primary key references auth.users(id) on delete cascade,
  active_look jsonb check (active_look is null or (jsonb_typeof(active_look)='object' and octet_length(active_look::text)<=4096)),
  outfits jsonb not null default '[null,null,null,null,null]'::jsonb,
  legacy_imported boolean not null default false,
  check (case when jsonb_typeof(outfits)='array' then jsonb_array_length(outfits)=5 and octet_length(outfits::text)<=21500 else false end)
);
alter table ganker_island_private.closet enable row level security;
revoke all on ganker_island_private.closet from public,anon,authenticated;

create or replace function ganker_island_private.valid_closet_look(p_look jsonb,p_empty boolean)
returns boolean language sql immutable set search_path='' as $look$
  select coalesce(jsonb_typeof(p_look)='object' and octet_length(p_look::text)<=4096
    and (p_look->'body' in ('1'::jsonb,'2'::jsonb) or p_empty and p_look->'body'='0'::jsonb),false)
$look$;
revoke all on function ganker_island_private.valid_closet_look(jsonb,boolean) from public,anon,authenticated;

create or replace function public.ganker_island_closet(
  p_action text default 'read',p_look jsonb default null,p_slot integer default null,p_outfits jsonb default null
)
returns jsonb language plpgsql security definer set search_path='' as $closet$
declare who uuid:=auth.uid(); saved ganker_island_private.closet%rowtype; legacy jsonb;
  entries jsonb:='[null,null,null,null,null]'::jsonb; candidate jsonb;
  response text:='ok'; slot integer; legacy_slot integer;
begin
  if who is null or p_action is null or p_action not in ('read','seed','equip','save','remove') then
    return jsonb_build_object('status','not_allowed');
  end if;
  if p_action='read' then
    select c.* into saved from ganker_island_private.closet c where c.owner=who;
    if saved.active_look is null then
      select p.look into legacy from public.ganker_island_players p where p.user_id=who;
      if not ganker_island_private.valid_closet_look(legacy,false) then legacy:=null; end if;
    end if;
    return jsonb_build_object('status','ok','look',saved.active_look,'legacyLook',legacy,'outfits',coalesce(saved.outfits,entries),'imported',coalesce(saved.legacy_imported,false));
  end if;
  if p_action in ('equip','save','remove') and not ganker_island_private.valid_closet_look(p_look,p_action='equip') then
    return jsonb_build_object('status','invalid');
  end if;
  insert into ganker_island_private.closet(owner) values(who) on conflict(owner) do nothing;
  select c.* into saved from ganker_island_private.closet c where c.owner=who for update;
  if p_action='equip' then
    saved.active_look:=p_look;
  elsif p_action='seed' then
    if saved.active_look is null and ganker_island_private.valid_closet_look(p_look,false) then saved.active_look:=p_look; end if;
    if not saved.legacy_imported and jsonb_typeof(p_outfits)='array' and octet_length(p_outfits::text)<=21500 then
      for legacy_slot in 0..4 loop
        candidate:=p_outfits->legacy_slot;
        if not ganker_island_private.valid_closet_look(candidate,false) then continue; end if;
        saved.legacy_imported:=true;
        if exists(select 1 from jsonb_array_elements(saved.outfits) a(item) where a.item=candidate) then continue; end if;
        select g.i into slot from generate_series(0,4) g(i) where saved.outfits->g.i='null'::jsonb order by (g.i=legacy_slot) desc,g.i limit 1;
        if slot is not null then saved.outfits:=jsonb_set(saved.outfits,array[slot::text],candidate,false); end if;
      end loop;
      slot:=null;
    end if;
  elsif p_action='save' then
    select g.i into slot from generate_series(0,4) g(i) where saved.outfits->g.i='null'::jsonb order by g.i limit 1;
    if slot is null then response:='full';
    else saved.outfits:=jsonb_set(saved.outfits,array[slot::text],p_look,false); end if;
  elsif p_action='remove' then
    if p_slot is null or p_slot not between 0 and 4 or saved.outfits->p_slot is distinct from p_look then response:='changed';
    else
      saved.legacy_imported:=true;slot:=p_slot;
      saved.outfits:=jsonb_set(saved.outfits,array[slot::text],'null'::jsonb,false);
    end if;
  end if;
  update ganker_island_private.closet c set active_look=saved.active_look,outfits=saved.outfits,legacy_imported=saved.legacy_imported where c.owner=who;
  return jsonb_build_object('status',response,'look',saved.active_look,'outfits',saved.outfits,'slot',slot,'imported',saved.legacy_imported);
end;
$closet$;
revoke all on function public.ganker_island_closet(text,jsonb,integer,jsonb) from public,anon,authenticated;
grant execute on function public.ganker_island_closet(text,jsonb,integer,jsonb) to authenticated;

-- Return the same three leased avatars, with their already-public room names.
create or replace function public.ganker_island_photo_named(p_visit uuid,p_token uuid,p_action text,p_pose text)
returns jsonb language plpgsql security definer set search_path='' as $photo_names$
declare result jsonb; named jsonb;
begin
  result:=public.ganker_island_photo(p_visit,p_token,p_action,p_pose);
  if result->>'status' is distinct from 'ok' then return result; end if;
  select coalesce(jsonb_agg(m.member||jsonb_build_object('nickname',left(p.nickname,40)) order by m.ord),'[]'::jsonb)
    into named from jsonb_array_elements(result->'members') with ordinality m(member,ord)
    join ganker_island_private.fiesta_photo b on b.seat=(m.member->>'seat')::smallint
    join public.ganker_island_players p on p.user_id=b.owner and p.visit_id=b.visit and p.in_room and p.room='stage';
  return jsonb_set(result,'{members}',named,false);
end;
$photo_names$;
revoke all on function public.ganker_island_photo_named(uuid,uuid,text,text) from public,anon,authenticated;
grant execute on function public.ganker_island_photo_named(uuid,uuid,text,text) to authenticated;

-- A name color is cosmetic. Always call the existing moderated chat RPC to
-- validate, rate-limit, and publish the actual message with its existing nonce.
create or replace function public.ganker_island_send_colored_chat(p_message text,p_room text,p_color text)
returns jsonb language plpgsql security definer set search_path='' as $chat_color$
declare who uuid:=auth.uid(); shade text;
begin
  if who is not null and p_room in ('cabin','stage') then
    shade:=case when p_color in ('green','gold','aqua','pink','lilac','white') then p_color else 'green' end;
    update public.ganker_island_players p set look=jsonb_set(p.look,'{cn}',to_jsonb(shade),true)
      where p.user_id=who and p.room=p_room and p.in_room
        and p.last_seen>clock_timestamp()-interval '35 seconds'
        and (p.look->>'cn') is distinct from shade
        and octet_length(jsonb_set(p.look,'{cn}',to_jsonb(shade),true)::text)<=256;
  end if;
  return public.ganker_island_send_chat(p_message,p_room);
end;
$chat_color$;
revoke all on function public.ganker_island_send_colored_chat(text,text,text) from public,anon,authenticated;
grant execute on function public.ganker_island_send_colored_chat(text,text,text) to authenticated;

-- Confirm the exact IDs seen by this player before emptying their own bag.
-- Same lock as deliveries; new or transferred items invalidate confirmation.
create or replace function public.ganker_island_empty_bag(p_visit uuid,p_expected uuid[])
returns jsonb language plpgsql security definer set search_path='' as $empty_bag$
declare who uuid:=auth.uid(); mine uuid[]; requested uuid[];
begin
  if who is null or p_visit is null or p_expected is null or cardinality(p_expected)<1 or cardinality(p_expected)>24 then
    return jsonb_build_object('status','not_allowed');
  end if;
  perform pg_advisory_xact_lock(hashtextextended('gkg-fiesta-bag:'||who::text,0));
  if not exists(select 1 from public.ganker_island_players p where p.user_id=who and p.visit_id=p_visit and p.in_room
    and p.room in ('cabin','stage') and p.last_seen>clock_timestamp()-interval '35 seconds'
    and coalesce(p.activity_at,p.last_seen)>clock_timestamp()-interval '10 minutes') then return jsonb_build_object('status','not_here'); end if;
  select coalesce(array_agg(b.id order by b.id),'{}'::uuid[]) into mine from ganker_island_private.fiesta_bag b
    where b.owner=who and (b.kind<>'mic' or ganker_island_private.fiesta_active_mic(b.owner,b.loan_visit));
  select array_agg(i.item order by i.item) into requested from unnest(p_expected) i(item);
  if mine is distinct from requested then return ganker_island_private.fiesta_response(who,'bag_changed'); end if;
  if exists(select 1 from ganker_island_private.fiesta_bag b where b.owner=who and b.kind='mic' and b.id=any(mine)) then
    perform pg_advisory_xact_lock(hashtextextended('gkg-fiesta-stage-mic',0));
  end if;
  delete from ganker_island_private.fiesta_bag b where b.owner=who and b.id=any(mine);
  return ganker_island_private.fiesta_response(who,'emptied');
end;
$empty_bag$;
revoke all on function public.ganker_island_empty_bag(uuid,uuid[]) from public,anon,authenticated;
grant execute on function public.ganker_island_empty_bag(uuid,uuid[]) to authenticated;

notify pgrst, 'reload schema';
commit;
