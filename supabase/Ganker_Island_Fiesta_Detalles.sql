-- Actualiza la fiesta sin borrar mochilas, regalos ni el estado de la piñata.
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

create or replace function ganker_island_private.fiesta_response(p_user uuid,p_status text)
returns jsonb language sql volatile security definer set search_path='' as $response$
  select jsonb_build_object(
    'status',p_status,'at',floor(extract(epoch from clock_timestamp())*1000)::bigint,
    'items',coalesce((select jsonb_agg(jsonb_build_object('id',b.id,'kind',b.kind,'style',b.style,'bites',b.bites_left) order by b.acquired_at,b.id)
      from ganker_island_private.fiesta_bag b where b.owner=p_user),'[]'::jsonb),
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
    or p_action not in ('read','stick','gift','tree','hit','candy','give','discard','eat') then
    return jsonb_build_object('status','not_allowed');
  end if;
  select a.* into actor from public.ganker_island_players a where a.user_id=who and a.visit_id=p_visit
    and a.in_room and a.room in ('cabin','stage') and a.last_seen>moment-interval '35 seconds'
    and coalesce(a.activity_at,a.last_seen)>moment-interval '10 minutes';
  if not found then return jsonb_build_object('status','not_here'); end if;
  if actor.room<>'cabin' and p_action not in ('read','eat','give','discard') then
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
  if actor.room<>'cabin' and p_action not in ('eat','give','discard') then
    return jsonb_build_object('status','not_here');
  end if;
  pos_x:=ganker_island_private.pose_coord(actor.motion,0,actor.x);
  pos_y:=ganker_island_private.pose_coord(actor.motion,1,actor.y);

  select f.action_at into last_action from ganker_island_private.fiesta_player f where f.owner=who;
  if last_action>moment-interval '520 milliseconds' then return jsonb_build_object('status','wait'); end if;
  insert into ganker_island_private.fiesta_player(owner,action_at) values(who,moment)
    on conflict (owner) do update set action_at=excluded.action_at;

  if p_action in ('give','discard','eat','hit') then
    select b.* into prop from ganker_island_private.fiesta_bag b where b.owner=who and b.id=p_item;
    if not found then return ganker_island_private.fiesta_response(who,'missing_item'); end if;
  end if;
  if p_action='discard' then
    delete from ganker_island_private.fiesta_bag b where b.owner=who and b.id=prop.id;
    return ganker_island_private.fiesta_response(who,'discarded');
  end if;
  if p_action='eat' then
    if prop.kind not in ('sweet','cane') then return jsonb_build_object('status','not_edible'); end if;
    if prop.bites_left>1 then
      update ganker_island_private.fiesta_bag b set bites_left=prop.bites_left-1 where b.owner=who and b.id=prop.id;
      return ganker_island_private.fiesta_response(who,'bitten');
    end if;
    delete from ganker_island_private.fiesta_bag b where b.owner=who and b.id=prop.id;
    return ganker_island_private.fiesta_response(who,'ate');
  end if;
  if p_action='give' then
    if prop.kind='stick' then return jsonb_build_object('status','not_gift'); end if;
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
  if p_action='stick' then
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
notify pgrst,'reload schema';
commit;
