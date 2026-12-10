-- Inside the subquery, a bare "name" resolved to cards.name, so the policies
-- allowed removing photos of live cards. Qualify the storage object name.
drop policy "orphan card photos can be read for removal" on storage.objects;
drop policy "orphan card photos can be removed" on storage.objects;

create policy "orphan card photos can be read for removal"
  on storage.objects for select
  to anon, authenticated
  using (
    bucket_id = 'cards'
    and not exists (
      select 1 from public.cards c
      where c.id::text = (storage.foldername(storage.objects.name))[1]
    )
  );

create policy "orphan card photos can be removed"
  on storage.objects for delete
  to anon, authenticated
  using (
    bucket_id = 'cards'
    and not exists (
      select 1 from public.cards c
      where c.id::text = (storage.foldername(storage.objects.name))[1]
    )
  );
