-- Demo verisi: arama ekranını (F-011) boş olmadan görebilmek için 5 antrenör.
--
-- YÜKLEMEK İÇİN: Supabase Dashboard → SQL Editor'a yapıştırıp çalıştırın.
--
-- SİLMEK İÇİN:
--   delete from auth.users where email like '%@seed.zindeo.local';
--   (profiles / trainers / work_locations cascade ile temizlenir)
--
-- Tüm demo hesapların şifresi: Seed1234!
-- Üretime ASLA yüklemeyin.
do $$
declare
  v record;
  uid uuid;
begin
  for v in
    select * from (values
      ('Deniz Kaya',    'Güç & Kondisyon', array['güç antrenmanı','fonksiyonel'],  8, 1200, 4.8, 24, 'İstanbul','Kadıköy', 'gym',       40.9903, 29.0270),
      ('Mert Aydın',    'Pilates',         array['pilates','postür'],              5,  900, 4.6, 11, 'İstanbul','Beşiktaş','studio',    41.0430, 29.0090),
      ('Selin Yıldız',  'Koşu',            array['koşu','dayanıklılık'],           6,  750, 4.9, 37, 'İstanbul','Sarıyer', 'outdoor',   41.1670, 29.0570),
      ('Burak Şahin',   'Kilo Yönetimi',   array['kilo verme','beslenme'],        10, 1500, 4.4,  8, 'Ankara',  'Çankaya', 'home_visit',39.9080, 32.8540),
      ('Elif Demir',    'Yoga',            array['yoga','esneklik'],               4,  650, 5.0,  3, 'İzmir',   'Karşıyaka','studio',   38.4600, 27.1200)
    ) as t(ad, uzmanlik, spec, tecrube, ucret, puan, puan_sayi, sehir, ilce, nokta_tip, lat, lng)
  loop
    uid := gen_random_uuid();
    insert into auth.users (id, instance_id, aud, role, email, encrypted_password,
      email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change_token_new, email_change,
      email_change_token_current, phone_change, phone_change_token, reauthentication_token)
    values (uid, '00000000-0000-0000-0000-000000000000','authenticated','authenticated',
      lower(translate(replace(v.ad,' ','.'),'çğıöşüÇĞİÖŞÜ','cgiosuCGIOSU')) || '@seed.zindeo.local',
      crypt('Seed1234!', gen_salt('bf')), now(), '{"provider":"email"}',
      json_build_object('full_name', v.ad)::jsonb, now(), now(),
      '','','','','','','','');

    update public.profiles
      set full_name = v.ad, role = 'trainer', city = v.sehir, district = v.ilce
      where id = uid;

    insert into public.trainers (id, bio, specialties, experience_years, hourly_rate,
                                 is_verified, is_listed, rating_avg, rating_count)
    values (uid, v.uzmanlik || ' odaklı çalışıyorum.', v.spec, v.tecrube, v.ucret,
            true, true, v.puan, v.puan_sayi);

    insert into public.work_locations (trainer_id, type, name, city, district, lat, lng, is_primary)
    values (uid, v.nokta_tip::public.work_location_type, v.uzmanlik || ' Noktası',
            v.sehir, v.ilce, v.lat, v.lng, true);

    -- Haftalık müsaitlik (F-021): Pzt–Cmt 09:00–18:00, birincil noktada
    insert into public.trainer_availability (trainer_id, weekday, start_time, end_time, work_location_id)
    select uid, wd, time '09:00', time '18:00',
           (select id from public.work_locations where trainer_id = uid limit 1)
    from generate_series(1, 6) as wd;  -- 1=Pzt ... 6=Cmt (0=Pazar kapalı)
  end loop;
end $$;

select count(*) as eklenen_antrenor from public.trainers;
