-- Ejecuta DESPUÉS de Ganker_Island_Escenario_y_Gestos.sql.
-- En Supabase: Authentication → Users. Copia el User UID de TU cuenta.
-- Cambia sólo la palabra null de creator_id por el UID entre comillas simples.
-- Ejemplo de formato (no es una cuenta real): '00000000-0000-0000-0000-000000000000'
-- Si quieres, añade los UID de los administradores a admin_ids. Sin UID no se otorgan permisos.
-- Esto sólo habilita el escenario de la posada, no otros permisos del sitio.
do $configure_stage_staff$
declare
  creator_id uuid := null;
  admin_ids uuid[] := array[]::uuid[];
  id_one uuid;
begin
  if creator_id is null or not exists(select 1 from auth.users a where a.id=creator_id) then
    raise exception 'Pon en creator_id el UID real de tu cuenta de Supabase Auth.';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('gkg-island-creator-configuration',0));
  if exists(select 1 from ganker_island_private.stage_roles r where r.role='creator' and r.user_id<>creator_id) then
    raise exception 'Ya existe otro creador. No se cambió ningún permiso.';
  end if;
  insert into ganker_island_private.stage_roles(user_id,role) values(creator_id,'creator')
    on conflict(user_id) do update set role='creator';
  foreach id_one in array admin_ids loop
    if id_one is null or not exists (select 1 from auth.users a where a.id=id_one) then
      raise exception 'Un UID de administrador no corresponde a ningún usuario.';
    end if;
    if id_one<>creator_id then
      insert into ganker_island_private.stage_roles(user_id,role) values(id_one,'admin') on conflict(user_id) do nothing;
    end if;
  end loop;
end;
$configure_stage_staff$;
