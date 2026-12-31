-- CIRCUITOLEVEX · Esquema, seguridad y lógica de servidor
--
-- Principio de seguridad: el visitante (rol anon) NO tiene permiso sobre ninguna
-- tabla con datos de gestión. Solo puede llamar a las funciones públicas del
-- apartado 6, que devuelven exclusivamente los campos que un jugador puede ver.

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

-- ───────────────────────── 1. Tipos y utilidades ─────────────────────────

create type public.category as enum (
  'masculino_bronce', 'masculino_plata', 'masculino_oro', 'masculino_diamante',
  'femenino_plata', 'femenino_oro', 'femenino_diamante'
);
create type public.tournament_status as enum ('proximamente', 'abierta', 'completo', 'finalizado');
create type public.price_type as enum ('pareja', 'jugador');
create type public.payment_status as enum ('pendiente', 'pagada');
create type public.registration_status as enum ('activa', 'cancelada');
create type public.order_mode as enum ('puntos', 'manual');
create type public.bracket_format as enum ('eliminatoria', 'grupos_eliminatoria', 'grupos');
create type public.movement_type as enum ('ingreso', 'gasto');

-- Normaliza un nombre para detectar duplicados (tildes, mayúsculas y espacios).
create function private.norm(t text) returns text
language sql immutable parallel safe set search_path = '' as $$
  select btrim(regexp_replace(
    translate(lower(coalesce(t, '')), 'áàäâãéèëêíìïîóòöôõúùüûñç·''’.-', 'aaaaaeeeeiiiiooooouuuunc     '),
    '\s+', ' ', 'g'))
$$;

create function private.clean(t text) returns text
language sql immutable parallel safe set search_path = '' as $$
  select btrim(regexp_replace(coalesce(t, ''), '\s+', ' ', 'g'))
$$;

create function private.today() returns date
language sql stable set search_path = '' as $$
  select (now() at time zone 'Europe/Madrid')::date
$$;

-- ───────────────────────── 2. Administradores ─────────────────────────

create table private.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- Es admin quien figura en la tabla Y conserva la sesión abierta: al cerrar
-- sesión el acceso se corta al momento, aunque el token no haya caducado.
create function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from private.admins a
    join auth.sessions s on s.user_id = a.user_id
    where a.user_id = auth.uid()
      and s.id::text = auth.jwt() ->> 'session_id'
  )
$$;

create function private.assert_admin() returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_admin() then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
end $$;

-- Da permisos de administración a un usuario ya creado. No es accesible desde la web:
-- solo se ejecuta desde el editor SQL o con la clave secreta durante la instalación.
create function public.grant_admin(p_email text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  select id into v_id from auth.users where lower(email) = lower(p_email);
  if v_id is null then raise exception 'No existe ningún usuario con ese email'; end if;
  insert into private.admins (user_id) values (v_id) on conflict do nothing;
end $$;

create function public.is_admin() returns boolean
language sql stable security invoker set search_path = '' as $$
  select private.is_admin()
$$;

-- ───────────────────────── 3. Tablas ─────────────────────────

create table public.site_settings (
  id smallint primary key default 1 check (id = 1),
  season integer not null default 2027 check (season between 2000 and 2100),
  events_count integer not null default 5 check (events_count between 1 and 100),
  qualified_pairs integer not null default 8 check (qualified_pairs between 1 and 256),
  default_price_cents integer not null default 2500 check (default_price_cents >= 0),
  default_price_type public.price_type not null default 'pareja',
  default_capacity integer not null default 16 check (default_capacity >= 0),
  contact_name text not null default 'Marc Perez',
  contact_phone text not null default '638 26 55 94',
  contact_whatsapp text not null default '+34638265594',
  instagram_handle text not null default '@circuitolevex',
  instagram_url text not null default 'https://www.instagram.com/circuitolevex/'
    check (instagram_url = '' or instagram_url ~* '^https://'),
  legal_name text not null default '',
  legal_id text not null default '',
  legal_address text not null default '',
  legal_email text not null default ''
);

-- Textos e imágenes modificados. Lo que no esté aquí usa el valor de serie de la web,
-- así que restaurar equivale a vaciar esta tabla.
create table public.site_content (
  key text primary key check (length(key) <= 80),
  value text not null check (length(value) <= 30000),
  updated_at timestamptz not null default now()
);

create table public.tournaments (
  id uuid primary key default gen_random_uuid(),
  club text not null check (length(btrim(club)) between 1 and 120),
  address text not null default '' check (length(address) <= 250),
  province text not null default '' check (length(province) <= 80),
  photo_url text,
  event_date date,
  price_cents integer not null default 2500 check (price_cents >= 0),
  price_type public.price_type not null default 'pareja',
  status public.tournament_status not null default 'proximamente',
  prizes text not null default '' check (length(prizes) <= 1000),
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.tournament_categories (
  tournament_id uuid not null references public.tournaments (id) on delete cascade,
  category public.category not null,
  capacity integer not null default 16 check (capacity >= 0),
  start_time time,
  primary key (tournament_id, category)
);

create table public.registrations (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null,
  category public.category not null,
  player1 text not null check (length(player1) between 3 and 100),
  player2 text not null check (length(player2) between 3 and 100),
  phone text not null check (length(phone) between 6 and 25),
  email text not null check (length(email) <= 160),
  price_cents integer not null check (price_cents >= 0),
  price_type public.price_type not null,
  payment public.payment_status not null default 'pendiente',
  paid_at timestamptz,
  status public.registration_status not null default 'activa',
  cancelled_at timestamptz,
  privacy_accepted_at timestamptz,
  source text not null default 'web' check (source in ('web', 'manual')),
  internal_note text not null default '' check (length(internal_note) <= 2000),
  seen_at timestamptz,
  created_at timestamptz not null default now(),
  foreign key (tournament_id, category)
    references public.tournament_categories (tournament_id, category) on delete cascade
);
create index on public.registrations (tournament_id, category, status);
create index on public.registrations (created_at desc);

create table public.ranking_config (
  category public.category primary key,
  visible_count integer not null default 10 check (visible_count >= 0),
  order_mode public.order_mode not null default 'puntos',
  finals_published boolean not null default false
);

create table public.ranking_players (
  id uuid primary key default gen_random_uuid(),
  category public.category not null references public.ranking_config (category),
  name text not null check (length(btrim(name)) between 1 and 100),
  points integer not null default 0 check (points >= 0),
  manual_position integer not null default 0,
  created_at timestamptz not null default now()
);
create unique index ranking_players_unique_name on public.ranking_players (category, private.norm(name));

create table public.final_pairs (
  id uuid primary key default gen_random_uuid(),
  category public.category not null references public.ranking_config (category),
  player1_id uuid not null references public.ranking_players (id) on delete restrict,
  player2_id uuid not null references public.ranking_players (id) on delete restrict,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  check (player1_id <> player2_id)
);

create table public.brackets (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null,
  category public.category not null,
  format public.bracket_format not null default 'eliminatoria',
  groups_count integer not null default 0 check (groups_count >= 0),
  qualifiers integer not null default 0 check (qualifiers >= 0),  -- parejas que pasan por grupo
  size integer not null default 0,                                -- 0 = eliminatoria sin generar
  published boolean not null default false,
  final_published boolean not null default false,                 -- fase final, tras los grupos
  created_at timestamptz not null default now(),
  unique (tournament_id, category),
  foreign key (tournament_id, category)
    references public.tournament_categories (tournament_id, category) on delete cascade
);

create table public.bracket_entries (
  id uuid primary key default gen_random_uuid(),
  bracket_id uuid not null references public.brackets (id) on delete cascade,
  registration_id uuid references public.registrations (id) on delete set null,
  player1 text not null check (length(btrim(player1)) between 1 and 100),
  player2 text not null check (length(btrim(player2)) between 1 and 100),
  group_no integer,
  group_rank integer                                              -- orden manual dentro del grupo
);
create index on public.bracket_entries (bracket_id);

create table public.matches (
  id uuid primary key default gen_random_uuid(),
  bracket_id uuid not null references public.brackets (id) on delete cascade,
  round integer not null check (round >= 0),       -- 0 = fase de grupos, 1 = primera ronda
  slot integer not null check (slot >= 0),         -- posición dentro de la ronda
  group_no integer,
  matchday integer,
  entry1_id uuid references public.bracket_entries (id) on delete set null,
  entry2_id uuid references public.bracket_entries (id) on delete set null,
  is_bye boolean not null default false,
  winner smallint check (winner in (1, 2)),
  match_time time,
  score text not null default '' check (length(score) <= 60),
  decided_at timestamptz,                          -- cuándo se marcó el ganador
  unique (bracket_id, round, slot)
);

create table public.finance_movements (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid references public.tournaments (id) on delete cascade, -- null = general
  type public.movement_type not null,
  category text not null check (length(btrim(category)) between 1 and 60),
  concept text not null check (length(btrim(concept)) between 1 and 200),
  amount_cents bigint not null check (amount_cents > 0),
  movement_date date not null default private.today(),
  created_at timestamptz not null default now()
);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  first_name text not null check (length(first_name) between 1 and 40),
  last_name text not null check (length(last_name) between 1 and 60),
  rating smallint not null check (rating between 1 and 5),
  comment text not null check (length(comment) between 1 and 600),
  approved boolean not null default false,                       -- solo se publican las aprobadas
  created_at timestamptz not null default now()
);
create index on public.reviews (created_at desc, id);

create table public.sponsors (
  id uuid primary key default gen_random_uuid(),
  position integer not null default 0,
  name text not null check (length(btrim(name)) between 1 and 80),
  logo_url text,
  url text check (url is null or url ~* '^https?://')
);

-- Control de envíos. Guarda un resumen (hash) de la conexión, nunca la IP.
create table private.rate_events (
  kind text not null,
  key text not null,
  at timestamptz not null default now()
);
create index on private.rate_events (kind, key, at);
create table private.secrets (id smallint primary key default 1 check (id = 1), salt text not null);
insert into private.secrets (salt) values (gen_random_uuid()::text || gen_random_uuid()::text);

-- Avisos de cambios en tiempo real: solo "qué tema ha cambiado", sin ningún dato.
create table public.signals (topic text primary key, version bigint not null default 0);
create table public.staff_signals (topic text primary key, version bigint not null default 0);

-- ───────────────────────── 4. Reglas de negocio (triggers) ─────────────────────────

-- Plazas y duplicados. Bloquea la fila de la categoría, de modo que dos envíos
-- simultáneos se procesan en fila y nunca se supera el límite.
create function private.check_registration() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_cap integer; v_n integer; v_t public.tournaments;
begin
  if tg_op = 'UPDATE' and new.tournament_id <> old.tournament_id then
    raise exception 'tournament_fixed';
  end if;

  new.player1 := private.clean(new.player1);
  new.player2 := private.clean(new.player2);
  new.email := lower(btrim(new.email));
  new.phone := private.clean(new.phone);
  if new.email !~ '^[^@\s]+@[^@\s]+\.[^@\s]{2,}$' then raise exception 'invalid_email'; end if;
  if new.phone !~ '^\+?[0-9 ()./-]+$' or length(regexp_replace(new.phone, '\D', '', 'g')) not between 9 and 15 then
    raise exception 'invalid_phone';
  end if;
  if position(' ' in new.player1) = 0 or position(' ' in new.player2) = 0 then
    raise exception 'invalid_name';
  end if;
  if private.norm(new.player1) = private.norm(new.player2) then raise exception 'same_player'; end if;

  if tg_op = 'INSERT' then
    select * into v_t from public.tournaments where id = new.tournament_id;
    if not found then raise exception 'tournament_not_found'; end if;
    new.price_cents := v_t.price_cents;
    new.price_type := v_t.price_type;
  end if;

  if new.payment = 'pagada' and (tg_op = 'INSERT' or old.payment <> 'pagada') then new.paid_at := now(); end if;
  if new.payment = 'pendiente' then new.paid_at := null; end if;
  if new.status = 'cancelada' and (tg_op = 'INSERT' or old.status <> 'cancelada') then new.cancelled_at := now(); end if;
  if new.status = 'activa' then new.cancelled_at := null; end if;

  if new.status = 'activa' then
    select capacity into v_cap from public.tournament_categories
      where tournament_id = new.tournament_id and category = new.category for update;
    if not found then raise exception 'category_not_found'; end if;

    if tg_op = 'INSERT' or old.status <> 'activa' or old.category <> new.category then
      select count(*) into v_n from public.registrations
        where tournament_id = new.tournament_id and category = new.category
          and status = 'activa' and id <> new.id;
      if v_n >= v_cap then raise exception 'category_full'; end if;
    end if;

    if tg_op = 'INSERT' or old.status <> 'activa' or old.category <> new.category
       or old.player1 <> new.player1 or old.player2 <> new.player2 then
      if exists (
        select 1 from public.registrations r
        where r.tournament_id = new.tournament_id and r.category = new.category
          and r.status = 'activa' and r.id <> new.id
          and array[private.norm(r.player1), private.norm(r.player2)]
              && array[private.norm(new.player1), private.norm(new.player2)]
      ) then raise exception 'duplicate_registration'; end if;
    end if;
  end if;
  return new;
end $$;
create trigger registrations_check before insert or update on public.registrations
  for each row execute function private.check_registration();

-- Un jugador solo puede estar en una pareja clasificada de su categoría.
create function private.check_final_pair() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtext('final_pairs' || new.category::text));
  if (select count(*) from public.ranking_players
      where id in (new.player1_id, new.player2_id) and category = new.category) <> 2 then
    raise exception 'pair_wrong_category';
  end if;
  if exists (select 1 from public.final_pairs f where f.id <> new.id
      and array[f.player1_id, f.player2_id] && array[new.player1_id, new.player2_id]) then
    raise exception 'player_already_paired';
  end if;
  return new;
end $$;
create trigger final_pairs_check before insert or update on public.final_pairs
  for each row execute function private.check_final_pair();

create function private.lock_player_category() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.category <> old.category then raise exception 'category_fixed'; end if;
  return new;
end $$;
create trigger ranking_players_category before update on public.ranking_players
  for each row execute function private.lock_player_category();

create function private.stamp_decision() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.winner is distinct from old.winner then new.decided_at := case when new.winner is null then null else now() end; end if;
  return new;
end $$;
create trigger matches_decided before update on public.matches
  for each row execute function private.stamp_decision();

-- Evolución del ranking: antes del primer cambio de cada día se guarda la clasificación
-- vigente, y la web compara la posición actual con esa.
create view private.ranking_positions as
  select p.id, p.category, p.name, private.norm(p.name) as key, p.points, c.visible_count,
    row_number() over (partition by p.category order by
      case when c.order_mode = 'manual' then p.manual_position end,
      case when c.order_mode = 'puntos' then p.points end desc, p.name)::integer as position
  from public.ranking_players p join public.ranking_config c using (category);

create table private.ranking_previous (
  category public.category not null,
  player_id uuid not null,
  position integer not null,
  primary key (category, player_id)
);
create table private.ranking_snapshots (category public.category primary key, taken_on date not null);

create function private.snapshot_ranking() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_category public.category := case when tg_op = 'DELETE' then old.category else new.category end;
begin
  insert into private.ranking_snapshots as s (category, taken_on) values (v_category, private.today())
    on conflict (category) do update set taken_on = excluded.taken_on where s.taken_on < excluded.taken_on;
  if found then
    delete from private.ranking_previous where category = v_category;
    insert into private.ranking_previous (category, player_id, position)
      select category, id, position from private.ranking_positions where category = v_category;
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;
create trigger ranking_snapshot before insert or update or delete on public.ranking_players
  for each row execute function private.snapshot_ranking();

-- Avisos de tiempo real
create function private.bump(p_topic text, p_public boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.staff_signals as s (topic, version) values (p_topic, 1)
    on conflict (topic) do update set version = s.version + 1;
  if p_public then
    insert into public.signals as s (topic, version) values (p_topic, 1)
      on conflict (topic) do update set version = s.version + 1;
  end if;
end $$;

create function private.on_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform private.bump(tg_argv[0], tg_argv[1]::boolean);
  return null;
end $$;

create trigger t after insert or update or delete on public.site_settings for each statement execute function private.on_change('site', 'true');
create trigger t after insert or update or delete on public.site_content for each statement execute function private.on_change('site', 'true');
create trigger t after insert or update or delete on public.tournaments for each statement execute function private.on_change('tournaments', 'true');
create trigger t after insert or update or delete on public.tournament_categories for each statement execute function private.on_change('tournaments', 'true');
create trigger t after insert or update or delete on public.ranking_players for each statement execute function private.on_change('ranking', 'true');
create trigger t after insert or update or delete on public.sponsors for each statement execute function private.on_change('sponsors', 'true');
create trigger t after insert or update or delete on public.finance_movements for each statement execute function private.on_change('finance', 'false');

-- Las plazas libres son públicas; el resto de cambios de una inscripción, no.
create function private.on_registration_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform private.bump('registrations', false);
  if tg_op <> 'UPDATE' or old.status <> new.status or old.category <> new.category then
    perform private.bump('tournaments', true);
  end if;
  return null;
end $$;
create trigger t after insert or update or delete on public.registrations
  for each row execute function private.on_registration_change();

-- Una reseña pendiente no genera ningún aviso público.
create function private.on_review_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform private.bump('reviews', case tg_op when 'INSERT' then new.approved when 'DELETE' then old.approved
    else new.approved or old.approved end);
  return null;
end $$;
create trigger t after insert or update or delete on public.reviews
  for each row execute function private.on_review_change();

create function private.on_ranking_config_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform private.bump('ranking', old.visible_count <> new.visible_count or old.order_mode <> new.order_mode);
  perform private.bump('finals', old.finals_published <> new.finals_published);
  return null;
end $$;
create trigger t after update on public.ranking_config
  for each row execute function private.on_ranking_config_change();

-- Los borradores no generan ningún aviso público.
create function private.on_final_pair_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform private.bump('finals', coalesce((select finals_published from public.ranking_config
    where category = coalesce(new.category, old.category)), false));
  return null;
end $$;
create trigger t after insert or update or delete on public.final_pairs
  for each row execute function private.on_final_pair_change();

create function private.on_bracket_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform private.bump('brackets', case tg_op
    when 'INSERT' then new.published when 'DELETE' then old.published
    else old.published <> new.published or old.final_published <> new.final_published
      or (new.published and new.final_published) end);
  return null;
end $$;
create trigger t after insert or update or delete on public.brackets
  for each row execute function private.on_bracket_change();

create function private.on_match_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform private.bump('brackets', exists (select 1 from public.brackets
    where id = new.bracket_id and published and (new.round = 0 or final_published)));
  return null;
end $$;
create trigger t after update on public.matches for each row execute function private.on_match_change();

create function private.on_entry_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform private.bump('brackets', exists (select 1 from public.brackets where id = new.bracket_id and published));
  return null;
end $$;
create trigger t after update on public.bracket_entries for each row execute function private.on_entry_change();

-- ───────────────────────── 5. Operaciones del panel ─────────────────────────

create function public.admin_save_tournament(p jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_id uuid := nullif(p ->> 'id', '')::uuid; c jsonb;
begin
  perform private.assert_admin();
  if v_id is null then
    insert into public.tournaments (club, sort_order)
      values (btrim(p ->> 'club'), (select coalesce(max(sort_order), 0) + 1 from public.tournaments))
      returning id into v_id;
  end if;
  update public.tournaments set
    club = btrim(p ->> 'club'),
    address = btrim(coalesce(p ->> 'address', '')),
    province = btrim(coalesce(p ->> 'province', '')),
    photo_url = nullif(p ->> 'photo_url', ''),
    event_date = nullif(p ->> 'event_date', '')::date,
    price_cents = (p ->> 'price_cents')::integer,
    price_type = (p ->> 'price_type')::public.price_type,
    status = (p ->> 'status')::public.tournament_status,
    prizes = btrim(coalesce(p ->> 'prizes', ''))
  where id = v_id;
  if not found then raise exception 'tournament_not_found'; end if;
  for c in select * from jsonb_array_elements(p -> 'categories') loop
    insert into public.tournament_categories (tournament_id, category, capacity, start_time)
      values (v_id, (c ->> 'category')::public.category, (c ->> 'capacity')::integer, nullif(c ->> 'start_time', '')::time)
      on conflict (tournament_id, category) do update
        set capacity = excluded.capacity, start_time = excluded.start_time;
  end loop;
  return v_id;
end $$;

create function public.admin_duplicate_tournament(p_id uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  perform private.assert_admin();
  insert into public.tournaments (club, address, province, photo_url, price_cents, price_type, prizes, sort_order)
    select left(club, 112) || ' (copia)', address, province, photo_url, price_cents, price_type, prizes,
           (select max(sort_order) + 1 from public.tournaments)
    from public.tournaments where id = p_id returning id into v_id;
  if v_id is null then raise exception 'tournament_not_found'; end if;
  insert into public.tournament_categories (tournament_id, category, capacity, start_time)
    select v_id, category, capacity, start_time from public.tournament_categories where tournament_id = p_id;
  return v_id;
end $$;

-- Guarda el orden manual de un ranking.
create function public.admin_set_ranking_order(p_category public.category, p_ids uuid[]) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.assert_admin();
  update public.ranking_players r set manual_position = o.pos
    from unnest(p_ids) with ordinality as o(id, pos)
    where r.id = o.id and r.category = p_category;
  update public.ranking_config set order_mode = 'manual' where category = p_category;
end $$;

-- Cuadros ------------------------------------------------------------------

-- Coloca (o retira) una pareja en un partido. Si cambia, invalida el resultado de
-- ese partido y, en cadena, todo lo que dependía de él.
create function private.set_slot(p_bracket uuid, p_round integer, p_slot integer, p_side integer, p_entry uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare m public.matches;
begin
  select * into m from public.matches where bracket_id = p_bracket and round = p_round and slot = p_slot;
  if not found then return; end if;
  if (case p_side when 1 then m.entry1_id else m.entry2_id end) is not distinct from p_entry then return; end if;
  update public.matches set
    entry1_id = case p_side when 1 then p_entry else entry1_id end,
    entry2_id = case p_side when 2 then p_entry else entry2_id end,
    winner = null, score = ''
  where id = m.id;
  if m.winner is not null then
    perform private.set_slot(p_bracket, p_round + 1, p_slot / 2, p_slot % 2 + 1, null);
  end if;
end $$;

-- Partidos posteriores con resultado que se perderían al cambiar el ganador de uno.
create function private.affected_after(p_bracket uuid, p_round integer, p_slot integer) returns integer
language plpgsql stable security definer set search_path = '' as $$
declare m public.matches; n integer := 0; r integer := p_round; s integer := p_slot;
begin
  loop
    r := r + 1; s := s / 2;
    select * into m from public.matches where bracket_id = p_bracket and round = r and slot = s;
    exit when not found;
    if m.winner is not null or m.score <> '' then n := n + 1; end if;
    exit when m.winner is null;
  end loop;
  return n;
end $$;

-- Construye la eliminatoria con las parejas en orden de cabeza de serie. Los BYE son
-- para las primeras y quedan repartidos; siempre son menos que los partidos de primera
-- ronda, así que nunca coinciden dos.
create function private.build_knockout(p_bracket uuid, p_entries uuid[]) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_n integer := cardinality(p_entries); v_size integer := 2; v_rounds integer := 1;
  v_order integer[] := array[1]; v_len integer; v_a uuid[]; v_b uuid[]; ga integer[]; gb integer[];
  r integer; i integer; j integer; t uuid; g integer;
begin
  if v_n < 2 then raise exception 'not_enough_pairs'; end if;
  while v_size < v_n loop v_size := v_size * 2; v_rounds := v_rounds + 1; end loop;
  while cardinality(v_order) < v_size loop
    v_len := cardinality(v_order) * 2 + 1;
    select array_agg(case k when 1 then x else v_len - x end order by o, k) into v_order
      from unnest(v_order) with ordinality as q(x, o), generate_series(1, 2) k;
  end loop;
  for i in 1..v_size / 2 loop
    v_a[i] := p_entries[v_order[i * 2 - 1]];
    v_b[i] := p_entries[v_order[i * 2]];   -- fuera de rango = null = BYE
    ga[i] := (select group_no from public.bracket_entries where id = v_a[i]);
    gb[i] := (select group_no from public.bracket_entries where id = v_b[i]);
  end loop;
  -- Evita, si se puede, que dos parejas del mismo grupo se crucen en la primera ronda
  for i in 1..v_size / 2 loop
    if ga[i] = gb[i] then
      for j in 1..v_size / 2 loop
        if j <> i and v_b[j] is not null and gb[j] is distinct from ga[i] and gb[i] is distinct from ga[j] then
          t := v_b[i]; v_b[i] := v_b[j]; v_b[j] := t;
          g := gb[i]; gb[i] := gb[j]; gb[j] := g;
          exit;
        end if;
      end loop;
    end if;
  end loop;

  delete from public.matches where bracket_id = p_bracket and round > 0;
  update public.brackets set size = v_size where id = p_bracket;
  for r in 1..v_rounds loop
    insert into public.matches (bracket_id, round, slot)
      select p_bracket, r, x from generate_series(0, (v_size >> r) - 1) x;
  end loop;
  for i in 1..v_size / 2 loop
    update public.matches set entry1_id = v_a[i], entry2_id = v_b[i],
      is_bye = v_b[i] is null, winner = case when v_b[i] is null then 1 end
      where bracket_id = p_bracket and round = 1 and slot = i - 1;
    if v_b[i] is null then
      perform private.set_slot(p_bracket, 2, (i - 1) / 2, (i - 1) % 2 + 1, v_a[i]);
    end if;
  end loop;
end $$;

create function public.admin_generate_bracket(
  p_tournament uuid, p_category public.category, p_replace boolean default false,
  p_format public.bracket_format default 'eliminatoria', p_groups integer default 0, p_qualifiers integer default 0
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_n integer; v_bracket uuid; v_entries uuid[]; v_team uuid[]; v_m integer; v_slot integer := 0;
  g integer; d integer; i integer; a uuid; b uuid;
begin
  perform private.assert_admin();
  -- Impide que entren o salgan parejas mientras se sortea
  perform 1 from public.tournament_categories where tournament_id = p_tournament and category = p_category for update;
  if not found then raise exception 'category_not_found'; end if;
  select count(*) into v_n from public.registrations
    where tournament_id = p_tournament and category = p_category and status = 'activa';
  if v_n < 2 then raise exception 'not_enough_pairs'; end if;
  if p_format <> 'eliminatoria' then
    if coalesce(p_groups, 0) < 1 or v_n / p_groups < 2 then raise exception 'invalid_groups'; end if;
    if p_format = 'grupos_eliminatoria'
       and (coalesce(p_qualifiers, 0) < 1 or p_qualifiers > v_n / p_groups or p_qualifiers * p_groups < 2) then
      raise exception 'invalid_qualifiers';
    end if;
  end if;
  if exists (select 1 from public.brackets where tournament_id = p_tournament and category = p_category) then
    if not p_replace then raise exception 'bracket_exists'; end if;
    delete from public.brackets where tournament_id = p_tournament and category = p_category;
  end if;

  insert into public.brackets (tournament_id, category, format, groups_count, qualifiers, final_published)
    values (p_tournament, p_category, p_format,
      case when p_format = 'eliminatoria' then 0 else p_groups end,
      case when p_format = 'grupos_eliminatoria' then p_qualifiers else 0 end,
      p_format = 'eliminatoria') returning id into v_bracket;
  with e as (
    insert into public.bracket_entries (bracket_id, registration_id, player1, player2)
      select v_bracket, id, player1, player2 from public.registrations
      where tournament_id = p_tournament and category = p_category and status = 'activa'
      returning id
  ) select array_agg(id order by gen_random_uuid()) into v_entries from e;

  if p_format = 'eliminatoria' then
    perform private.build_knockout(v_bracket, v_entries);
    return v_bracket;
  end if;

  -- Reparto equilibrado: la diferencia entre grupos es de una pareja como máximo
  update public.bracket_entries e set group_no = (o.pos - 1) % p_groups + 1
    from unnest(v_entries) with ordinality as o(id, pos) where e.id = o.id;
  -- Todos contra todos, por jornadas
  for g in 1..p_groups loop
    select array_agg(o.id order by o.pos) into v_team
      from unnest(v_entries) with ordinality as o(id, pos) where (o.pos - 1) % p_groups + 1 = g;
    if cardinality(v_team) % 2 = 1 then v_team := v_team || null::uuid; end if;
    v_m := cardinality(v_team);
    for d in 1..v_m - 1 loop
      for i in 1..v_m / 2 loop
        a := v_team[i]; b := v_team[v_m + 1 - i];
        if a is not null and b is not null then
          insert into public.matches (bracket_id, round, slot, group_no, matchday, entry1_id, entry2_id)
            values (v_bracket, 0, v_slot, g, d, a, b);
          v_slot := v_slot + 1;
        end if;
      end loop;
      v_team := v_team[1:1] || v_team[v_m:v_m] || v_team[2:v_m - 1];
    end loop;
  end loop;
  return v_bracket;
end $$;

-- Crea la fase final con las parejas que elige el administrador, ordenadas por cabeza de serie.
create function public.admin_generate_final(p_bracket uuid, p_entries uuid[], p_replace boolean default false) returns void
language plpgsql security definer set search_path = '' as $$
declare b public.brackets;
begin
  perform private.assert_admin();
  select * into b from public.brackets where id = p_bracket for update;
  if not found then raise exception 'match_not_found'; end if;
  if b.format <> 'grupos_eliminatoria' then raise exception 'invalid_groups'; end if;
  if b.size > 0 and not p_replace then raise exception 'bracket_exists'; end if;
  if (select count(distinct id) from public.bracket_entries where bracket_id = p_bracket and id = any (p_entries)) <> cardinality(p_entries) then
    raise exception 'invalid_qualifiers';
  end if;
  update public.brackets set final_published = false where id = p_bracket;
  perform private.build_knockout(p_bracket, p_entries);
end $$;

-- Intercambia dos parejas de grupo. Sus partidos quedan sin resultado.
create function public.admin_swap_groups(p_entry_a uuid, p_entry_b uuid, p_confirm boolean default false) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare a public.bracket_entries; b public.bracket_entries; v_n integer;
begin
  perform private.assert_admin();
  perform 1 from public.brackets where id = (select bracket_id from public.bracket_entries where id = p_entry_a) for update;
  select * into a from public.bracket_entries where id = p_entry_a;
  select * into b from public.bracket_entries where id = p_entry_b;
  if a.id is null or b.id is null or a.bracket_id <> b.bracket_id or a.group_no is null then raise exception 'match_not_found'; end if;
  if a.group_no = b.group_no then return jsonb_build_object('ok', true); end if;
  select count(*) into v_n from public.matches where bracket_id = a.bracket_id and round = 0
    and (winner is not null or score <> '') and (entry1_id in (a.id, b.id) or entry2_id in (a.id, b.id));
  if v_n > 0 and not p_confirm then return jsonb_build_object('ok', false, 'affected', v_n); end if;
  update public.matches set winner = null, score = '',
      entry1_id = case entry1_id when a.id then b.id when b.id then a.id else entry1_id end,
      entry2_id = case entry2_id when a.id then b.id when b.id then a.id else entry2_id end
    where bracket_id = a.bracket_id and round = 0 and (entry1_id in (a.id, b.id) or entry2_id in (a.id, b.id));
  update public.bracket_entries set group_no = case id when a.id then b.group_no else a.group_no end, group_rank = null
    where id in (a.id, b.id);
  update public.bracket_entries set group_rank = null where bracket_id = a.bracket_id and group_no in (a.group_no, b.group_no);
  return jsonb_build_object('ok', true);
end $$;

-- Orden manual de un grupo (desempates). Una lista vacía vuelve al orden automático.
create function public.admin_set_group_order(p_bracket uuid, p_group integer, p_entries uuid[]) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.assert_admin();
  update public.bracket_entries e
    set group_rank = (select o.pos from unnest(p_entries) with ordinality as o(id, pos) where o.id = e.id)
    where e.bracket_id = p_bracket and e.group_no = p_group;
end $$;

-- Marca, corrige o retira (null) un ganador. Si se perderían resultados posteriores y
-- no viene confirmado, no cambia nada y devuelve cuántos partidos se verían afectados.
create function public.admin_set_winner(p_match uuid, p_winner integer, p_confirm boolean default false) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare m public.matches; v_n integer; v_entry uuid;
begin
  perform private.assert_admin();
  perform 1 from public.brackets where id = (select bracket_id from public.matches where id = p_match) for update;
  select * into m from public.matches where id = p_match;
  if not found then raise exception 'match_not_found'; end if;
  if m.is_bye then raise exception 'match_is_bye'; end if;
  if p_winner is not null and p_winner not in (1, 2) then raise exception 'invalid_winner'; end if;
  if p_winner is not null and (m.entry1_id is null or m.entry2_id is null) then raise exception 'match_incomplete'; end if;
  if m.winner is not distinct from p_winner then return jsonb_build_object('ok', true); end if;
  if m.round = 0 then  -- grupos: solo cambia la clasificación
    update public.matches set winner = p_winner where id = p_match;
    return jsonb_build_object('ok', true);
  end if;
  if m.winner is not null then
    v_n := private.affected_after(m.bracket_id, m.round, m.slot);
    if v_n > 0 and not p_confirm then return jsonb_build_object('ok', false, 'affected', v_n); end if;
  end if;
  update public.matches set winner = p_winner where id = p_match;
  v_entry := case p_winner when 1 then m.entry1_id when 2 then m.entry2_id end;
  perform private.set_slot(m.bracket_id, m.round + 1, m.slot / 2, m.slot % 2 + 1, v_entry);
  return jsonb_build_object('ok', true);
end $$;

-- Intercambia dos posiciones de la primera ronda (pareja o BYE).
create function public.admin_swap_positions(p_match_a uuid, p_side_a integer, p_match_b uuid, p_side_b integer, p_confirm boolean default false) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare a public.matches; b public.matches; ea uuid; eb uuid; v_n integer := 0; m public.matches; v_id uuid; v_w integer;
begin
  perform private.assert_admin();
  if p_side_a not in (1, 2) or p_side_b not in (1, 2) then raise exception 'invalid_winner'; end if;
  perform 1 from public.brackets where id = (select bracket_id from public.matches where id = p_match_a) for update;
  select * into a from public.matches where id = p_match_a and round = 1;
  select * into b from public.matches where id = p_match_b and round = 1;
  if a.id is null or b.id is null or a.bracket_id <> b.bracket_id then raise exception 'match_not_found'; end if;
  if a.id = b.id then return jsonb_build_object('ok', true); end if;
  ea := case p_side_a when 1 then a.entry1_id else a.entry2_id end;
  eb := case p_side_b when 1 then b.entry1_id else b.entry2_id end;
  if ea is null and eb is null then return jsonb_build_object('ok', true); end if;
  -- Nunca dos BYE en el mismo partido
  if (eb is null and (case p_side_a when 1 then a.entry2_id else a.entry1_id end) is null)
     or (ea is null and (case p_side_b when 1 then b.entry2_id else b.entry1_id end) is null) then
    raise exception 'double_bye';
  end if;
  foreach v_id in array array[a.id, b.id] loop
    select * into m from public.matches where id = v_id;
    if not m.is_bye and (m.winner is not null or m.score <> '') then v_n := v_n + 1; end if;
    if m.winner is not null then v_n := v_n + private.affected_after(m.bracket_id, 1, m.slot); end if;
  end loop;
  if v_n > 0 and not p_confirm then return jsonb_build_object('ok', false, 'affected', v_n); end if;

  perform private.set_slot(a.bracket_id, 1, a.slot, p_side_a, eb);
  perform private.set_slot(b.bracket_id, 1, b.slot, p_side_b, ea);
  foreach v_id in array array[a.id, b.id] loop
    select * into m from public.matches where id = v_id;
    v_w := case when m.entry2_id is null then 1 when m.entry1_id is null then 2 end;
    update public.matches set is_bye = v_w is not null, winner = v_w where id = v_id;
    if v_w is not null then
      perform private.set_slot(m.bracket_id, 2, m.slot / 2, m.slot % 2 + 1, coalesce(m.entry1_id, m.entry2_id));
    end if;
  end loop;
  return jsonb_build_object('ok', true);
end $$;

-- Finanzas -----------------------------------------------------------------

create function public.admin_finance_summary() returns table (
  tournament_id uuid, registration_income bigint, pending_income bigint,
  manual_income bigint, expenses bigint, paid_pairs bigint, pending_pairs bigint
) language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.assert_admin();
  return query
  with r as (
    select g.tournament_id as tid,
      coalesce(sum(g.price_cents::bigint * case g.price_type when 'jugador' then 2 else 1 end) filter (where g.payment = 'pagada'), 0)::bigint as paid,
      coalesce(sum(g.price_cents::bigint * case g.price_type when 'jugador' then 2 else 1 end) filter (where g.payment = 'pendiente'), 0)::bigint as pending,
      count(*) filter (where g.payment = 'pagada') as np, count(*) filter (where g.payment = 'pendiente') as nn
    from public.registrations g where g.status = 'activa' group by 1
  ), f as (
    select v.tournament_id as tid,
      coalesce(sum(v.amount_cents) filter (where v.type = 'ingreso'), 0)::bigint as inc,
      coalesce(sum(v.amount_cents) filter (where v.type = 'gasto'), 0)::bigint as exp
    from public.finance_movements v group by 1
  )
  select t.id, coalesce(r.paid, 0), coalesce(r.pending, 0), coalesce(f.inc, 0), coalesce(f.exp, 0),
         coalesce(r.np, 0), coalesce(r.nn, 0)
    from public.tournaments t left join r on r.tid = t.id left join f on f.tid = t.id
  union all
  select null, 0, 0, f.inc, f.exp, 0, 0 from f where f.tid is null;
end $$;

-- ───────────────────────── 6. Funciones públicas ─────────────────────────
-- Lo único que puede obtener o enviar un visitante.

create function public.get_site() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'settings', (select jsonb_build_object(
      'season', season, 'events_count', events_count, 'qualified_pairs', qualified_pairs,
      'contact_name', contact_name, 'contact_phone', contact_phone, 'contact_whatsapp', contact_whatsapp,
      'instagram_handle', instagram_handle, 'instagram_url', instagram_url,
      'legal_name', legal_name, 'legal_id', legal_id, 'legal_address', legal_address, 'legal_email', legal_email
    ) from public.site_settings),
    'content', coalesce((select jsonb_object_agg(key, value) from public.site_content), '{}'::jsonb))
$$;

create function public.get_tournaments() returns jsonb
language sql stable security definer set search_path = '' as $$
  with c as (
    select tc.tournament_id, tc.category, tc.start_time, n.pairs, greatest(tc.capacity - n.pairs, 0) as places_left
    from public.tournament_categories tc
    cross join lateral (select count(*) as pairs from public.registrations r
      where r.tournament_id = tc.tournament_id and r.category = tc.category and r.status = 'activa') n
    where tc.capacity > 0
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', t.id, 'club', t.club, 'address', t.address, 'province', t.province, 'photo_url', t.photo_url,
    'event_date', t.event_date, 'price_cents', t.price_cents, 'price_type', t.price_type, 'prizes', t.prizes,
    'pairs', (select coalesce(sum(c.pairs), 0) from c where c.tournament_id = t.id),
    'status', case
      when t.event_date < private.today() then 'finalizado'
      when t.status = 'abierta' and not exists (select 1 from c where c.tournament_id = t.id and c.places_left > 0) then 'completo'
      else t.status::text end,
    'categories', coalesce((select jsonb_agg(jsonb_build_object('category', c.category,
        'start_time', to_char(c.start_time, 'HH24:MI'), 'places_left', c.places_left, 'pairs', c.pairs)
        order by c.start_time nulls last, c.category)
      from c where c.tournament_id = t.id), '[]'::jsonb)
  ) order by t.sort_order, t.created_at), '[]'::jsonb) from public.tournaments t
$$;

-- Partidos que ya son públicos (cuadros y fases finales publicados). Todo lo que la web
-- cuenta sobre partidos y jugadores sale de aquí, nunca de borradores ni de inscripciones.
create view private.public_matches as
  select m.id, b.tournament_id, t.club, t.event_date, t.sort_order, b.category, b.size, m.round, m.slot, m.group_no, m.matchday,
    m.match_time, m.score, m.winner, m.decided_at,
    e1.player1 as a1, e1.player2 as a2, e2.player1 as b1, e2.player2 as b2
  from public.matches m
  join public.brackets b on b.id = m.bracket_id and b.published and (m.round = 0 or b.final_published)
  join public.tournaments t on t.id = b.tournament_id
  join public.bracket_entries e1 on e1.id = m.entry1_id
  join public.bracket_entries e2 on e2.id = m.entry2_id
  where not m.is_bye;

create function private.match_json(m private.public_matches) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('id', m.id, 'tournament_id', m.tournament_id, 'club', m.club, 'event_date', m.event_date,
    'category', m.category, 'size', m.size, 'round', m.round, 'slot', m.slot, 'group', m.group_no, 'matchday', m.matchday,
    'time', to_char(m.match_time, 'HH24:MI'), 'score', m.score, 'winner', m.winner,
    'pair1', jsonb_build_array(m.a1, m.a2), 'pair2', jsonb_build_array(m.b1, m.b2))
$$;

-- Un registro por jugador y partido público.
create view private.appearances as
  select private.norm(p.name) as key, p.name, p.partner, p.side = m.winner as won, m.winner is not null as played, m.*
  from private.public_matches m
  cross join lateral (values (m.a1, m.a2, 1), (m.a2, m.a1, 1), (m.b1, m.b2, 2), (m.b2, m.b1, 2)) as p (name, partner, side);

-- Parejas de los cuadros publicados, hayan jugado ya o no.
create view private.public_entries as
  select private.norm(p.name) as key, p.name, p.partner, b.tournament_id, t.club, t.event_date, t.sort_order, b.category
  from public.brackets b
  join public.tournaments t on t.id = b.tournament_id
  join public.bracket_entries e on e.bracket_id = b.id
  cross join lateral (values (e.player1, e.player2), (e.player2, e.player1)) as p (name, partner)
  where b.published;

create function public.get_ranking(p_category public.category) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('position', r.position, 'name', r.name, 'key', r.key, 'points', r.points,
    'wins', w.wins, 'losses', w.losses,
    -- Sin posición anterior visible: entra por primera vez en la lista
    'change', case when v.position <= r.visible_count then v.position - r.position end,
    'is_new', v.position is null or v.position > r.visible_count,
    'has_history', exists (select 1 from private.ranking_previous x where x.category = p_category)) order by r.position), '[]'::jsonb)
  from private.ranking_positions r
  left join private.ranking_previous v on v.category = r.category and v.player_id = r.id
  cross join lateral (select count(*) filter (where a.won) as wins, count(*) filter (where a.played and not a.won) as losses
    from private.appearances a where a.key = r.key and a.category = r.category) w
  where r.category = p_category and r.position <= r.visible_count
$$;

-- Resumen de la portada.
create function public.get_home() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'pairs', (select count(*) from public.registrations where status = 'activa'),
    'matches_played', (select count(*) from private.public_matches where winner is not null),
    'upcoming', coalesce((select jsonb_agg(private.match_json(m) order by m.event_date nulls last, m.match_time nulls last, m.sort_order, m.round, m.slot) from (
      select * from private.public_matches where winner is null and coalesce(event_date, private.today()) >= private.today()
      order by event_date nulls last, match_time nulls last, sort_order, round, slot limit 6) m), '[]'::jsonb),
    'results', coalesce((select jsonb_agg(private.match_json(m) order by m.decided_at desc nulls last, m.round desc, m.slot) from (
      select * from private.public_matches where winner is not null
      order by decided_at desc nulls last, round desc, slot limit 6) m), '[]'::jsonb),
    'leaders', coalesce((select jsonb_object_agg(category, top) from (
      select category, jsonb_agg(jsonb_build_object('position', position, 'name', name, 'key', key, 'points', points) order by position) as top
      from private.ranking_positions where position <= least(visible_count, 3) group by category) x), '{}'::jsonb))
$$;

create function private.public_players() returns table (key text, name text, wins bigint, losses bigint, categories public.category[], best jsonb)
language sql stable security definer set search_path = '' as $$
  with r as (select * from private.ranking_positions where position <= visible_count),
  k as (select r.key, r.name, r.category from r union all select e.key, e.name, e.category from private.public_entries e)
  select k.key, min(k.name), coalesce(max(a.wins), 0), coalesce(max(a.losses), 0), array_agg(distinct k.category),
    (select jsonb_build_object('category', r.category, 'position', r.position, 'points', r.points)
      from r where r.key = k.key order by r.position, r.points desc limit 1)
  from k left join (select x.key, count(*) filter (where won) as wins, count(*) filter (where played and not won) as losses
    from private.appearances x group by x.key) a on a.key = k.key
  group by k.key
$$;

create function public.get_players() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(to_jsonb(p) order by p.wins desc, p.name), '[]'::jsonb) from private.public_players() p
$$;

create function public.get_player(p_key text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select to_jsonb(p) || jsonb_build_object(
    'rankings', coalesce((select jsonb_agg(jsonb_build_object('category', r.category, 'position', r.position, 'points', r.points) order by r.position)
      from private.ranking_positions r where r.key = p.key and r.position <= r.visible_count), '[]'::jsonb),
    'history', coalesce((select jsonb_agg(jsonb_build_object('tournament_id', e.tournament_id, 'club', e.club, 'event_date', e.event_date,
        'category', e.category, 'partner', e.partner,
        'wins', (select count(*) from private.appearances a where a.key = p.key and a.tournament_id = e.tournament_id and a.category = e.category and a.won),
        'losses', (select count(*) from private.appearances a where a.key = p.key and a.tournament_id = e.tournament_id and a.category = e.category and a.played and not a.won))
        order by e.event_date desc nulls last, e.sort_order) from private.public_entries e where e.key = p.key), '[]'::jsonb),
    'matches', coalesce((select jsonb_agg(private.match_json(m) order by m.decided_at desc nulls first, m.round desc) from private.public_matches m
      where m.id in (select a.id from private.appearances a where a.key = p.key)), '[]'::jsonb))
  from private.public_players() p where p.key = p_key
$$;

create function public.get_finalists() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_object_agg(category, pairs), '{}'::jsonb) from (
    select f.category, jsonb_agg(jsonb_build_object('player1', a.name, 'player2', b.name)
      order by f.position, f.created_at) as pairs
    from public.final_pairs f
    join public.ranking_config c on c.category = f.category and c.finals_published
    join public.ranking_players a on a.id = f.player1_id
    join public.ranking_players b on b.id = f.player2_id
    group by f.category) x
$$;

create function public.get_brackets(p_tournament uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_object_agg(b.category, jsonb_build_object(
    'format', b.format, 'qualifiers', b.qualifiers,
    'size', case when b.final_published then b.size else 0 end,
    'entries', (select coalesce(jsonb_agg(jsonb_build_object('key', e.id, 'group', e.group_no, 'rank', e.group_rank,
        'pair', jsonb_build_array(e.player1, e.player2)) order by e.group_no, e.player1), '[]'::jsonb)
      from public.bracket_entries e where e.bracket_id = b.id and e.group_no is not null),
    'matches', (select coalesce(jsonb_agg(jsonb_build_object(
        'round', m.round, 'slot', m.slot, 'group', m.group_no, 'matchday', m.matchday, 'is_bye', m.is_bye,
        'winner', m.winner, 'time', to_char(m.match_time, 'HH24:MI'), 'score', m.score, 'key1', m.entry1_id, 'key2', m.entry2_id,
        'pair1', case when e1.id is not null then jsonb_build_array(e1.player1, e1.player2) end,
        'pair2', case when e2.id is not null then jsonb_build_array(e2.player1, e2.player2) end
      ) order by m.round, m.slot), '[]'::jsonb)
      from public.matches m
      left join public.bracket_entries e1 on e1.id = m.entry1_id
      left join public.bracket_entries e2 on e2.id = m.entry2_id
      where m.bracket_id = b.id and (m.round = 0 or b.final_published)))), '{}'::jsonb)
  from public.brackets b where b.tournament_id = p_tournament and b.published
$$;

create function public.get_reviews(p_limit integer default 10, p_offset integer default 0) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'total', (select count(*) from public.reviews where approved),
    'average', (select round(avg(rating), 2) from public.reviews where approved),
    'items', coalesce((select jsonb_agg(to_jsonb(r) order by r.created_at desc, r.id) from (
      select id, first_name, last_name, rating, comment, created_at from public.reviews where approved order by created_at desc, id
      limit least(greatest(p_limit, 1), 100) offset greatest(p_offset, 0)) r), '[]'::jsonb))
$$;

create function public.get_sponsors() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('name', name, 'logo_url', logo_url, 'url', url)
    order by position, id), '[]'::jsonb) from public.sponsors
$$;

-- Límite de envíos por conexión.
create function private.rate_limit(p_kind text, p_key text, p_max integer, p_window interval) returns void
language plpgsql security definer set search_path = '' as $$
declare v_key text;
begin
  v_key := encode(extensions.digest((select salt from private.secrets) || p_key, 'sha256'), 'hex');
  perform pg_advisory_xact_lock(hashtext(p_kind || v_key));
  delete from private.rate_events where at < now() - interval '2 days';
  if (select count(*) from private.rate_events where kind = p_kind and key = v_key and at > now() - p_window) >= p_max then
    raise exception 'rate_limited';
  end if;
  insert into private.rate_events (kind, key) values (p_kind, v_key);
end $$;

create function private.client_ip() returns text
language sql stable set search_path = '' as $$
  select coalesce(h ->> 'cf-connecting-ip', h ->> 'x-real-ip', btrim(split_part(h ->> 'x-forwarded-for', ',', 1)), 'desconocida')
  from (select coalesce(nullif(current_setting('request.headers', true), ''), '{}')::json as h) x
$$;

-- Inicio de sesión con intentos limitados --------------------------------
-- La contraseña guardada en Supabase Auth no es la que escribe el administrador, sino
-- una clave derivada con un secreto que solo conoce la base de datos. Para probar una
-- contraseña hay que pasar por aquí, donde los intentos están limitados; atacar
-- directamente el servicio de autenticación no sirve de nada. Nunca dice si es correcta.
create function public.session_key(p_email text, p_password text) returns text
language plpgsql security definer set search_path = '' as $$
declare v_email text := lower(btrim(coalesce(p_email, '')));
begin
  if length(coalesce(p_password, '')) not between 4 and 200 then raise exception 'weak_password'; end if;
  if coalesce(auth.role(), '') <> 'service_role' then
    perform private.rate_limit('login_ip', private.client_ip(), 10, interval '15 minutes');
    perform private.rate_limit('login_email', v_email, 20, interval '1 hour');
  end if;
  return encode(extensions.hmac(v_email || ':' || p_password, (select salt from private.secrets), 'sha256'), 'hex');
end $$;

-- Tras entrar correctamente, pone a cero los intentos de esa conexión y de ese email.
create function public.session_started() returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.assert_admin();
  delete from private.rate_events r using private.secrets s
    where (r.kind = 'login_ip' and r.key = encode(extensions.digest(s.salt || private.client_ip(), 'sha256'), 'hex'))
       or (r.kind = 'login_email' and r.key = encode(extensions.digest(s.salt || lower(auth.jwt() ->> 'email'), 'sha256'), 'hex'));
end $$;

create function public.submit_registration(
  p_tournament uuid, p_category public.category, p_player1 text, p_player2 text,
  p_phone text, p_email text, p_privacy boolean, p_website text default ''
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare t public.tournaments; v_time time; v_reg public.registrations;
begin
  if coalesce(p_website, '') <> '' then raise exception 'rejected'; end if;
  if p_privacy is not true then raise exception 'privacy_required'; end if;
  select * into t from public.tournaments where id = p_tournament for share;
  if not found then raise exception 'tournament_not_found'; end if;
  if t.status <> 'abierta' or t.event_date < private.today() then raise exception 'tournament_closed'; end if;
  perform private.rate_limit('registration', private.client_ip(), 20, interval '1 hour');

  insert into public.registrations (tournament_id, category, player1, player2, phone, email, price_cents, price_type, privacy_accepted_at, source)
    values (t.id, p_category, coalesce(p_player1, ''), coalesce(p_player2, ''), coalesce(p_phone, ''), coalesce(p_email, ''), 0, 'pareja', now(), 'web')
    returning * into v_reg;
  select start_time into v_time from public.tournament_categories where tournament_id = t.id and category = p_category;
  return jsonb_build_object('club', t.club, 'event_date', t.event_date, 'category', p_category,
    'start_time', to_char(v_time, 'HH24:MI'), 'player1', v_reg.player1, 'player2', v_reg.player2,
    'phone', v_reg.phone, 'email', v_reg.email, 'price_cents', v_reg.price_cents, 'price_type', v_reg.price_type);
end $$;

create function public.submit_review(
  p_first_name text, p_last_name text, p_rating integer, p_comment text, p_device text, p_website text default ''
) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(p_website, '') <> '' then raise exception 'rejected'; end if;
  if length(private.clean(p_first_name)) not between 1 and 40 or length(private.clean(p_last_name)) not between 1 and 60 then raise exception 'invalid_name'; end if;
  if p_rating is null or p_rating not between 1 and 5 then raise exception 'invalid_rating'; end if;
  if length(btrim(coalesce(p_comment, ''))) not between 1 and 600 then raise exception 'invalid_comment'; end if;
  if p_comment ~* '(https?://|www\.)' then raise exception 'no_links'; end if;
  perform private.rate_limit('review_ip', private.client_ip(), 6, interval '1 hour');
  perform private.rate_limit('review_device', coalesce(nullif(left(p_device, 100), ''), private.client_ip()), 2, interval '1 day');
  insert into public.reviews (first_name, last_name, rating, comment)
    values (private.clean(p_first_name), private.clean(p_last_name), p_rating, btrim(p_comment));
end $$;

-- ───────────────────────── 7. Permisos y RLS ─────────────────────────

alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;
revoke all on all tables in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;
revoke execute on all functions in schema private from public, anon, authenticated;
grant execute on function private.is_admin() to authenticated;
-- Las usan los índices y valores por defecto al escribir desde el panel
grant execute on function private.norm(text), private.today() to authenticated;

do $$
declare t text;
begin
  -- Gestión: solo administradores con sesión activa
  foreach t in array array['site_settings','site_content','tournaments','tournament_categories','registrations',
    'ranking_config','ranking_players','final_pairs','brackets','bracket_entries','matches',
    'finance_movements','reviews','sponsors','staff_signals'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy gestion on public.%I for all to authenticated using ((select private.is_admin())) with check ((select private.is_admin()))', t);
  end loop;
end $$;
alter table public.signals enable row level security;
create policy lectura on public.signals for select to anon, authenticated using (true);
alter table private.admins enable row level security;
alter table private.rate_events enable row level security;
alter table private.secrets enable row level security;
alter table private.ranking_previous enable row level security;
alter table private.ranking_snapshots enable row level security;

grant select on public.signals to anon, authenticated;
grant select on public.staff_signals to authenticated;
grant select, update on public.site_settings, public.ranking_config to authenticated;
grant select, insert, update, delete on public.site_content, public.finance_movements, public.sponsors,
  public.ranking_players, public.final_pairs, public.registrations to authenticated;
grant select, delete on public.tournaments to authenticated;
grant select on public.tournament_categories to authenticated;
-- Se pueden aprobar, ocultar o eliminar, pero no cambiar su texto ni su nota
grant select, delete, update (approved) on public.reviews to authenticated;
grant select, delete, update (published, final_published) on public.brackets to authenticated;
grant select, update (player1, player2) on public.bracket_entries to authenticated;
grant select, update (match_time, score) on public.matches to authenticated;

grant execute on function
  public.session_key(text, text),
  public.get_site(), public.get_home(), public.get_players(), public.get_player(text), public.get_tournaments(), public.get_ranking(public.category), public.get_finalists(),
  public.get_brackets(uuid), public.get_reviews(integer, integer), public.get_sponsors(),
  public.submit_registration(uuid, public.category, text, text, text, text, boolean, text),
  public.submit_review(text, text, integer, text, text, text)
to anon, authenticated;
grant execute on function
  public.is_admin(), public.session_started(), public.admin_save_tournament(jsonb), public.admin_duplicate_tournament(uuid),
  public.admin_set_ranking_order(public.category, uuid[]),
  public.admin_generate_bracket(uuid, public.category, boolean, public.bracket_format, integer, integer),
  public.admin_generate_final(uuid, uuid[], boolean), public.admin_swap_groups(uuid, uuid, boolean), public.admin_set_group_order(uuid, integer, uuid[]), public.admin_set_winner(uuid, integer, boolean),
  public.admin_swap_positions(uuid, integer, uuid, integer, boolean), public.admin_finance_summary()
to authenticated;
grant execute on function public.grant_admin(text), public.session_key(text, text) to service_role;

-- ───────────────────────── 8. Tiempo real e imágenes ─────────────────────────

alter publication supabase_realtime add table public.signals, public.staff_signals;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('media', 'media', true, 5242880, array['image/webp', 'image/jpeg', 'image/png'])
  on conflict (id) do nothing;
create policy media_gestion on storage.objects for all to authenticated
  using (bucket_id = 'media' and (select private.is_admin()))
  with check (bucket_id = 'media' and (select private.is_admin()));
