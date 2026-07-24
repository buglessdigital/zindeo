// F-013: Sporcunun kendi randevuları.
// RLS zaten yalnızca katılımcıya (athlete_id = auth.uid) satırları gösterir.

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import type { BookingStatus, WorkLocationType } from "@/types";

export type MyBooking = {
  id: string;
  startsAt: string;
  endsAt: string;
  status: BookingStatus;
  price: number | null;
  currency: string;
  trainer: {
    id: string;
    fullName: string | null;
    avatarUrl: string | null;
  };
  location: {
    name: string;
    type: WorkLocationType;
    district: string | null;
  } | null;
  /** Tamamlanan seans değerlendirildiyse dolu (F-016). */
  reviewId: string | null;
  reviewRating: number | null;
};

const SELECT = `
  id, starts_at, ends_at, status, price, currency,
  trainer:trainers!bookings_trainer_id_fkey(
    id, profile:profiles!inner(full_name, avatar_url)
  ),
  location:work_locations(name, type, district),
  review:reviews(id, rating)
`;

type Row = {
  id: string;
  starts_at: string;
  ends_at: string;
  status: BookingStatus;
  price: number | null;
  currency: string;
  trainer: {
    id: string;
    profile: { full_name: string | null; avatar_url: string | null };
  };
  location: { name: string; type: WorkLocationType; district: string | null } | null;
  review: { id: string; rating: number } | null;
};

async function fetchMyBookings(athleteId: string): Promise<MyBooking[]> {
  const { data, error } = await supabase
    .from("bookings")
    .select(SELECT)
    .eq("athlete_id", athleteId)
    .order("starts_at", { ascending: false });

  if (error) throw error;

  return ((data ?? []) as unknown as Row[]).map((r) => ({
    id: r.id,
    startsAt: r.starts_at,
    endsAt: r.ends_at,
    status: r.status,
    price: r.price,
    currency: r.currency,
    trainer: {
      id: r.trainer.id,
      fullName: r.trainer.profile.full_name,
      avatarUrl: r.trainer.profile.avatar_url,
    },
    location: r.location,
    reviewId: r.review?.id ?? null,
    reviewRating: r.review?.rating ?? null,
  }));
}

export function useMyBookings(athleteId: string | undefined) {
  return useQuery({
    queryKey: ["my-bookings", athleteId],
    queryFn: () => fetchMyBookings(athleteId as string),
    enabled: !!athleteId,
  });
}

/** Sporcu kendi randevusunu iptal eder (pending veya confirmed). */
export function useCancelBooking(athleteId: string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (bookingId: string) => {
      const { error } = await supabase
        .from("bookings")
        .update({
          status: "cancelled_by_athlete",
          cancelled_at: new Date().toISOString(),
        })
        .eq("id", bookingId);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["my-bookings", athleteId] });
      // İptal edilen saat tekrar müsait olabilir
      qc.invalidateQueries({ queryKey: ["busy-slots"] });
    },
  });
}
