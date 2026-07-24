-- F-026: Sertifika/lisans belgeleri için Storage kovası.
--
-- Kova PRIVATE: belgeler kişisel evrak (diploma, lisans). Herkese açık URL
-- verilmez; okuma imzalı URL ile yapılır.
--
-- Dosya yolu düzeni: <trainer_id>/<dosya_adi>
-- Politikalar bu ilk klasör segmentini sahiplik kontrolü olarak kullanır.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'certificates',
  'certificates',
  false,
  5242880,  -- 5 MB
  array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
on conflict (id) do update
  set file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types,
      public = excluded.public;

-- Antrenör yalnızca kendi klasörüne yükler
drop policy if exists "certificates_insert_own" on storage.objects;
create policy "certificates_insert_own"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'certificates'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- Antrenör yalnızca kendi belgelerini okur
drop policy if exists "certificates_select_own" on storage.objects;
create policy "certificates_select_own"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'certificates'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- Kendi belgesini siler
drop policy if exists "certificates_delete_own" on storage.objects;
create policy "certificates_delete_own"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'certificates'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
