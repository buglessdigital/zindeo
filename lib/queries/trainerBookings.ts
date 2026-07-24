// F-021: Antrenörün randevuları + onay/red.
// RLS: bookings satırları trainer_id = auth.uid ile görünür; güncelleme
// bookings_update_participants ile antrenöre açık.

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import type { BookingStatus, WorkLocationType } from "@/types";

export type TrainerBooking = {
  id: string;
  athleteId: string;
  startsAt: string;
  endsAt: string;
  status: BookingStatus;
  price: number | null;
  currency: string;
  athlete: {
    fullName: string | null;
    avatarUrl: string | null;
  };
  location: {
    name: string;
    type: WorkLocationType;
    district: string | null;
  } | null;
};

const SELECT = `
  id, athlete_id, starts_at, ends_at, status, price, currency,
  athlete:athletes!bookings_athlete_id_fkey(
    profile:profiles!athletes_id_fkey(full_name, avatar_url)
  ),
  location:work_locations(name, type, district)
`;

type Row = {
  id: string;
  athlete_id: string;
  starts_at: string;
  ends_at: string;
  status: BookingStatus;
  price: number | null;
  currency: string;
  athlete: { profile: { full_name: string | null; avatar_url: string | null } | null } | null;
  location: { name: string; type: WorkLocationType; district: string | null } | null;
};

async function fetchTrainerBookings(trainerId: string): Promise<TrainerBooking[]> {
  const { data, error } = await supabase
    .from("bookings")
    .select(SELECT)
    .eq("trainer_id", trainerId)
    .order("starts_at", { ascending: true });

  if (error) throw error;

  return ((data ?? []) as unknown as Row[]).map((r) => ({
    id: r.id,
    athleteId: r.athlete_id,
    startsAt: r.starts_at,
    endsAt: r.ends_at,
    status: r.status,
    price: r.price,
    currency: r.currency,
    athlete: {
      fullName: r.athlete?.profile?.full_name ?? null,
      avatarUrl: r.athlete?.profile?.avatar_url ?? null,
    },
    location: r.location,
  }));
}

export function useTrainerBookings(trainerId: string | undefined) {
  return useQuery({
    queryKey: ["trainer-bookings", trainerId],
    queryFn: () => fetchTrainerBookings(trainerId as string),
    enabled: !!trainerId,
  });
}

type StatusUpdate = "confirmed" | "cancelled_by_trainer" | "completed";

export function useUpdateBookingStatus(trainerId: string | undefined) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: StatusUpdate }) => {
      const patch: { status: StatusUpdate; cancelled_at?: string } = { status };
      if (status === "cancelled_by_trainer") patch.cancelled_at = new Date().toISOString();

      const { error } = await supabase.from("bookings").update(patch).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["trainer-bookings", trainerId] });
      // Sporcu tarafındaki liste ve dolu-slotlar da değişti olabilir
      qc.invalidateQueries({ queryKey: ["busy-slots"] });
    },
  });
}
