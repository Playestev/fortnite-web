-- Escenario y gestos: permisos del escenario, nuevos platillos y luces de bengala.
-- No vacía mochilas, no reinicia la piñata ni modifica perfiles o notificaciones.
-- No cambia premios, cupones ni notificaciones.
begin;

do $setup$
begin
  if to_regprocedure('public.ganker_island_visit(text,uuid,integer,jsonb,uuid)') is null
    or to_regprocedure('ganker_island_private.pose_coord(jsonb,integer,integer)') is null then
    raise exception 'Aplica primero las actualizaciones de Ganker Island de Partida Única y Emotes.';
  end if;
end;
$setup$;

create table if not exists ganker_island_private.fiesta_bag (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('stick','gift','ornament','sweet','cane')),
  style smallint not null check (style between 0 and 19),
  acquired_at timestamptz not null default clock_timestamp()
);
create index if not exists gkg_fiesta_bag_owner on ganker_island_private.fiesta_bag(owner,acquired_at,id);
alter table ganker_island_private.fiesta_bag
  add column if not exists bites_left smallint not null default 3 check (bites_left between 1 and 3);
alter table ganker_island_private.fiesta_bag drop constraint if exists fiesta_bag_kind_check;
alter table ganker_island_private.fiesta_bag add constraint fiesta_bag_kind_check
  check (kind in ('stick','gift','ornament','sweet','cane','food','ice','mic','sparkler'));
alter table ganker_island_private.fiesta_bag add column if not exists loan_visit uuid;
create unique index if not exists gkg_fiesta_one_stage_mic on ganker_island_private.fiesta_bag(kind) where kind='mic';

create table if not exists ganker_island_private.fiesta_player (
  owner uuid primary key references auth.users(id) on delete cascade,
  action_at timestamptz not null,
  gift_next smallint not null default floor(random()*20)::smallint,
  tree_next smallint not null default floor(random()*20)::smallint
);

create table if not exists ganker_island_private.fiesta_pinata (
  one boolean primary key default true check (one),
  round integer not null default 1,
  hits smallint not null default 0 check (hits between 0 and 9),
  remaining integer not null default 0 check (remaining between 0 and 4095),
  impact_at timestamptz,
  broken_at timestamptz
);
insert into ganker_island_private.fiesta_pinata(one) values (true) on conflict do nothing;

alter table ganker_island_private.fiesta_bag enable row level security;
alter table ganker_island_private.fiesta_player enable row level security;
alter table ganker_island_private.fiesta_pinata enable row level security;
revoke all on ganker_island_private.fiesta_bag,ganker_island_private.fiesta_player,ganker_island_private.fiesta_pinata
  from public,anon,authenticated;

create table if not exists ganker_island_private.fiesta_delivery (
  receiver uuid primary key references auth.users(id) on delete cascade,
  sender uuid not null references auth.users(id) on delete cascade,
  receipt uuid not null,
  item uuid not null references ganker_island_private.fiesta_bag(id) on delete cascade,
  delivered_at timestamptz not null
);
alter table ganker_island_private.fiesta_delivery enable row level security;
revoke all on ganker_island_private.fiesta_delivery from public,anon,authenticated;

create table if not exists ganker_island_private.stage_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('creator','admin'))
);
create unique index if not exists gkg_island_one_creator on ganker_island_private.stage_roles(role) where role='creator';
alter table ganker_island_private.stage_roles enable row level security;
revoke all on ganker_island_private.stage_roles from public,anon,authenticated;

create or replace function ganker_island_private.stage_role(p_user uuid)
returns text language sql volatile security definer set search_path='' as $role$
  select coalesce((select r.role from ganker_island_private.stage_roles r where r.user_id=p_user),'guest')
$role$;
revoke all on function ganker_island_private.stage_role(uuid) from public,anon,authenticated;

create or replace function ganker_island_private.on_performance_deck(p_x numeric,p_y numeric)
returns boolean language sql immutable set search_path='' as $deck$
  select p_x between 1.32 and 12.68 and p_y<=2.80
$deck$;
revoke all on function ganker_island_private.on_performance_deck(numeric,numeric) from public,anon,authenticated;

create or replace function ganker_island_private.enforce_stage_access()
returns trigger language plpgsql security definer set search_path='' as $stage_guard$
begin
  if new.in_room and new.room='stage' and ganker_island_private.on_performance_deck(
    ganker_island_private.pose_coord(new.motion,0,new.x),ganker_island_private.pose_coord(new.motion,1,new.y))
    and ganker_island_private.stage_role(new.user_id)='guest' then
    raise exception 'GKG_STAGE_STAFF' using errcode='42501';
  end if;
  return new;
end;
$stage_guard$;
revoke all on function ganker_island_private.enforce_stage_access() from public,anon,authenticated;
drop trigger if exists gkg_stage_access on public.ganker_island_players;
create trigger gkg_stage_access before insert or update of room,in_room,x,y,motion on public.ganker_island_players
  for each row execute function ganker_island_private.enforce_stage_access();

create or replace function public.ganker_island_stage_admin(p_visit uuid,p_target uuid,p_grant boolean)
returns jsonb language plpgsql security definer set search_path='' as $stage_admin$
declare who uuid:=auth.uid(); current_room text;
begin
  if who is null or p_visit is null or p_target is null or p_target=who or p_grant is null
    or ganker_island_private.stage_role(who)<>'creator' then return jsonb_build_object('status','not_allowed'); end if;
  select a.room into current_room from public.ganker_island_players a where a.user_id=who and a.visit_id=p_visit
    and a.in_room and a.last_seen>clock_timestamp()-interval '35 seconds';
  if not found then return jsonb_build_object('status','not_allowed'); end if;
  -- Serialize revocation with updates of the same player's position.
  perform 1 from public.ganker_island_players a where a.user_id=p_target and a.in_room and a.room=current_room
    and a.last_seen>clock_timestamp()-interval '35 seconds' for update;
  if not found then return jsonb_build_object('status','not_here'); end if;
  if p_grant then
    insert into ganker_island_private.stage_roles(user_id,role) values(p_target,'admin') on conflict(user_id) do nothing;
  else
    delete from ganker_island_private.stage_roles r where r.user_id=p_target and r.role='admin';
    update public.ganker_island_players a set x=7,y=3,motion=jsonb_build_array(750,348,0,0,0,0,'',0)
      where a.user_id=p_target and a.room='stage' and a.in_room and ganker_island_private.on_performance_deck(
        ganker_island_private.pose_coord(a.motion,0,a.x),ganker_island_private.pose_coord(a.motion,1,a.y));
  end if;
  return jsonb_build_object('status','ok','role',ganker_island_private.stage_role(p_target));
end;
$stage_admin$;
revoke all on function public.ganker_island_stage_admin(uuid,uuid,boolean) from public,anon,authenticated;
grant execute on function public.ganker_island_stage_admin(uuid,uuid,boolean) to authenticated;

create or replace function ganker_island_private.fiesta_active_mic(p_owner uuid,p_loan uuid)
returns boolean language sql volatile security definer set search_path='' as $mic$
  select exists(select 1 from public.ganker_island_players a where a.user_id=p_owner and a.visit_id=p_loan
    and a.room='stage' and a.in_room and a.last_seen>clock_timestamp()-interval '35 seconds'
    and ganker_island_private.stage_role(a.user_id)<>'guest'
    and coalesce(a.activity_at,a.last_seen)>clock_timestamp()-interval '10 minutes')
$mic$;
revoke all on function ganker_island_private.fiesta_active_mic(uuid,uuid) from public,anon,authenticated;

create or replace function ganker_island_private.fiesta_response(p_user uuid,p_status text)
returns jsonb language sql volatile security definer set search_path='' as $response$
  select jsonb_build_object(
    'status',p_status,'at',floor(extract(epoch from clock_timestamp())*1000)::bigint,
    'stageRole',ganker_island_private.stage_role(p_user),
    'items',coalesce((select jsonb_agg(jsonb_build_object('id',b.id,'kind',b.kind,'style',b.style,'bites',b.bites_left) order by b.acquired_at,b.id)
      from ganker_island_private.fiesta_bag b where b.owner=p_user
      and (b.kind<>'mic' or ganker_island_private.fiesta_active_mic(b.owner,b.loan_visit))),'[]'::jsonb),
    'micOnStand',not exists(select 1 from ganker_island_private.fiesta_bag b where b.kind='mic'
      and ganker_island_private.fiesta_active_mic(b.owner,b.loan_visit)),
    'delivery',(select jsonb_build_object('id',d.receipt,'item',d.item,'from',d.sender,
      'at',floor(extract(epoch from d.delivered_at)*1000)::bigint)
      from ganker_island_private.fiesta_delivery d join ganker_island_private.fiesta_bag b
        on b.id=d.item and b.owner=p_user where d.receiver=p_user and d.delivered_at>clock_timestamp()-interval '30 seconds'),
    'pinata',jsonb_build_object('round',p.round,'hits',p.hits,'remaining',p.remaining,
      'impact',coalesce(floor(extract(epoch from p.impact_at)*1000)::bigint,0),
      'broken',coalesce(floor(extract(epoch from p.broken_at)*1000)::bigint,0)))
  from ganker_island_private.fiesta_pinata p where p.one
$response$;
revoke all on function ganker_island_private.fiesta_response(uuid,text) from public,anon,authenticated;

create or replace function public.ganker_island_fiesta(
  p_visit uuid,p_action text default 'read',p_item uuid default null,p_to uuid default null,
  p_drop integer default null,p_round integer default null
)
returns jsonb language plpgsql security definer set search_path='' as $fiesta$
declare
  who uuid:=auth.uid();
  moment timestamptz:=clock_timestamp();
  actor public.ganker_island_players%rowtype;
  friend public.ganker_island_players%rowtype;
  prop ganker_island_private.fiesta_bag%rowtype;
  scene ganker_island_private.fiesta_pinata%rowtype;
  last_action timestamptz; lock_a bigint; lock_b bigint;
  pos_x numeric; pos_y numeric; item_x numeric; item_y numeric;
  item_kind text; variant smallint; mask_bit integer; new_hits smallint;
  drop_x numeric[]:=array[11.03,11.30,11.79,12.42,12.88,13.45,13.40,12.95,12.43,11.86,11.28,10.83];
  drop_y numeric[]:=array[2.16,1.54,1.22,1.07,1.41,1.80,2.43,2.76,3.00,3.31,3.26,2.79];
begin
  if who is null or p_visit is null or p_action is null
    or p_action not in ('read','stick','gift','tree','hit','candy','give','discard','eat','serve','ice','mic','return_mic','sparkler') then
    return jsonb_build_object('status','not_allowed');
  end if;
  select a.* into actor from public.ganker_island_players a where a.user_id=who and a.visit_id=p_visit
    and a.in_room and a.room in ('cabin','stage') and a.last_seen>moment-interval '35 seconds'
    and coalesce(a.activity_at,a.last_seen)>moment-interval '10 minutes';
  if not found then return jsonb_build_object('status','not_here'); end if;
  if (actor.room<>'cabin' and p_action not in ('read','eat','give','discard','serve','ice','mic','return_mic'))
    or (actor.room<>'stage' and p_action in ('serve','ice','mic','return_mic')) then
    return jsonb_build_object('status','not_here');
  end if;
  if p_action='read' then return ganker_island_private.fiesta_response(who,'ok'); end if;

  if p_action='give' and (p_to is null or p_to=who) then return jsonb_build_object('status','invalid_target'); end if;
  -- Acquire all bag locks in the same order. Two gifts in opposite directions
  -- cannot race each other, duplicate a slot or push a bag past capacity.
  lock_a:=hashtextextended('gkg-fiesta-bag:'||who::text,0);
  lock_b:=lock_a;
  if p_action='give' then lock_b:=hashtextextended('gkg-fiesta-bag:'||p_to::text,0); end if;
  perform pg_advisory_xact_lock(least(lock_a,lock_b));
  if lock_a<>lock_b then perform pg_advisory_xact_lock(greatest(lock_a,lock_b)); end if;

  moment:=clock_timestamp();
  select a.* into actor from public.ganker_island_players a where a.user_id=who and a.visit_id=p_visit
    and a.in_room and a.room in ('cabin','stage') and a.last_seen>moment-interval '35 seconds'
    and coalesce(a.activity_at,a.last_seen)>moment-interval '10 minutes';
  if not found then return jsonb_build_object('status','not_here'); end if;
  if (actor.room<>'cabin' and p_action not in ('eat','give','discard','serve','ice','mic','return_mic'))
    or (actor.room<>'stage' and p_action in ('serve','ice','mic','return_mic')) then
    return jsonb_build_object('status','not_here');
  end if;
  pos_x:=ganker_island_private.pose_coord(actor.motion,0,actor.x);
  pos_y:=ganker_island_private.pose_coord(actor.motion,1,actor.y);

  select f.action_at into last_action from ganker_island_private.fiesta_player f where f.owner=who;
  if last_action>moment-interval '520 milliseconds' then return jsonb_build_object('status','wait'); end if;
  insert into ganker_island_private.fiesta_player(owner,action_at) values(who,moment)
    on conflict (owner) do update set action_at=excluded.action_at;

  if p_action in ('mic','return_mic') then
    if ganker_island_private.stage_role(who)='guest' then return jsonb_build_object('status','stage_staff'); end if;
    if (pos_x-7.0)^2+(pos_y-1.83)^2>1.32 then return jsonb_build_object('status','too_far'); end if;
    perform pg_advisory_xact_lock(hashtextextended('gkg-fiesta-stage-mic',0));
    if p_action='return_mic' then
      delete from ganker_island_private.fiesta_bag b where b.kind='mic' and b.owner=who and b.loan_visit=p_visit;
      if not found then return ganker_island_private.fiesta_response(who,'missing_item'); end if;
      return ganker_island_private.fiesta_response(who,'mic_returned');
    end if;
    delete from ganker_island_private.fiesta_bag b where b.kind='mic'
      and not ganker_island_private.fiesta_active_mic(b.owner,b.loan_visit);
    if exists(select 1 from ganker_island_private.fiesta_bag b where b.kind='mic') then
      return ganker_island_private.fiesta_response(who,'mic_busy');
    end if;
    if (select count(*) from ganker_island_private.fiesta_bag b where b.owner=who)>=24 then return jsonb_build_object('status','full'); end if;
    insert into ganker_island_private.fiesta_bag(owner,kind,style,loan_visit) values(who,'mic',0,p_visit);
    return ganker_island_private.fiesta_response(who,'picked');
  end if;

  if p_action in ('give','discard','eat','hit') then
    select b.* into prop from ganker_island_private.fiesta_bag b where b.owner=who and b.id=p_item;
    if not found then return ganker_island_private.fiesta_response(who,'missing_item'); end if;
  end if;
  if p_action='discard' then
    delete from ganker_island_private.fiesta_bag b where b.owner=who and b.id=prop.id;
    return ganker_island_private.fiesta_response(who,'discarded');
  end if;
  if p_action='eat' then
    if prop.kind not in ('sweet','cane','food','ice') then return jsonb_build_object('status','not_edible'); end if;
    if prop.bites_left>1 then
      update ganker_island_private.fiesta_bag b set bites_left=prop.bites_left-1 where b.owner=who and b.id=prop.id;
      return ganker_island_private.fiesta_response(who,'bitten');
    end if;
    delete from ganker_island_private.fiesta_bag b where b.owner=who and b.id=prop.id;
    return ganker_island_private.fiesta_response(who,'ate');
  end if;
  if p_action='give' then
    if prop.kind in ('stick','mic') then return jsonb_build_object('status','not_gift'); end if;
    select a.* into friend from public.ganker_island_players a where a.user_id=p_to
      and a.in_room and a.room=actor.room and a.last_seen>moment-interval '25 seconds'
      and coalesce(a.activity_at,a.last_seen)>moment-interval '10 minutes';
    if not found then return jsonb_build_object('status','invalid_target'); end if;
    item_x:=ganker_island_private.pose_coord(friend.motion,0,friend.x);
    item_y:=ganker_island_private.pose_coord(friend.motion,1,friend.y);
    if (pos_x-item_x)^2+(pos_y-item_y)^2>3.42 then return jsonb_build_object('status','too_far'); end if;
    if (select count(*) from ganker_island_private.fiesta_bag b where b.owner=p_to)>=24 then
      return jsonb_build_object('status','target_full');
    end if;
    update ganker_island_private.fiesta_bag b set owner=p_to,acquired_at=moment where b.owner=who and b.id=prop.id;
    if not found then return ganker_island_private.fiesta_response(who,'missing_item'); end if;
    insert into ganker_island_private.fiesta_delivery(receiver,sender,receipt,item,delivered_at)
      values(p_to,who,gen_random_uuid(),prop.id,moment)
      on conflict (receiver) do update set sender=excluded.sender,receipt=excluded.receipt,item=excluded.item,delivered_at=excluded.delivered_at;
    return ganker_island_private.fiesta_response(who,'given');
  end if;
  if p_action='hit' then
    if prop.kind<>'stick' then return jsonb_build_object('status','needs_stick'); end if;
    if (pos_x-12.22)^2+(pos_y-2.34)^2>2.60 then return jsonb_build_object('status','too_far'); end if;
    select p.* into scene from ganker_island_private.fiesta_pinata p where p.one for update;
    moment:=clock_timestamp();
    if scene.broken_at is not null and scene.broken_at+interval '20 seconds'>moment then
      return ganker_island_private.fiesta_response(who,'already_broken');
    end if;
    if scene.broken_at is not null then scene.round:=scene.round+1; scene.hits:=0; end if;
    new_hits:=scene.hits+1;
    if new_hits=9 then
      update ganker_island_private.fiesta_pinata set round=scene.round,hits=new_hits,remaining=4095,impact_at=moment,broken_at=moment where one;
      return ganker_island_private.fiesta_response(who,'broke');
    end if;
    update ganker_island_private.fiesta_pinata set round=scene.round,hits=new_hits,remaining=0,impact_at=moment,broken_at=null where one;
    return ganker_island_private.fiesta_response(who,'hit');
  end if;

  if (select count(*) from ganker_island_private.fiesta_bag b where b.owner=who)>=24 then
    return jsonb_build_object('status','full');
  end if;
  if p_action='serve' then
    if least((pos_x-1.52)^2+(pos_y-5.20)^2,(pos_x-1.52)^2+(pos_y-6.36)^2,(pos_x-1.52)^2+(pos_y-7.52)^2)>2.15 then
      return jsonb_build_object('status','too_far');
    end if;
    if p_drop is null or p_drop not between 0 and 7 then return jsonb_build_object('status','invalid_food'); end if;
    item_kind:='food'; variant:=p_drop;
  elsif p_action='ice' then
    if (pos_x-1.05)^2+(pos_y-3.57)^2>1.91 then return jsonb_build_object('status','too_far'); end if;
    item_kind:='ice'; variant:=floor(random()*20)::smallint;
  elsif p_action='sparkler' then
    if (pos_x-.96)^2+(pos_y-4.55)^2>2.16 then return jsonb_build_object('status','too_far'); end if;
    item_kind:='sparkler'; variant:=0;
  elsif p_action='stick' then
    if (pos_x-12.92)^2+(pos_y-3.40)^2>2.32 then return jsonb_build_object('status','too_far'); end if;
    item_kind:='stick';variant:=0;
  elsif p_action='gift' then
    if least((pos_x-12.58)^2+(pos_y-6.43)^2,(pos_x-12.32)^2+(pos_y-7.90)^2)>5.15 then
      return jsonb_build_object('status','too_far');
    end if;
    item_kind:='gift';
    select f.gift_next into variant from ganker_island_private.fiesta_player f where f.owner=who;
    update ganker_island_private.fiesta_player set gift_next=(variant+1)%20 where owner=who;
  elsif p_action='tree' then
    if (pos_x-7)^2+(pos_y-4.50)^2>5.75 then return jsonb_build_object('status','too_far'); end if;
    select f.tree_next into variant from ganker_island_private.fiesta_player f where f.owner=who;
    update ganker_island_private.fiesta_player set tree_next=(variant+1)%20 where owner=who;
    if variant<6 then item_kind:='ornament'; elsif variant<12 then item_kind:='cane'; else item_kind:='sweet'; end if;
  elsif p_action='candy' then
    if p_round is null or p_drop is null or p_drop not between 0 and 11 then return jsonb_build_object('status','invalid_drop'); end if;
    if (pos_x-drop_x[p_drop+1])^2+(pos_y-drop_y[p_drop+1])^2>1.17 then return jsonb_build_object('status','too_far'); end if;
    mask_bit:=1<<p_drop;
    select p.* into scene from ganker_island_private.fiesta_pinata p where p.one for update;
    moment:=clock_timestamp();
    if scene.round<>p_round or scene.broken_at is null or scene.broken_at+interval '20 seconds'<=moment
      or scene.broken_at+interval '650 milliseconds'>moment or (scene.remaining & mask_bit)=0 then
      return ganker_island_private.fiesta_response(who,'already_taken');
    end if;
    variant:=6+((scene.round+3*p_drop)%14);
    if variant<12 then item_kind:='cane'; else item_kind:='sweet'; end if;
    update ganker_island_private.fiesta_pinata set remaining=remaining-mask_bit where one;
  end if;
  insert into ganker_island_private.fiesta_bag(owner,kind,style) values(who,item_kind,variant);
  return ganker_island_private.fiesta_response(who,'picked');
end;
$fiesta$;

revoke all on function public.ganker_island_fiesta(uuid,text,uuid,uuid,integer,integer) from public,anon,authenticated;
grant execute on function public.ganker_island_fiesta(uuid,text,uuid,uuid,integer,integer) to authenticated;

-- A three-place lease, separate from the inventory and the room limit. Only
-- avatar appearances enter the preview; the image is rendered on the device.
create table if not exists ganker_island_private.fiesta_photo (
  seat smallint primary key check (seat between 1 and 3),
  owner uuid not null unique references auth.users(id) on delete cascade,
  visit uuid not null,
  token uuid not null,
  expires_at timestamptz not null
);
alter table ganker_island_private.fiesta_photo drop constraint if exists fiesta_photo_seat_check;
alter table ganker_island_private.fiesta_photo add constraint fiesta_photo_seat_check check (seat between 1 and 3);
alter table ganker_island_private.fiesta_photo add column if not exists pose text not null default 'normal'
  check (pose in ('normal','tongue','hands','cheek'));
alter table ganker_island_private.fiesta_photo enable row level security;
revoke all on ganker_island_private.fiesta_photo from public,anon,authenticated;

create or replace function public.ganker_island_photo(p_visit uuid,p_token uuid,p_action text,p_pose text)
returns jsonb language plpgsql security definer set search_path='' as $photo$
declare
  who uuid:=auth.uid(); now_at timestamptz; own_seat smallint;
  actor public.ganker_island_players%rowtype; members jsonb;
  px numeric; py numeric;
begin
  if who is null or p_visit is null or p_token is null or p_action is null or p_action not in ('join','touch','leave')
    or p_pose is null or p_pose not in ('normal','tongue','hands','cheek') then
    return jsonb_build_object('status','not_allowed');
  end if;
  perform pg_advisory_xact_lock(hashtextextended('gkg-fiesta-photo-capacity',0));
  now_at:=clock_timestamp();
  if p_action='leave' then
    delete from ganker_island_private.fiesta_photo b where b.owner=who and b.visit=p_visit and b.token=p_token;
    return jsonb_build_object('status','left');
  end if;
  delete from ganker_island_private.fiesta_photo b where b.expires_at<=now_at or not exists (
    select 1 from public.ganker_island_players p where p.user_id=b.owner and p.visit_id=b.visit
      and p.in_room and p.room='stage' and p.last_seen>now_at-interval '35 seconds'
  );
  select p.* into actor from public.ganker_island_players p where p.user_id=who and p.visit_id=p_visit
    and p.in_room and p.room='stage' and p.last_seen>now_at-interval '35 seconds'
    and coalesce(p.activity_at,p.last_seen)>now_at-interval '10 minutes';
  if not found then return jsonb_build_object('status','not_here'); end if;
  px:=ganker_island_private.pose_coord(actor.motion,0,actor.x);
  py:=ganker_island_private.pose_coord(actor.motion,1,actor.y);
  if px>=12.56 or (px-12.43)^2+(py-6.91)^2>2.21 then
    return jsonb_build_object('status','too_far');
  end if;
  if p_action='join' then
    select b.seat into own_seat from ganker_island_private.fiesta_photo b where b.owner=who and b.visit=p_visit;
    if found then
      update ganker_island_private.fiesta_photo b set token=p_token,pose=p_pose,expires_at=now_at+interval '18 seconds'
        where b.owner=who and b.visit=p_visit and b.seat=own_seat;
    else
      select s.slot into own_seat from (values(1::smallint),(2::smallint),(3::smallint)) s(slot)
        where not exists(select 1 from ganker_island_private.fiesta_photo b where b.seat=s.slot)
        order by s.slot limit 1;
      if not found then return jsonb_build_object('status','photo_full'); end if;
      insert into ganker_island_private.fiesta_photo(seat,owner,visit,token,pose,expires_at)
        values(own_seat,who,p_visit,p_token,p_pose,now_at+interval '18 seconds');
    end if;
  else
    update ganker_island_private.fiesta_photo b set expires_at=now_at+interval '18 seconds',pose=p_pose
      where b.owner=who and b.visit=p_visit and b.token=p_token returning b.seat into own_seat;
    if not found then return jsonb_build_object('status','photo_expired'); end if;
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('seat',b.seat,'look',p.look,'self',b.owner=who,'pose',b.pose) order by b.seat),'[]'::jsonb)
    into members from ganker_island_private.fiesta_photo b join public.ganker_island_players p
      on p.user_id=b.owner and p.visit_id=b.visit and p.in_room and p.room='stage'
      where b.expires_at>now_at;
  return jsonb_build_object('status','ok','seat',own_seat,'members',members);
end;
$photo$;
revoke all on function public.ganker_island_photo(uuid,uuid,text,text) from public,anon,authenticated;
grant execute on function public.ganker_island_photo(uuid,uuid,text,text) to authenticated;
create or replace function public.ganker_island_photo(p_visit uuid,p_token uuid,p_action text default 'touch')
returns jsonb language sql volatile security definer set search_path='' as $old_photo$
  select public.ganker_island_photo(p_visit,p_token,p_action,'normal')
$old_photo$;
revoke all on function public.ganker_island_photo(uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.ganker_island_photo(uuid,uuid,text) to authenticated;
notify pgrst,'reload schema';
commit;
