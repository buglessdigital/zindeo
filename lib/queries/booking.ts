// F-013: Rezervasyon akışı sorguları.

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import type { WorkLocationType } from "@/types";

export type BookingTrainerInfo = {
  id: string;
  fullName: string | null;
  avatarUrl: string | null;
  hourlyRate: number | null;
  currency: string;
  sessionDurationMin: number;
  workLocations: {
    id: string;
    type: WorkLocationType;
    name: string;
    district: string | null;
  }[];
  availability: {
    weekday: number; // 0=Pazar ... 6=Cmt
    startTime: string; // "09:00:00"
    endTime: string;
    workLocationId: string | null;
  }[];
};

const SELECT = `
  id, hourly_rate, currency, session_duration_min,
  profile:profiles!inner(full_name, avatar_url),
  work_locations(id, type, name, district),
  trainer_availability(weekday, start_time, end_time, work_location_id)
`;

type Row = {
  id: string;
  hourly_rate: number | null;
  currency: string;
  session_duration_min: number;
  profile: { full_name: string | null; avatar_url: string | null };
  work_locations: {
    id: string;
    type: WorkLocationType;
    name: string;
    district: string | null;
  }[];
  trainer_availability: {
    weekday: number;
    start_time: string;
    end_time: string;
    work_location_id: string | null;
  }[];
};

async function fetchTrainerInfo(id: string): Promise<BookingTrainerInfo | null> {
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
    fullName: r.profile.full_name,
    avatarUrl: r.profile.avatar_url,
    hourlyRate: r.hourly_rate,
    currency: r.currency,
    sessionDurationMin: r.session_duration_min,
    workLocations: r.work_locations,
    availability: r.trainer_availability.map((a) => ({
      weekday: a.weekday,
      startTime: a.start_time,
      endTime: a.end_time,
      workLocationId: a.work_location_id,
    })),
  };
}

export function useBookingTrainerInfo(id: string | undefined) {
  return useQuery({
    queryKey: ["booking-trainer", id],
    queryFn: () => fetchTrainerInfo(id as string),
    enabled: !!id,
  });
}

export type BusyInterval = { start: number; end: number };

async function fetchBusy(
  trainerId: string,
  from: Date,
  to: Date,
): Promise<BusyInterval[]> {
  const { data, error } = await supabase.rpc("trainer_busy_slots", {
    p_trainer_id: trainerId,
    p_from: from.toISOString(),
    p_to: to.toISOString(),
  });
  if (error) throw error;

  return ((data ?? []) as { starts_at: string; ends_at: string }[]).map((b) => ({
    start: new Date(b.starts_at).getTime(),
    end: new Date(b.ends_at).getTime(),
  }));
}

/** Görünen tarih aralığındaki dolu slotlar. */
export function useBusySlots(trainerId: string | undefined, from: Date, to: Date) {
  return useQuery({
    queryKey: ["busy-slots", trainerId, from.toISOString(), to.toISOString()],
    queryFn: () => fetchBusy(trainerId as string, from, to),
    enabled: !!trainerId,
  });
}

export type CreateBookingInput = {
  athleteId: string;
  trainerId: string;
  workLocationId: string | null;
  start: Date;
  end: Date;
  price: number | null;
  currency: string;
};

/** Slotun az önce dolduğunu (exclusion_violation) çağırana bildirmek için. */
export class SlotTakenError extends Error {
  constructor() {
    super("Bu saat az önce doldu. Lütfen başka bir saat seç.");
    this.name = "SlotTakenError";
  }
}

export function useCreateBooking() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (input: CreateBookingInput) => {
      const { data, error } = await supabase
        .from("bookings")
        .insert({
          athlete_id: input.athleteId,
          trainer_id: input.trainerId,
          work_location_id: input.workLocationId,
          starts_at: input.start.toISOString(),
          ends_at: input.end.toISOString(),
          price: input.price,
          currency: input.currency,
          status: "pending",
        })
        .select("id")
        .single();

      if (error) {
        // bookings_no_overlap exclusion kısıtı — slot arada doldu
        if (error.code === "23P01") throw new SlotTakenError();
        throw error;
      }
      return data;
    },
    onSuccess: (_data, input) => {
      // Dolu slotlar ve sporcunun randevu listesi tazelensin
      qc.invalidateQueries({ queryKey: ["busy-slots", input.trainerId] });
      qc.invalidateQueries({ queryKey: ["my-bookings"] });
    },
  });
}
