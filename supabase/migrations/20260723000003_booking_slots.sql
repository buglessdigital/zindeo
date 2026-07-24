-- F-013: Rezervasyon slotları için meşgul aralık fonksiyonu.
--
-- Sorun: bookings RLS'i satırları yalnızca taraflara (athlete_id / trainer_id)
-- gösterir. Sporcu, randevu almak istediği antrenörün DOLU saatlerini göremez.
--
-- Çözüm: yalnızca zaman aralıklarını döndüren security-definer fonksiyon.
-- Kimlik, fiyat, not gibi hiçbir detay sızmaz — sadece "bu aralık dolu".

create or replace function public.trainer_busy_slots(
  p_trainer_id uuid,
  p_from timestamptz,
  p_to timestamptz
)
returns table (starts_at timestamptz, ends_at timestamptz)
language sql
security definer
stable
set search_path = public
as $$
  select b.starts_at, b.ends_at
  from public.bookings b
  where b.trainer_id = p_trainer_id
    and b.status in ('pending', 'confirmed')
    and b.starts_at < p_to
    and b.ends_at > p_from;
$$;

revoke all on function public.trainer_busy_slots(uuid, timestamptz, timestamptz) from public;
grant execute on function public.trainer_busy_slots(uuid, timestamptz, timestamptz) to authenticated;
