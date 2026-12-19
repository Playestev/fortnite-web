-- Después de Ganker_Island_Pulido_Posada_2026.sql. Mantiene roles, premios,
-- mochila, chat, funciones del micrófono y guardados existentes.
begin;
do $verify_previous$
begin
  if to_regprocedure('public.ganker_island_photo_named(uuid,uuid,text,text)') is null
    or to_regprocedure('public.ganker_island_empty_bag(uuid,uuid[])') is null then
    raise exception 'Aplica primero Ganker_Island_Pulido_Posada_2026.sql.';
  end if;
end;
$verify_previous$;

create table if not exists ganker_island_private.posada_ticket_counter (
  one boolean primary key check (one),
  last_number smallint not null check (last_number between 0 and 100)
);
create table if not exists ganker_island_private.posada_ticket (
  number smallint primary key check (number between 1 and 100),
  owner uuid not null unique references auth.users(id) on delete cascade,
  handed_at timestamptz not null default clock_timestamp()
);
insert into ganker_island_private.posada_ticket_counter as c(one,last_number)
  select true,coalesce(max(t.number),0) from ganker_island_private.posada_ticket t
  where true
  on conflict(one) do update set last_number=greatest(c.last_number,excluded.last_number);
alter table ganker_island_private.posada_ticket_counter enable row level security;
alter table ganker_island_private.posada_ticket enable row level security;
revoke all on ganker_island_private.posada_ticket,ganker_island_private.posada_ticket_counter from public,anon,authenticated;

alter table public.ganker_island_players
  add column if not exists ticket_number smallint check (ticket_number between 1 and 100);
revoke insert(ticket_number), update(ticket_number) on public.ganker_island_players from public,anon,authenticated;
create or replace function ganker_island_private.project_posada_ticket()
returns trigger language plpgsql security definer set search_path='' as $project_ticket$
begin
  new.ticket_number:=(select t.number from ganker_island_private.posada_ticket t where t.owner=new.user_id);
  return new;
end;
$project_ticket$;
revoke all on function ganker_island_private.project_posada_ticket() from public,anon,authenticated;
drop trigger if exists gkg_project_posada_ticket on public.ganker_island_players;
create trigger gkg_project_posada_ticket before insert or update of visit_id,ticket_number on public.ganker_island_players
  for each row execute function ganker_island_private.project_posada_ticket();

create or replace function public.ganker_island_posada_read(p_visit uuid)
returns jsonb language plpgsql security definer set search_path='' as $read_posada$
declare who uuid:=auth.uid(); result jsonb;
begin
  result:=public.ganker_island_fiesta(p_visit,'read',null,null,null,null);
  if result->>'status' is distinct from 'ok' then return result; end if;
  return result||jsonb_build_object('ticket',(select b.number from ganker_island_private.posada_ticket b where b.owner=who));
end;
$read_posada$;
revoke all on function public.ganker_island_posada_read(uuid) from public,anon,authenticated;
grant execute on function public.ganker_island_posada_read(uuid) to authenticated;

create or replace function public.ganker_island_posada_ticket(p_visit uuid,p_action text,p_target uuid default null)
returns jsonb language plpgsql security definer set search_path='' as $ticket$
declare who uuid:=auth.uid(); a public.ganker_island_players%rowtype; b public.ganker_island_players%rowtype;
  n smallint; px numeric; py numeric; moment timestamptz;
begin
  if who is null or p_visit is null or p_action is null or p_action not in ('claim','give') then
    return jsonb_build_object('status','not_allowed');
  end if;
  if p_action='give' and (p_target is null or p_target=who) then return jsonb_build_object('status','invalid_target'); end if;
  perform pg_advisory_xact_lock(hashtextextended('gkg-posada-2026-ticket-lane',0));
  -- Visits cannot be swapped while their number is being delivered.
  perform 1 from public.ganker_island_players p where p.user_id in (who,p_target) order by p.user_id for update;
  moment:=clock_timestamp();
  select p.* into a from public.ganker_island_players p where p.user_id=who and p.visit_id=p_visit
    and p.in_room and p.room in ('cabin','stage') and p.last_seen>moment-interval '35 seconds'
    and coalesce(p.activity_at,p.last_seen)>moment-interval '10 minutes';
  if not found then return jsonb_build_object('status','not_here'); end if;
  px:=ganker_island_private.pose_coord(a.motion,0,a.x);
  py:=ganker_island_private.pose_coord(a.motion,1,a.y);
  select q.number into n from ganker_island_private.posada_ticket q where q.owner=who;
  if p_action='claim' then
    if a.room<>'stage' or (px-12.49)^2+(py-4.58)^2>1.62 then return jsonb_build_object('status','too_far'); end if;
    if n is not null then return ganker_island_private.fiesta_response(who,'ticket_owned')||jsonb_build_object('ticket',n); end if;
    update ganker_island_private.posada_ticket_counter c set last_number=c.last_number+1
      where c.one and c.last_number<100 returning c.last_number into n;
    if not found then return jsonb_build_object('status','tickets_full'); end if;
    insert into ganker_island_private.posada_ticket(number,owner,handed_at) values(n,who,moment);
    update public.ganker_island_players p set ticket_number=n where p.user_id=who;
    return ganker_island_private.fiesta_response(who,'ticket_taken')||jsonb_build_object('ticket',n);
  end if;
  if n is null then return ganker_island_private.fiesta_response(who,'ticket_missing')||jsonb_build_object('ticket',null); end if;
  select p.* into b from public.ganker_island_players p where p.user_id=p_target and p.in_room and p.room=a.room
    and p.last_seen>moment-interval '25 seconds' and coalesce(p.activity_at,p.last_seen)>moment-interval '10 minutes';
  if not found then return jsonb_build_object('status','invalid_target'); end if;
  if (px-ganker_island_private.pose_coord(b.motion,0,b.x))^2+(py-ganker_island_private.pose_coord(b.motion,1,b.y))^2>3.24 then
    return jsonb_build_object('status','too_far');
  end if;
  if exists(select 1 from ganker_island_private.posada_ticket q where q.owner=p_target) then return jsonb_build_object('status','ticket_target_has'); end if;
  update ganker_island_private.posada_ticket q set owner=p_target,handed_at=moment where q.number=n and q.owner=who;
  update public.ganker_island_players p set ticket_number=case when p.user_id=p_target then n else null end where p.user_id in (who,p_target);
  return ganker_island_private.fiesta_response(who,'ticket_given')||jsonb_build_object('ticket',null);
end;
$ticket$;
revoke all on function public.ganker_island_posada_ticket(uuid,text,uuid) from public,anon,authenticated;
grant execute on function public.ganker_island_posada_ticket(uuid,text,uuid) to authenticated;

alter table ganker_island_private.fiesta_photo drop constraint if exists fiesta_photo_pose_check;
alter table ganker_island_private.fiesta_photo add constraint fiesta_photo_pose_check
  check (pose in ('normal','tongue','hands','cheek','wave','heart','star','highfive','doubleheart','trioBand','trioCheers'));

create or replace function public.ganker_island_photo(p_visit uuid,p_token uuid,p_action text,p_pose text)
returns jsonb language plpgsql security definer set search_path='' as $photo_plus$
declare
  who uuid:=auth.uid(); now_at timestamptz; own_seat smallint;
  actor public.ganker_island_players%rowtype; members jsonb;
  px numeric; py numeric;
begin
  if who is null or p_visit is null or p_token is null or p_action is null or p_action not in ('join','touch','leave')
    or p_pose is null or p_pose not in ('normal','tongue','hands','cheek','wave','heart','star','highfive','doubleheart','trioBand','trioCheers') then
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
  if px>=12.56 or (px-12.43)^2+(py-6.91)^2>2.21 then return jsonb_build_object('status','too_far'); end if;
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
      on p.user_id=b.owner and p.visit_id=b.visit and p.in_room and p.room='stage' where b.expires_at>now_at;
  return jsonb_build_object('status','ok','seat',own_seat,'members',members);
end;
$photo_plus$;
notify pgrst, 'reload schema';
commit;
