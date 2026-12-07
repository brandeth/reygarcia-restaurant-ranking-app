-- Tastemap moves out of `public` into its own schema, so it can share a hosted
-- Supabase project with other apps (each in its own schema) without clashing
-- table or function names. Tables keep their data, constraints, indexes,
-- policies, triggers and grants when moved. Functions whose bodies name
-- `public.places` are recreated in the new schema; the others just move.
--
-- Still shared with any other app in the project: auth (users and sign-in
-- settings) and storage (the `place-photos` bucket and its policies).
-- The schema must be in the Data API's exposed schemas (config.jsonc locally,
-- Project Settings → Data API when hosted).

create schema tastemap;
grant usage on schema tastemap to anon, authenticated, service_role;

alter table public.places set schema tastemap;
alter table public.comparisons set schema tastemap;
alter table public.user_preferences set schema tastemap;

-- No table names in its body: moving it keeps both triggers that use it.
alter function public.set_updated_at() set schema tastemap;

-- ---------------------------------------------------------------------------
-- Closing the rank gap after deletes (per statement, see 20261203000000).
-- ---------------------------------------------------------------------------

drop trigger places_close_rank_gap on tastemap.places;
drop function public.places_close_rank_gap();

create function tastemap.places_close_rank_gap()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update tastemap.places p
     set rank = numbered.new_rank
    from (
      select id,
             row_number() over (partition by user_id order by rank)::integer as new_rank
        from tastemap.places
       where rank is not null
         and user_id in (select user_id from deleted_places where rank is not null)
    ) numbered
   where p.id = numbered.id
     and p.rank is distinct from numbered.new_rank;
  return null;
end;
$$;

create trigger places_close_rank_gap
  after delete on tastemap.places
  referencing old table as deleted_places
  for each statement execute function tastemap.places_close_rank_gap();

-- ---------------------------------------------------------------------------
-- Ranking functions (unchanged apart from the schema; see 20261202000000).
-- ---------------------------------------------------------------------------

drop function public.set_place_rank(uuid, integer, jsonb);
drop function public.unrank_place(uuid);

create function tastemap.set_place_rank(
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
  perform 1 from tastemap.places
   where user_id = v_user and (rank is not null or id = p_place_id)
     for update;

  select rank into v_old
    from tastemap.places
   where id = p_place_id and user_id = v_user and status = 'been';
  if not found then
    raise exception 'Place not found, or not marked as been' using errcode = 'P0002';
  end if;

  -- Lift the place out of its current slot and close the gap.
  if v_old is not null then
    update tastemap.places set rank = null where id = p_place_id;
    update tastemap.places set rank = rank - 1
     where user_id = v_user and rank > v_old;
  end if;

  select count(*) into v_count
    from tastemap.places
   where user_id = v_user and rank is not null;

  if p_rank is null or p_rank < 1 or p_rank > v_count + 1 then
    raise exception 'Rank % is out of range 1..%', p_rank, v_count + 1 using errcode = '22003';
  end if;

  -- Make room, then drop the place in.
  update tastemap.places set rank = rank + 1
   where user_id = v_user and rank >= p_rank;
  update tastemap.places set rank = p_rank where id = p_place_id;

  -- Record the comparisons. The composite foreign keys reject any place id
  -- that doesn't belong to this user.
  insert into tastemap.comparisons (user_id, a_id, b_id, result)
  select v_user,
         (c ->> 'a_id')::uuid,
         (c ->> 'b_id')::uuid,
         c ->> 'result'
    from jsonb_array_elements(coalesce(p_comparisons, '[]'::jsonb)) as c;
end;
$$;

create function tastemap.unrank_place(p_place_id uuid)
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

  perform 1 from tastemap.places
   where user_id = v_user and (rank is not null or id = p_place_id)
     for update;

  select rank into v_old
    from tastemap.places
   where id = p_place_id and user_id = v_user;
  if not found then
    raise exception 'Place not found' using errcode = 'P0002';
  end if;

  if v_old is not null then
    update tastemap.places set rank = null where id = p_place_id;
    update tastemap.places set rank = rank - 1
     where user_id = v_user and rank > v_old;
  end if;
end;
$$;

revoke all on function tastemap.set_place_rank(uuid, integer, jsonb) from public, anon;
revoke all on function tastemap.unrank_place(uuid) from public, anon;
grant execute on function tastemap.set_place_rank(uuid, integer, jsonb) to authenticated;
grant execute on function tastemap.unrank_place(uuid) to authenticated;
