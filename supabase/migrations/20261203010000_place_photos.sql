-- Private photos of places. Files live at <user id>/<photo id>.jpg, with a
-- small square at <user id>/<photo id>-thumb.jpg. The app shrinks and re-encodes
-- them before upload, so only modest JPEGs are ever accepted.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('place-photos', 'place-photos', false, 2097152, array['image/jpeg']);

-- Owner-only: the first folder is the user's id. No update policy, because a
-- changed photo is a new file (so cached copies never go stale).
create policy "Users read their own place photos"
  on storage.objects for select to authenticated
  using (bucket_id = 'place-photos'
         and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Users add their own place photos"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'place-photos'
              and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Users delete their own place photos"
  on storage.objects for delete to authenticated
  using (bucket_id = 'place-photos'
         and (storage.foldername(name))[1] = (select auth.uid())::text);

-- A place can only point at its owner's folder.
alter table public.places
  add constraint places_photo_path_owned
  check (photo_path is null
         or photo_path ~ ('^' || user_id::text || '/[0-9a-f-]{36}\.jpg$'));
