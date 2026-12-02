-- Tastemap initial schema: places, comparisons, preferences.
--
-- Ranking model (see AGENTS.md): every head-to-head result is stored in
-- `comparisons` (source of truth), and each ranked place keeps a resolved
-- `rank` for fast reads. Ranks are only written through set_place_rank()
-- and unrank_place(), which save comparisons and shift other ranks in one
-- transaction so the two never drift. Clients cannot write `rank` directly.

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- places
-- ---------------------------------------------------------------------------

create table public.places (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name          text not null check (char_length(btrim(name)) between 1 and 120),
  cuisine       text not null default 'Other' check (char_length(cuisine) <= 60),
  cuisine_group text not null default 'other' check (cuisine_group in (
                  'british', 'spanish', 'italian', 'european', 'thai', 'indian',
                  'easian', 'mideast', 'african', 'seafood', 'other')),
  specialty     text not null default '' check (char_length(specialty) <= 80),
  area          text not null default '' check (char_length(area) <= 80),
  address       text not null default '' check (char_length(address) <= 300),
  lat           double precision check (lat between -90 and 90),
  lng           double precision check (lng between -180 and 180),
  price_level   smallint check (price_level between 1 and 4),
  -- 'been' with a null rank = not placed yet (or removed from the ranking).
  status        text not null default 'want' check (status in ('been', 'want')),
  rank          integer check (rank >= 1),
  visits        integer not null default 0 check (visits >= 0),
  tags          text[] not null default '{}',
  note          text not null default '' check (char_length(note) <= 4000),
  photo_path    text,
  website       text check (website is null or website ~* '^https?://'),
  visited_on    date,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),

  constraint places_location_pair check ((lat is null) = (lng is null)),
  constraint places_want_unranked check (status = 'been' or rank is null),
  -- Lets comparisons reference (user_id, id) so both sides share an owner.
  constraint places_user_id_id_key unique (user_id, id),
  -- Deferred so rank shifts inside one statement don't collide mid-update.
  constraint places_user_rank_key unique (user_id, rank) deferrable initially deferred
);

create index places_user_id_idx on public.places (user_id);

create trigger places_set_updated_at
  before update on public.places
  for each row execute function public.set_updated_at();

-- Deleting a ranked place closes the gap below it. Security definer because
-- clients have no UPDATE privilege on `rank`; scoped to the row's owner.
create or replace function public.places_close_rank_gap()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.rank is not null then
    update public.places
       set rank = rank - 1
     where user_id = old.user_id
       and rank > old.rank;
  end if;
  return old;
end;
$$;

create trigger places_close_rank_gap
  after delete on public.places
  for each row execute function public.places_close_rank_gap();

-- ---------------------------------------------------------------------------
-- comparisons
-- ---------------------------------------------------------------------------

create table public.comparisons (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  a_id       uuid not null,
  b_id       uuid not null,
  -- 'a' = a_id won, 'b' = b_id won, 'tie' = too close to call.
  result     text not null check (result in ('a', 'b', 'tie')),
  created_at timestamptz not null default now(),

  constraint comparisons_distinct_places check (a_id <> b_id),
  constraint comparisons_a_fkey foreign key (user_id, a_id)
    references public.places (user_id, id) on delete cascade,
  constraint comparisons_b_fkey foreign key (user_id, b_id)
    references public.places (user_id, id) on delete cascade
);

create index comparisons_user_id_idx on public.comparisons (user_id);
create index comparisons_a_id_idx on public.comparisons (a_id);
create index comparisons_b_id_idx on public.comparisons (b_id);

-- ---------------------------------------------------------------------------
-- user_preferences
-- ---------------------------------------------------------------------------

create table public.user_preferences (
  user_id      uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  default_city text,
  theme        text not null default 'system' check (theme in ('system', 'light', 'dark')),
  updated_at   timestamptz not null default now()
);

create trigger user_preferences_set_updated_at
  before update on public.user_preferences
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Row Level Security: every row belongs to exactly one user.
-- ---------------------------------------------------------------------------

alter table public.places enable row level security;
alter table public.comparisons enable row level security;
alter table public.user_preferences enable row level security;

create policy "Users read their own places"
  on public.places for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Users add their own places"
  on public.places for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Users update their own places"
  on public.places for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "Users delete their own places"
  on public.places for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users read their own comparisons"
  on public.comparisons for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Users delete their own comparisons"
  on public.comparisons for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users read their own preferences"
  on public.user_preferences for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Users add their own preferences"
  on public.user_preferences for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Users update their own preferences"
  on public.user_preferences for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------------
-- Privileges: nothing for anon; `rank` and `user_id` are never client-writable;
-- comparisons are only written by the ranking functions.
-- ---------------------------------------------------------------------------

revoke all on public.places, public.comparisons, public.user_preferences from anon;
revoke all on public.places, public.comparisons, public.user_preferences from authenticated;

grant select, delete on public.places to authenticated;
grant insert (name, cuisine, cuisine_group, specialty, area, address, lat, lng,
              price_level, status, visits, tags, note, photo_path, website, visited_on)
  on public.places to authenticated;
grant update (name, cuisine, cuisine_group, specialty, area, address, lat, lng,
              price_level, status, visits, tags, note, photo_path, website, visited_on)
  on public.places to authenticated;

grant select, delete on public.comparisons to authenticated;

grant select, insert, update on public.user_preferences to authenticated;

-- ---------------------------------------------------------------------------
-- Ranking functions (security definer: they own the rank writes, and check
-- ownership explicitly instead of relying on RLS).
-- ---------------------------------------------------------------------------

-- Places a 'been' place at p_rank (1-based), shifting the others, and records
-- the comparisons that justified it. Works for first placement and re-ranking.
-- p_comparisons: [{ "a_id": uuid, "b_id": uuid, "result": "a"|"b"|"tie" }, ...]
create or replace function public.set_place_rank(
  p_place_id    uuid,
  p_rank        integer,
  p_comparisons jsonb default '[]'::jsonb
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user  uuid := auth.uid();
  v_old   integer;
  v_count integer;
begin
  if v_user is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;

  -- Lock this user's ranked rows so concurrent placements serialize.
  perform 1 from public.places
   where user_id = v_user and (rank is not null or id = p_place_id)
     for update;

  select rank into v_old
    from public.places
   where id = p_place_id and user_id = v_user and status = 'been';
  if not found then
    raise exception 'Place not found, or not marked as been' using errcode = 'P0002';
  end if;

  -- Lift the place out of its current slot and close the gap.
  if v_old is not null then
    update public.places set rank = null where id = p_place_id;
    update public.places set rank = rank - 1
     where user_id = v_user and rank > v_old;
  end if;

  select count(*) into v_count
    from public.places
   where user_id = v_user and rank is not null;

  if p_rank is null or p_rank < 1 or p_rank > v_count + 1 then
    raise exception 'Rank % is out of range 1..%', p_rank, v_count + 1 using errcode = '22003';
  end if;

  -- Make room, then drop the place in.
  update public.places set rank = rank + 1
   where user_id = v_user and rank >= p_rank;
  update public.places set rank = p_rank where id = p_place_id;

  -- Record the comparisons. The composite foreign keys reject any place id
  -- that doesn't belong to this user.
  insert into public.comparisons (user_id, a_id, b_id, result)
  select v_user,
         (c ->> 'a_id')::uuid,
         (c ->> 'b_id')::uuid,
         c ->> 'result'
    from jsonb_array_elements(coalesce(p_comparisons, '[]'::jsonb)) as c;
end;
$$;

-- Removes a place from the ranking without deleting it (e.g. it closed), and
-- closes the gap. Its comparisons are kept so the order stays recomputable.
create or replace function public.unrank_place(p_place_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_old  integer;
begin
  if v_user is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;

  perform 1 from public.places
   where user_id = v_user and (rank is not null or id = p_place_id)
     for update;

  select rank into v_old
    from public.places
   where id = p_place_id and user_id = v_user;
  if not found then
    raise exception 'Place not found' using errcode = 'P0002';
  end if;

  if v_old is not null then
    update public.places set rank = null where id = p_place_id;
    update public.places set rank = rank - 1
     where user_id = v_user and rank > v_old;
  end if;
end;
$$;

revoke all on function public.set_place_rank(uuid, integer, jsonb) from public, anon;
revoke all on function public.unrank_place(uuid) from public, anon;
grant execute on function public.set_place_rank(uuid, integer, jsonb) to authenticated;
grant execute on function public.unrank_place(uuid) to authenticated;
