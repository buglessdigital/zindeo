// F-011 / F-015: Antrenör arama sorgusu.
//
// Görev dağılımı:
//   Sunucu tarafı  → is_listed, şehir eşleşmesi (F-015), sıralama, limit
//   İstemci tarafı → serbest metin ve çalışma noktası tipi
//
// Metin/tip filtreleri queryKey'de DEĞİL, select() içinde uygulanıyor: böylece
// kullanıcı yazarken veya çip seçerken ağa yeniden gidilmiyor, aynı aday
// kümesi üzerinde yeniden hesaplanıyor.

import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import type { WorkLocationType } from "@/types";

export type TrainerSearchResult = {
  id: string;
  bio: string | null;
  specialties: string[];
  experience_years: number | null;
  hourly_rate: number | null;
  currency: string;
  is_verified: boolean;
  rating_avg: number;
  rating_count: number;
  profile: {
    full_name: string | null;
    avatar_url: string | null;
    city: string | null;
    district: string | null;
  };
  work_locations: {
    type: WorkLocationType;
    name: string;
    city: string | null;
    district: string | null;
  }[];
};

export type SortKey = "rating" | "price_asc";

export type TrainerFilters = {
  /** Serbest metin: isim, uzmanlık veya biyografi. */
  query: string;
  /** Boş dizi = tüm çalışma noktası tipleri. */
  locationTypes: WorkLocationType[];
  /** Doluysa yalnızca bu şehirdeki antrenörler (F-015). */
  city: string | null;
  sort: SortKey;
};

const SELECT = `
  id, bio, specialties, experience_years, hourly_rate, currency,
  is_verified, rating_avg, rating_count,
  profile:profiles!inner(full_name, avatar_url, city, district),
  work_locations(type, name, city, district)
`;

function matchesText(t: TrainerSearchResult, q: string): boolean {
  if (!q) return true;
  const needle = q.toLocaleLowerCase("tr");
  const haystack = [t.profile.full_name ?? "", t.bio ?? "", ...t.specialties]
    .join(" ")
    .toLocaleLowerCase("tr");
  return haystack.includes(needle);
}

function matchesLocation(t: TrainerSearchResult, types: WorkLocationType[]): boolean {
  if (types.length === 0) return true;
  return t.work_locations.some((w) => types.includes(w.type));
}

/** Aday kümesini çeker — yalnızca sunucu tarafı filtreler uygulanır. */
async function fetchCandidates(
  city: string | null,
  sort: SortKey,
): Promise<TrainerSearchResult[]> {
  let q = supabase.from("trainers").select(SELECT).eq("is_listed", true);

  if (city) q = q.eq("profiles.city", city);

  q =
    sort === "price_asc"
      ? q.order("hourly_rate", { ascending: true, nullsFirst: false })
      : q.order("rating_avg", { ascending: false });

  // Antrenör sayısı büyüdüğünde metin araması bir Postgres fonksiyonuna
  // (full-text search + trigram indeksi) taşınmalı; bu limit o zamana kadar.
  const { data, error } = await q.limit(100);
  if (error) throw error;

  return (data ?? []) as unknown as TrainerSearchResult[];
}

export function useTrainerSearch(filters: TrainerFilters) {
  return useQuery({
    queryKey: ["trainers", filters.city, filters.sort],
    queryFn: () => fetchCandidates(filters.city, filters.sort),
    select: (rows) =>
      rows.filter(
        (t) =>
          matchesText(t, filters.query.trim()) &&
          matchesLocation(t, filters.locationTypes),
      ),
  });
}
