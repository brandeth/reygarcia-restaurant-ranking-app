-- Ranking + RLS regression checks. Runs inside a transaction and rolls back.
-- Every line of output should start with PASS:
--   docker exec -i supabase_db_restaurant-ranking-app psql -U postgres -d postgres -q < supabase/checks/ranking-and-rls.sql 2>&1 | grep NOTICE

begin;
set local search_path = tastemap, public, extensions;
insert into auth.users (id, email, aud, role) values
 ('00000000-0000-0000-0000-00000000000a','a@test.local','authenticated','authenticated'),
 ('00000000-0000-0000-0000-00000000000b','b@test.local','authenticated','authenticated');
set local role authenticated;

do $$
declare
  ua constant text := '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';
  ub constant text := '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}';
  p1 uuid; p2 uuid; p3 uuid; w1 uuid; b1 uuid; n int; order_txt text;
begin
  perform set_config('request.jwt.claims', ua, true);
  insert into places (name, status) values ('P1','been') returning id into p1;
  insert into places (name, status) values ('P2','been') returning id into p2;
  insert into places (name, status) values ('P3','been') returning id into p3;
  insert into places (name, status) values ('W1','want') returning id into w1;

  begin update places set rank = 1 where id = p1; raise notice 'FAIL direct rank update allowed';
  exception when insufficient_privilege then raise notice 'PASS direct rank update denied'; end;

  begin insert into places (name, status, rank) values ('X','been',1); raise notice 'FAIL insert with rank allowed';
  exception when insufficient_privilege then raise notice 'PASS insert with rank denied'; end;

  begin insert into comparisons (a_id, b_id, result) values (p1, p2, 'a'); raise notice 'FAIL direct comparison insert allowed';
  exception when insufficient_privilege then raise notice 'PASS direct comparison insert denied'; end;

  perform set_place_rank(p1, 1);
  perform set_place_rank(p2, 2, jsonb_build_array(jsonb_build_object('a_id',p1,'b_id',p2,'result','a')));
  perform set_place_rank(p3, 1, jsonb_build_array(
    jsonb_build_object('a_id',p3,'b_id',p1,'result','a'),
    jsonb_build_object('a_id',p3,'b_id',p2,'result','tie')));
  select string_agg(name || '#' || rank, ' ' order by rank) into order_txt from places where rank is not null;
  select count(*) into n from comparisons;
  raise notice '% insert at top: % | comparisons=%', case when order_txt = 'P3#1 P1#2 P2#3' and n = 3 then 'PASS' else 'FAIL' end, order_txt, n;

  perform set_place_rank(p2, 1);
  select string_agg(name || '#' || rank, ' ' order by rank) into order_txt from places where rank is not null;
  raise notice '% re-rank #3 to #1: %', case when order_txt = 'P2#1 P3#2 P1#3' then 'PASS' else 'FAIL' end, order_txt;

  perform set_place_rank(p2, 3);
  select string_agg(name || '#' || rank, ' ' order by rank) into order_txt from places where rank is not null;
  raise notice '% re-rank #1 to #3: %', case when order_txt = 'P3#1 P1#2 P2#3' then 'PASS' else 'FAIL' end, order_txt;

  begin perform set_place_rank(p1, 5); raise notice 'FAIL out-of-range rank accepted';
  exception when numeric_value_out_of_range then raise notice 'PASS out-of-range rank rejected'; end;

  begin perform set_place_rank(w1, 1); raise notice 'FAIL want place ranked';
  exception when no_data_found then raise notice 'PASS want place cannot be ranked'; end;

  begin update places set status = 'want' where id = p2; raise notice 'FAIL ranked place switched to want';
  exception when check_violation then raise notice 'PASS ranked place cannot become want without unranking'; end;

  perform unrank_place(p1);
  select string_agg(name || '#' || rank, ' ' order by rank) into order_txt from places where rank is not null;
  raise notice '% unrank closes gap: %', case when order_txt = 'P3#1 P2#2' then 'PASS' else 'FAIL' end, order_txt;

  update places set status = 'want' where id = p1;
  raise notice 'PASS unranked place can switch to want';

  delete from places where id = p3;
  select string_agg(name || '#' || rank, ' ' order by rank) into order_txt from places where rank is not null;
  select count(*) into n from comparisons;
  raise notice '% delete closes gap and cascades comparisons: % | comparisons=%', case when order_txt = 'P2#1' and n = 1 then 'PASS' else 'FAIL' end, order_txt, n;

  -- Several ranked places deleted in one statement (P2 is #1 here).
  insert into places (name, status) values ('M1','been'), ('M2','been'), ('M3','been'), ('M4','been');
  perform set_place_rank((select id from places where name = 'M1'), 1);
  perform set_place_rank((select id from places where name = 'M2'), 2);
  perform set_place_rank((select id from places where name = 'M3'), 3);
  perform set_place_rank((select id from places where name = 'M4'), 5);
  delete from places where name in ('M1', 'M2', 'M3');
  set constraints all immediate;
  set constraints all deferred;
  select string_agg(name || '#' || rank, ' ' order by rank) into order_txt from places where rank is not null;
  raise notice '% multi-row delete keeps ranks contiguous: %', case when order_txt = 'P2#1 M4#2' then 'PASS' else 'FAIL' end, order_txt;
  delete from places where name = 'M4';

  perform set_config('request.jwt.claims', ub, true);
  select count(*) into n from places;
  raise notice '% user B sees none of user A places (%)', case when n = 0 then 'PASS' else 'FAIL' end, n;
  select count(*) into n from comparisons;
  raise notice '% user B sees none of user A comparisons (%)', case when n = 0 then 'PASS' else 'FAIL' end, n;

  update places set name = 'hacked' where id = p2;
  get diagnostics n = row_count;
  raise notice '% user B cannot update user A place (rows=%)', case when n = 0 then 'PASS' else 'FAIL' end, n;

  delete from places where id = p2;
  get diagnostics n = row_count;
  raise notice '% user B cannot delete user A place (rows=%)', case when n = 0 then 'PASS' else 'FAIL' end, n;

  begin perform set_place_rank(p2, 1); raise notice 'FAIL user B ranked user A place';
  exception when no_data_found then raise notice 'PASS user B cannot rank user A place'; end;

  begin perform unrank_place(p2); raise notice 'FAIL user B unranked user A place';
  exception when no_data_found then raise notice 'PASS user B cannot unrank user A place'; end;

  insert into places (name, status) values ('B1','been') returning id into b1;
  begin
    perform set_place_rank(b1, 1, jsonb_build_array(jsonb_build_object('a_id',b1,'b_id',p2,'result','a')));
    raise notice 'FAIL user B recorded a comparison against user A place';
  exception when foreign_key_violation then raise notice 'PASS comparison against another user place rejected'; end;

  begin insert into places (user_id, name, status) values ('00000000-0000-0000-0000-00000000000a','spoof','want');
    raise notice 'FAIL user B inserted a row owned by user A';
  exception when insufficient_privilege then raise notice 'PASS user B cannot insert rows for user A'; end;

  perform set_config('request.jwt.claims', '', true);
  begin perform set_place_rank(b1, 1); raise notice 'FAIL ranking without auth';
  exception when insufficient_privilege then raise notice 'PASS ranking requires auth'; end;
end $$;

-- Photos: owner-only files, and places can only point at their owner's folder.
do $$
declare
  ua constant text := '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';
  ub constant text := '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}';
  own constant text := '00000000-0000-0000-0000-00000000000a/11111111-1111-4111-8111-111111111111.jpg';
  other constant text := '00000000-0000-0000-0000-00000000000b/11111111-1111-4111-8111-111111111111.jpg';
  pid uuid; n int;
begin
  perform set_config('request.jwt.claims', ua, true);

  insert into storage.objects (bucket_id, name) values ('place-photos', own);
  select count(*) into n from storage.objects where bucket_id = 'place-photos';
  if n = 1 then raise notice 'PASS owner can add and read their photo'; else raise notice 'FAIL owner sees % photos', n; end if;

  begin insert into storage.objects (bucket_id, name) values ('place-photos', other); raise notice 'FAIL photo added to another user''s folder';
  exception when insufficient_privilege then raise notice 'PASS cannot add a photo to another user''s folder'; end;

  insert into places (name, status, photo_path) values ('Photo', 'want', own) returning id into pid;
  raise notice 'PASS place can point at its owner''s photo';

  begin update places set photo_path = other where id = pid; raise notice 'FAIL place points at another user''s photo';
  exception when check_violation then raise notice 'PASS place cannot point at another user''s photo'; end;

  perform set_config('request.jwt.claims', ub, true);
  select count(*) into n from storage.objects where bucket_id = 'place-photos';
  if n = 0 then raise notice 'PASS other users cannot see the photo'; else raise notice 'FAIL other user sees % photos', n; end if;
end $$;

reset role;
set local role anon;
do $$ begin
  begin perform count(*) from tastemap.places; raise notice 'FAIL anon can read places';
  exception when insufficient_privilege then raise notice 'PASS anon cannot read places'; end;
  if (select count(*) from storage.objects where bucket_id = 'place-photos') = 0
  then raise notice 'PASS anon cannot see photos'; else raise notice 'FAIL anon can see photos'; end if;
  begin perform tastemap.set_place_rank(gen_random_uuid(), 1); raise notice 'FAIL anon can call set_place_rank';
  exception when insufficient_privilege then raise notice 'PASS anon cannot call set_place_rank'; end;
end $$;

-- Tastemap lives in its own schema, so it can share a project with other apps.
reset role;
do $$ begin
  if not exists (select 1 from information_schema.tables
                  where table_schema = 'public' and table_name in ('places', 'comparisons', 'user_preferences'))
     and not exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                      where n.nspname = 'public'
                        and p.proname in ('set_place_rank', 'unrank_place', 'places_close_rank_gap', 'set_updated_at'))
  then raise notice 'PASS nothing of Tastemap left in public';
  else raise notice 'FAIL Tastemap tables or functions still in public'; end if;
end $$;
rollback;
