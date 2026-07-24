-- Zindeo — başlangıç şeması
-- Kapsam: README "Sırada ne var" maddesi 1'de adı geçen temel tablolar
--         + F-026 (sertifika doğrulama) ve F-021 (takvim) için gerekli olanlar.
-- Not: profiles.role NULL olabilir — kullanıcı auth ile kayıt olduğunda henüz
--      rol seçmemiş olur (F-004 rol seçimi girişten SONRA gelir).

-- ============================================================
-- 1. Eklentiler
-- ============================================================
create extension if not exists btree_gist;

-- ============================================================
-- 2. Enum tipleri
-- ============================================================
create type public.user_role           as enum ('athlete', 'trainer');
create type public.work_location_type  as enum ('gym', 'studio', 'outdoor', 'home_visit');
create type public.subscription_plan   as enum ('free', 'pro', 'max');
create type public.subscription_status as enum ('trialing', 'active', 'past_due', 'cancelled');
create type public.booking_status      as enum ('pending', 'confirmed', 'completed',
                                                'cancelled_by_athlete', 'cancelled_by_trainer', 'no_show');
create type public.verification_status as enum ('pending', 'approved', 'rejected');
create type public.fitness_level       as enum ('beginner', 'intermediate', 'advanced');

-- ============================================================
-- 3. Ortak yardımcılar
-- ============================================================
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ============================================================
-- 4. profiles — auth.users ile 1:1
-- ============================================================
create table public.profiles (
  id                   uuid primary key references auth.users(id) on delete cascade,
  role                 public.user_role,
  full_name            text,
  avatar_url           text,
  phone                text,
  birth_date           date,
  city                 text,
  district             text,
  onboarding_completed boolean not null default false,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);

create index profiles_role_idx on public.profiles (role);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Yeni auth kaydında profil satırını otomatik aç (F-001–F-003)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name'),
    coalesce(new.raw_user_meta_data->>'avatar_url', new.raw_user_meta_data->>'picture')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================
-- 5. athletes — Sporcu Modülü (F-010–F-016)
-- ============================================================
create table public.athletes (
  id           uuid primary key references public.profiles(id) on delete cascade,
  goals        text[] not null default '{}',
  level        public.fitness_level,
  height_cm    numeric(5,1) check (height_cm > 0),
  weight_kg    numeric(5,1) check (weight_kg > 0),
  health_notes text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create trigger athletes_set_updated_at
  before update on public.athletes
  for each row execute function public.set_updated_at();

-- ============================================================
-- 6. trainers — PT Modülü (F-020–F-026)
-- ============================================================
create table public.trainers (
  id                   uuid primary key references public.profiles(id) on delete cascade,
  bio                  text,
  specialties          text[] not null default '{}',
  experience_years     int check (experience_years >= 0),
  hourly_rate          numeric(10,2) check (hourly_rate >= 0),
  currency             char(3) not null default 'TRY',
  session_duration_min int not null default 60 check (session_duration_min > 0),
  is_verified          boolean not null default false,  -- F-026 onayı geçti mi
  is_listed            boolean not null default false,  -- aramada görünsün mü (F-011)
  rating_avg           numeric(3,2) not null default 0,
  rating_count         int not null default 0,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);

create index trainers_listed_idx     on public.trainers (is_listed) where is_listed;
create index trainers_specialty_idx  on public.trainers using gin (specialties);

create trigger trainers_set_updated_at
  before update on public.trainers
  for each row execute function public.set_updated_at();

-- ============================================================
-- 7. trainer_certificates — F-026 sertifika/lisans doğrulama
-- ============================================================
create table public.trainer_certificates (
  id           uuid primary key default gen_random_uuid(),
  trainer_id   uuid not null references public.trainers(id) on delete cascade,
  title        text not null,
  issuer       text,
  issued_at    date,
  expires_at   date,
  document_url text,
  status       public.verification_status not null default 'pending',
  reviewed_at  timestamptz,
  review_note  text,
  created_at   timestamptz not null default now()
);

create index trainer_certificates_trainer_idx on public.trainer_certificates (trainer_id);

-- ============================================================
-- 8. work_locations — F-025 çalışma noktaları / F-015 konum eşleşmesi
-- ============================================================
create table public.work_locations (
  id         uuid primary key default gen_random_uuid(),
  trainer_id uuid not null references public.trainers(id) on delete cascade,
  type       public.work_location_type not null,
  name       text not null,
  address    text,
  city       text,
  district   text,
  lat        double precision check (lat between -90 and 90),
  lng        double precision check (lng between -180 and 180),
  is_primary boolean not null default false,
  created_at timestamptz not null default now()
);

create index work_locations_trainer_idx on public.work_locations (trainer_id);
create index work_locations_geo_idx     on public.work_locations (lat, lng);
create unique index work_locations_one_primary_idx
  on public.work_locations (trainer_id) where is_primary;

-- ============================================================
-- 9. trainer_availability — F-021 takvim / haftalık müsaitlik
-- ============================================================
create table public.trainer_availability (
  id               uuid primary key default gen_random_uuid(),
  trainer_id       uuid not null references public.trainers(id) on delete cascade,
  weekday          smallint not null check (weekday between 0 and 6),  -- 0 = Pazar
  start_time       time not null,
  end_time         time not null,
  work_location_id uuid references public.work_locations(id) on delete set null,
  created_at       timestamptz not null default now(),
  constraint trainer_availability_time_order check (end_time > start_time)
);

create index trainer_availability_trainer_idx on public.trainer_availability (trainer_id, weekday);

-- ============================================================
-- 10. bookings — Rezervasyon
-- ============================================================
create table public.bookings (
  id                  uuid primary key default gen_random_uuid(),
  athlete_id          uuid not null references public.athletes(id) on delete cascade,
  trainer_id          uuid not null references public.trainers(id) on delete cascade,
  work_location_id    uuid references public.work_locations(id) on delete set null,
  starts_at           timestamptz not null,
  ends_at             timestamptz not null,
  status              public.booking_status not null default 'pending',
  price               numeric(10,2) check (price >= 0),
  currency            char(3) not null default 'TRY',
  note                text,
  cancellation_reason text,
  cancelled_at        timestamptz,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  constraint bookings_time_order check (ends_at > starts_at)
);

create index bookings_trainer_idx on public.bookings (trainer_id, starts_at desc);
create index bookings_athlete_idx on public.bookings (athlete_id, starts_at desc);

-- Aynı PT için çakışan aktif rezervasyonu veritabanı seviyesinde engelle
alter table public.bookings
  add constraint bookings_no_overlap
  exclude using gist (
    trainer_id with =,
    tstzrange(starts_at, ends_at) with &&
  ) where (status in ('pending', 'confirmed'));

create trigger bookings_set_updated_at
  before update on public.bookings
  for each row execute function public.set_updated_at();

-- ============================================================
-- 11. reviews — PT puanlama (F-011 sıralama/filtreleme için)
-- ============================================================
create table public.reviews (
  id         uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references public.bookings(id) on delete cascade,
  athlete_id uuid not null references public.athletes(id) on delete cascade,
  trainer_id uuid not null references public.trainers(id) on delete cascade,
  rating     smallint not null check (rating between 1 and 5),
  comment    text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index reviews_trainer_idx on public.reviews (trainer_id);

create trigger reviews_set_updated_at
  before update on public.reviews
  for each row execute function public.set_updated_at();

-- trainers.rating_avg / rating_count önbelleğini güncel tut
create or replace function public.sync_trainer_rating()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  target uuid := coalesce(new.trainer_id, old.trainer_id);
begin
  update public.trainers t
  set rating_avg   = coalesce(r.avg_rating, 0),
      rating_count = coalesce(r.cnt, 0)
  from (
    select avg(rating)::numeric(3,2) as avg_rating, count(*) as cnt
    from public.reviews
    where trainer_id = target
  ) r
  where t.id = target;
  return null;
end;
$$;

create trigger reviews_sync_rating
  after insert or update or delete on public.reviews
  for each row execute function public.sync_trainer_rating();

-- ============================================================
-- 12. subscriptions — PT abonelikleri (P-01 free / P-02 pro / P-03 max)
-- ============================================================
create table public.subscriptions (
  id                   uuid primary key default gen_random_uuid(),
  trainer_id           uuid not null references public.trainers(id) on delete cascade,
  plan                 public.subscription_plan not null default 'free',
  status               public.subscription_status not null default 'active',
  started_at           timestamptz not null default now(),
  current_period_end   timestamptz,
  cancel_at_period_end boolean not null default false,
  provider             text,      -- 'revenuecat' | 'iyzico' | ... (ödeme sağlayıcı netleşince)
  provider_ref         text,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);

create unique index subscriptions_one_active_idx
  on public.subscriptions (trainer_id)
  where status in ('trialing', 'active');

create trigger subscriptions_set_updated_at
  before update on public.subscriptions
  for each row execute function public.set_updated_at();
