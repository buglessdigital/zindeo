// Antrenör detay ekranı için tam profil.
//
// Arama/harita sorgularından ayrı: burada tek antrenörün her şeyini çekiyoruz —
// biyografi, tüm çalışma noktaları, ONAYLI sertifikalar (F-026) ve son yorumlar.

import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import type { WorkLocationType } from "@/types";

export type TrainerDetail = {
  id: string;
  bio: string | null;
  specialties: string[];
  experienceYears: number | null;
  hourlyRate: number | null;
  currency: string;
  sessionDurationMin: number;
  isVerified: boolean;
  ratingAvg: number;
  ratingCount: number;
  profile: {
    fullName: string | null;
    avatarUrl: string | null;
    city: string | null;
    district: string | null;
  };
  workLocations: {
    id: string;
    type: WorkLocationType;
    name: string;
    city: string | null;
    district: string | null;
  }[];
  certificates: {
    id: string;
    title: string;
    issuer: string | null;
  }[];
  reviews: {
    id: string;
    rating: number;
    comment: string | null;
    createdAt: string;
    athleteName: string | null;
  }[];
};

const SELECT = `
  id, bio, specialties, experience_years, hourly_rate, currency,
  session_duration_min, is_verified, rating_avg, rating_count,
  profile:profiles!inner(full_name, avatar_url, city, district),
  work_locations(id, type, name, city, district),
  trainer_certificates(id, title, issuer, status),
  reviews(
    id, rating, comment, created_at,
    athlete:athletes!reviews_athlete_id_fkey(
      profile:profiles!athletes_id_fkey(full_name)
    )
  )
`;

type Row = {
  id: string;
  bio: string | null;
  specialties: string[];
  experience_years: number | null;
  hourly_rate: number | null;
  currency: string;
  session_duration_min: number;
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
    id: string;
    type: WorkLocationType;
    name: string;
    city: string | null;
    district: string | null;
  }[];
  trainer_certificates: {
    id: string;
    title: string;
    issuer: string | null;
    status: string;
  }[];
  reviews: {
    id: string;
    rating: number;
    comment: string | null;
    created_at: string;
    athlete: { profile: { full_name: string | null } | null } | null;
  }[];
};

async function fetchDetail(id: string): Promise<TrainerDetail | null> {
  const { data, error } = await supabase
    .from("trainers")
    .select(SELECT)
    .eq("id", id)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  const r = data as unknown as Row;

  return {
    id: r.id,
    bio: r.bio,
    specialties: r.specialties,
    experienceYears: r.experience_years,
    hourlyRate: r.hourly_rate,
    currency: r.currency,
    sessionDurationMin: r.session_duration_min,
    isVerified: r.is_verified,
    ratingAvg: r.rating_avg,
    ratingCount: r.rating_count,
    profile: {
      fullName: r.profile.full_name,
      avatarUrl: r.profile.avatar_url,
      city: r.profile.city,
      district: r.profile.district,
    },
    workLocations: r.work_locations,
    // RLS onaylanmamış sertifikaları yabancılardan gizler ama emin olmak için
    // istemcide de yalnızca onaylıları gösteriyoruz.
    certificates: r.trainer_certificates
      .filter((c) => c.status === "approved")
      .map(({ id, title, issuer }) => ({ id, title, issuer })),
    reviews: [...r.reviews]
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .slice(0, 5)
      .map((rev) => ({
        id: rev.id,
        rating: rev.rating,
        comment: rev.comment,
        createdAt: rev.created_at,
        athleteName: rev.athlete?.profile?.full_name ?? null,
      })),
  };
}

export function useTrainerDetail(id: string | undefined) {
  return useQuery({
    queryKey: ["trainer-detail", id],
    queryFn: () => fetchDetail(id as string),
    enabled: !!id,
  });
}
