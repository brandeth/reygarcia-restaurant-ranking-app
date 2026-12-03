-- Deleting several ranked places in one statement failed with a duplicate rank:
-- the row-level trigger compared against each row's original rank, which
-- earlier rows in the same statement had already shifted. Renumber once per
-- statement instead, which is correct for any number of deleted rows.

drop trigger places_close_rank_gap on public.places;

create or replace function public.places_close_rank_gap()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.places p
     set rank = numbered.new_rank
    from (
      select id,
             row_number() over (partition by user_id order by rank)::integer as new_rank
        from public.places
       where rank is not null
         and user_id in (select user_id from deleted_places where rank is not null)
    ) numbered
   where p.id = numbered.id
     and p.rank is distinct from numbered.new_rank;
  return null;
end;
$$;

create trigger places_close_rank_gap
  after delete on public.places
  referencing old table as deleted_places
  for each statement execute function public.places_close_rank_gap();
