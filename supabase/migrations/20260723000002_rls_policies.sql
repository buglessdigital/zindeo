-- Zindeo — Row Level Security politikaları
-- Temel kural: trainers.id = athletes.id = profiles.id = auth.users.id
-- olduğu için sahiplik kontrolleri doğrudan `auth.uid()` ile yapılabiliyor.
--
-- Not: auth.uid() çağrıları (select auth.uid()) şeklinde sarmalandı —
-- böylece Postgres her satır için değil, sorgu başına bir kez değerlendirir.

-- ============================================================
-- Yardımcı: PT'nin bu sporcuyla rezervasyon ilişkisi var mı?
-- security definer → RLS özyinelemesini (recursion) önler.
-- ============================================================
create or replace function public.has_booking_with_athlete(p_athlete_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.bookings
    where athlete_id = p_athlete_id
      and trainer_id = auth.uid()
  );
$$;

-- ============================================================
-- RLS'i tüm tablolarda aç
-- ============================================================
alter table public.profiles             enable row level security;
alter table public.athletes             enable row level security;
alter table public.trainers             enable row level security;
alter table public.trainer_certificates enable row level security;
alter table public.work_locations       enable row level security;
alter table public.trainer_availability enable row level security;
alter table public.bookings             enable row level security;
alter table public.reviews              enable row level security;
alter table public.subscriptions        enable row level security;

-- ============================================================
-- profiles
-- Pazar yeri olduğu için giriş yapmış herkes profilleri okuyabilir
-- (sporcu PT'nin adını/fotoğrafını görmeli). Yazma yalnızca kendi satırına.
-- ============================================================
create policy "profiles_select_authenticated"
  on public.profiles for select to authenticated
  using (true);

create policy "profiles_insert_own"
  on public.profiles for insert to authenticated
  with check (id = (select auth.uid()));

create policy "profiles_update_own"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- ============================================================
-- athletes — hassas veri (sağlık notu, kilo/boy).
-- Sadece sporcunun kendisi + onunla rezervasyonu olan PT görebilir.
-- ============================================================
create policy "athletes_select_own_or_booked_trainer"
  on public.athletes for select to authenticated
  using (
    id = (select auth.uid())
    or public.has_booking_with_athlete(id)
  );

create policy "athletes_insert_own"
  on public.athletes for insert to authenticated
  with check (id = (select auth.uid()));

create policy "athletes_update_own"
  on public.athletes for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- ============================================================
-- trainers — vitrin verisi, giriş yapmış herkes okuyabilir (F-011 arama)
-- ============================================================
create policy "trainers_select_authenticated"
  on public.trainers for select to authenticated
  using (true);

create policy "trainers_insert_own"
  on public.trainers for insert to authenticated
  with check (id = (select auth.uid()));

create policy "trainers_update_own"
  on public.trainers for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- ============================================================
-- trainer_certificates — PT kendi sertifikalarını yönetir.
-- Diğer kullanıcılar yalnızca ONAYLI olanları görebilir.
-- ============================================================
create policy "certificates_select_own_or_approved"
  on public.trainer_certificates for select to authenticated
  using (
    trainer_id = (select auth.uid())
    or status = 'approved'
  );

create policy "certificates_insert_own"
  on public.trainer_certificates for insert to authenticated
  with check (trainer_id = (select auth.uid()));

create policy "certificates_update_own"
  on public.trainer_certificates for update to authenticated
  using (trainer_id = (select auth.uid()))
  with check (trainer_id = (select auth.uid()));

create policy "certificates_delete_own"
  on public.trainer_certificates for delete to authenticated
  using (trainer_id = (select auth.uid()));

-- ============================================================
-- work_locations — herkes okur (F-015 konum eşleşmesi), PT kendisininkini yönetir
-- ============================================================
create policy "work_locations_select_authenticated"
  on public.work_locations for select to authenticated
  using (true);

create policy "work_locations_insert_own"
  on public.work_locations for insert to authenticated
  with check (trainer_id = (select auth.uid()));

create policy "work_locations_update_own"
  on public.work_locations for update to authenticated
  using (trainer_id = (select auth.uid()))
  with check (trainer_id = (select auth.uid()));

create policy "work_locations_delete_own"
  on public.work_locations for delete to authenticated
  using (trainer_id = (select auth.uid()));

-- ============================================================
-- trainer_availability — sporcu boş saatleri görmeli
-- ============================================================
create policy "availability_select_authenticated"
  on public.trainer_availability for select to authenticated
  using (true);

create policy "availability_insert_own"
  on public.trainer_availability for insert to authenticated
  with check (trainer_id = (select auth.uid()));

create policy "availability_update_own"
  on public.trainer_availability for update to authenticated
  using (trainer_id = (select auth.uid()))
  with check (trainer_id = (select auth.uid()));

create policy "availability_delete_own"
  on public.trainer_availability for delete to authenticated
  using (trainer_id = (select auth.uid()));

-- ============================================================
-- bookings — yalnızca tarafları görür ve günceller
-- ============================================================
create policy "bookings_select_participants"
  on public.bookings for select to authenticated
  using (
    athlete_id = (select auth.uid())
    or trainer_id = (select auth.uid())
  );

-- Rezervasyonu sporcu oluşturur
create policy "bookings_insert_athlete"
  on public.bookings for insert to authenticated
  with check (athlete_id = (select auth.uid()));

-- İki taraf da durumu güncelleyebilir (onay / iptal / tamamlandı)
create policy "bookings_update_participants"
  on public.bookings for update to authenticated
  using (
    athlete_id = (select auth.uid())
    or trainer_id = (select auth.uid())
  )
  with check (
    athlete_id = (select auth.uid())
    or trainer_id = (select auth.uid())
  );

-- ============================================================
-- reviews — herkes okur; sporcu yalnızca TAMAMLANMIŞ kendi seansına yorum yazar
-- ============================================================
create policy "reviews_select_authenticated"
  on public.reviews for select to authenticated
  using (true);

create policy "reviews_insert_own_completed_booking"
  on public.reviews for insert to authenticated
  with check (
    athlete_id = (select auth.uid())
    and exists (
      select 1 from public.bookings b
      where b.id = booking_id
        and b.athlete_id = (select auth.uid())
        and b.trainer_id = reviews.trainer_id
        and b.status = 'completed'
    )
  );

create policy "reviews_update_own"
  on public.reviews for update to authenticated
  using (athlete_id = (select auth.uid()))
  with check (athlete_id = (select auth.uid()));

create policy "reviews_delete_own"
  on public.reviews for delete to authenticated
  using (athlete_id = (select auth.uid()));

-- ============================================================
-- subscriptions — PT yalnızca kendi aboneliğini görür.
-- UYARI: Ödeme sağlayıcısı entegre edilince plan/status yazma yetkisi
-- buradan alınıp yalnızca webhook'un kullandığı service_role'a bırakılmalı.
-- Aksi halde kullanıcı kendini 'max' plana yükseltebilir.
-- ============================================================
create policy "subscriptions_select_own"
  on public.subscriptions for select to authenticated
  using (trainer_id = (select auth.uid()));

create policy "subscriptions_insert_own"
  on public.subscriptions for insert to authenticated
  with check (trainer_id = (select auth.uid()));

create policy "subscriptions_update_own"
  on public.subscriptions for update to authenticated
  using (trainer_id = (select auth.uid()))
  with check (trainer_id = (select auth.uid()));
