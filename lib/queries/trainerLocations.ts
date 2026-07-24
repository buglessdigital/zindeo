// F-012 / F-015: Harita için koordinatlı antrenör çalışma noktaları.
//
// Arama sorgusundan (queries/trainers.ts) ayrı: burada her çalışma noktası
// bir harita işaretçisi olur, o yüzden lat/lng zorunlu ve düz bir liste
// istiyoruz — antrenör başına değil, nokta başına.

import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import type { WorkLocationType } from "@/types";

export type TrainerPin = {
  locationId: string;
  trainerId: string;
  type: WorkLocationType;
  name: string;
  city: string | null;
  district: string | null;
  lat: number;
  lng: number;
  trainer: {
    fullName: string | null;
    avatarUrl: string | null;
    hourlyRate: number | null;
    currency: string;
    ratingAvg: number;
    ratingCount: number;
    isVerified: boolean;
    specialties: string[];
  };
};

const SELECT = `
  id, type, name, city, district, lat, lng,
  trainer:trainers!inner(
    id, hourly_rate, currency, rating_avg, rating_count, is_verified, specialties, is_listed,
    profile:profiles!inner(full_name, avatar_url)
  )
`;

// Supabase'in join sonucu için ara tip (iç içe profile ile)
type Row = {
  id: string;
  type: WorkLocationType;
  name: string;
  city: string | null;
  district: string | null;
  lat: number | null;
  lng: number | null;
  trainer: {
    id: string;
    hourly_rate: number | null;
    currency: string;
    rating_avg: number;
    rating_count: number;
    is_verified: boolean;
    specialties: string[];
    is_listed: boolean;
    profile: { full_name: string | null; avatar_url: string | null };
  };
};

async function fetchPins(city: string | null): Promise<TrainerPin[]> {
  let q = supabase
    .from("work_locations")
    .select(SELECT)
    .not("lat", "is", null)
    .not("lng", "is", null);

  if (city) q = q.eq("city", city);

  const { data, error } = await q.limit(200);
  if (error) throw error;

  const rows = (data ?? []) as unknown as Row[];

  return rows
    // Listelenmemiş antrenörlerin noktaları haritada görünmemeli.
    .filter((r) => r.trainer.is_listed && r.lat != null && r.lng != null)
    .map((r) => ({
      locationId: r.id,
      trainerId: r.trainer.id,
      type: r.type,
      name: r.name,
      city: r.city,
      district: r.district,
      lat: r.lat as number,
      lng: r.lng as number,
      trainer: {
        fullName: r.trainer.profile.full_name,
        avatarUrl: r.trainer.profile.avatar_url,
        hourlyRate: r.trainer.hourly_rate,
        currency: r.trainer.currency,
        ratingAvg: r.trainer.rating_avg,
        ratingCount: r.trainer.rating_count,
        isVerified: r.trainer.is_verified,
        specialties: r.trainer.specialties,
      },
    }));
}

export function useTrainerPins(city: string | null) {
  return useQuery({
    queryKey: ["trainer-pins", city],
    queryFn: () => fetchPins(city),
  });
}
