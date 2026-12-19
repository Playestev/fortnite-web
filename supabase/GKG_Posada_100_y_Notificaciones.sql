-- Ejecutar después de las migraciones de Isla, Cupones, Muro y Notificaciones.
begin;

do $setup$
begin
  if to_regprocedure('public.ganker_island_visit(text,uuid,integer,jsonb,uuid)') is null then
    raise exception 'Instala primero la actualización de Partida Única de Ganker Island.';
  end if;
  if to_regclass('public.profile_notifications') is null or to_regclass('public.profile_follows') is null
    or to_regclass('public.gkg_wall_posts') is null or to_regclass('public.gkg_shop_coupons') is null
    or to_regclass('public.giveaway_winners') is null
    or to_regprocedure('gkg_alerts_private.emit(uuid,text,text,text,jsonb,text)') is null then
    raise exception 'Instala primero las migraciones anteriores de Notificaciones, Muro y Cupones.';
  end if;
end;
$setup$;

-- Maintain any existing access policies, while ensuring the stream cannot
-- expose another profile's rewards or coupons to a browser subscriber.
alter table public.profile_notifications enable row level security;
drop policy if exists gkg_alerts_own_feed on public.profile_notifications;
create policy gkg_alerts_own_feed on public.profile_notifications as restrictive for select to anon,authenticated
  using (profile_id=(select auth.uid()));

create table if not exists ganker_island_private.room_admission (
  room text primary key check (room in ('cabin','stage')),
  epoch bigint not null default 0
);
revoke all on ganker_island_private.room_admission from public,anon,authenticated;
insert into ganker_island_private.room_admission(room) values ('cabin'),('stage') on conflict do nothing;

create index if not exists gkg_island_room_lease_idx on public.ganker_island_players(room,last_seen) where in_room;
create or replace function ganker_island_private.enforce_room_capacity()
returns trigger language plpgsql volatile security definer set search_path='' as $$
declare moment timestamptz:=clock_timestamp(); occupied int;
begin
  if new.in_room is not true then return new; end if;
  if tg_op='UPDATE' then
    if old.in_room and old.room=new.room and old.visit_id is not distinct from new.visit_id
      and ((old.activity_at is null and old.last_seen>moment-interval '45 seconds')
        or (old.activity_at is not null and old.activity_at>moment-interval '10 minutes')) then
      return new;
    end if;
  end if;

  -- Only admissions (including returning leases) serialize. No lock is
  -- taken for a healthy visitor sending movement, chat or a heartbeat.
  update ganker_island_private.room_admission set epoch=epoch+1 where room=new.room;
  if not found then return new; end if;
  moment:=clock_timestamp();
  select count(*) into occupied from (
    select 1 from public.ganker_island_players p
    where p.room=new.room and p.in_room and p.user_id<>new.user_id
      and ((p.activity_at is null and p.last_seen>moment-interval '45 seconds')
        or (p.activity_at is not null and p.activity_at>moment-interval '10 minutes'))
    limit 100
  ) seats;
  if occupied>=100 then raise sqlstate 'PT409' using message='gkg_island_room_full'; end if;
  return new;
end;
$$;
revoke all on function ganker_island_private.enforce_room_capacity() from public,anon,authenticated;
drop trigger if exists gkg_island_capacity_row on public.ganker_island_players;
create trigger gkg_island_capacity_row after insert or update on public.ganker_island_players
  for each row execute function ganker_island_private.enforce_room_capacity();

create index if not exists gkg_alert_following_lookup on public.profile_follows(following_id,follower_id);
create or replace function gkg_alerts_private.followed_post()
returns trigger language plpgsql security definer set search_path='' as $$
declare author_name text;
begin
  if new.expires_at<=clock_timestamp() then return new; end if;
  select left(nullif(btrim(p.ganker_user),''),45) into author_name from public.profiles p
    where p.id=new.author_id and p.deleted_at is null;
  if author_name like '%@%' or author_name like '%://%' then author_name:=null; end if;
  with delivered as (
    insert into gkg_alerts_private.once_keys(recipient,event_key)
    select distinct f.follower_id,'followed_post:'||new.id::text
    from public.profile_follows f join public.profiles p on p.id=f.follower_id
    where f.following_id=new.author_id and f.follower_id<>new.author_id and p.deleted_at is null
    on conflict do nothing returning recipient
  )
  insert into public.profile_notifications(profile_id,notification_type,title,message,action_tab,metadata,is_read,created_at)
  select recipient,'important_update','Nueva publicación en el muro',
    coalesce(author_name,'Una persona que sigues')||' publicó en el Muro.','Perfil',
    jsonb_build_object('gkg_event','wall_following','post_id',new.id,'expires_at',new.expires_at),false,now()
  from delivered;
  return new;
end;
$$;
revoke all on function gkg_alerts_private.followed_post() from public,anon,authenticated;
drop trigger if exists gkg_alert_wall_following on public.gkg_wall_posts;
create trigger gkg_alert_wall_following after insert on public.gkg_wall_posts
  for each row execute function gkg_alerts_private.followed_post();

create or replace function gkg_alerts_private.shop_award()
returns trigger language plpgsql security definer set search_path='' as $$
declare winner jsonb; recipient uuid; source text;
begin
  if tg_table_name='gkg_shop_coupons' then
    if new.archived_at is not null then return new; end if;
    perform gkg_alerts_private.emit(new.owner_id,
      case when new.source_kind='draw' then 'draw_coupon' else 'coupon_received' end,
      case when new.source_kind='draw' then '¡Ganaste un premio!' else 'Recibiste un cupón' end,
      'Tienes un cupón de '||new.amount::text||' paVos en Premios.', '{}'::jsonb, 'coupon:'||new.id::text);
  else
    winner:=to_jsonb(new);
    recipient:=nullif(winner->>'profile_id','')::uuid;
    source:=coalesce(winner->>'month_key','')||':'||coalesce(winner->>'prize_type','');
    -- This runs after gkg_coupon_new_draw. A prize with a coupon has one notice, never two from this migration.
    if recipient is null or exists (select 1 from public.gkg_shop_coupons c
      where c.owner_id=recipient and c.source_kind='draw' and c.source_key=source and c.archived_at is null) then return new; end if;
    perform gkg_alerts_private.emit(recipient,'prize_won','¡Ganaste un premio!',
      'Consulta tu premio en Sorteos.', '{}'::jsonb, 'winner:'||coalesce(winner->>'id',source));
  end if;
  return new;
end;
$$;
revoke all on function gkg_alerts_private.shop_award() from public,anon,authenticated;
drop trigger if exists gkg_alert_coupon_received on public.gkg_shop_coupons;
create trigger gkg_alert_coupon_received after insert on public.gkg_shop_coupons
  for each row execute function gkg_alerts_private.shop_award();
drop trigger if exists zz_gkg_alert_prize_won on public.giveaway_winners;
create trigger zz_gkg_alert_prize_won after insert on public.giveaway_winners
  for each row execute function gkg_alerts_private.shop_award();

create table if not exists public.gkg_site_updates (
  release_key text primary key check (length(btrim(release_key)) between 1 and 90),
  title text not null check (length(btrim(title)) between 1 and 70),
  message text not null check (length(btrim(message)) between 1 and 200),
  page text not null default 'inicio' check (page in ('inicio','perfil','tienda','muro','isla')),
  created_at timestamptz not null default now()
);
alter table public.gkg_site_updates enable row level security;
revoke all on public.gkg_site_updates from public,anon,authenticated,service_role;

create or replace function gkg_alerts_private.site_update()
returns trigger language plpgsql security definer set search_path='' as $$
begin
  insert into public.profile_notifications(profile_id,notification_type,title,message,action_tab,metadata,is_read,created_at)
  select p.id,'important_update',btrim(new.title),btrim(new.message),'Perfil',
    jsonb_build_object('gkg_event','site_update','page',new.page,'release',new.release_key),false,now()
  from public.profiles p where p.deleted_at is null;
  return new;
end;
$$;
revoke all on function gkg_alerts_private.site_update() from public,anon,authenticated;
drop trigger if exists gkg_alert_site_update on public.gkg_site_updates;
create trigger gkg_alert_site_update after insert on public.gkg_site_updates
  for each row execute function gkg_alerts_private.site_update();

do $realtime$
begin
  if exists(select 1 from pg_publication where pubname='supabase_realtime' and not puballtables)
    and exists(select 1 from pg_class where oid='public.profile_notifications'::regclass and relrowsecurity)
    and not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='profile_notifications') then
    alter publication supabase_realtime add table public.profile_notifications;
  end if;
end;
$realtime$;

notify pgrst,'reload schema';
commit;

-- Para anunciar una futura actualización, ejecuta un INSERT nuevo en el Editor SQL.
-- Cambia la clave, el título, el texto y la sección; no hay envío al instalar este archivo.
-- insert into public.gkg_site_updates(release_key,title,message,page)
-- values ('nombre-unico-de-actualizacion','Ganker Island se actualizó','Descubre las novedades de la isla.','isla')
-- on conflict(release_key) do nothing;
