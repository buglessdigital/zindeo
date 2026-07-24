// F-025: Antrenörün kendi düzenlenebilir profili.
// profiles + trainers + work_locations + availability tek okuma; alan bazlı
// güncelleme mutasyonları. RLS her tabloda "kendi satırı" yazmaya izin verir.

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import type { WorkLocationType } from "@/types";

export type MyTrainerProfile = {
  fullName: string | null;
  city: string | null;
  district: string | null;
  avatarUrl: string | null;
  bio: string | null;
  specialties: string[];
  hourlyRate: number | null;
  sessionDurationMin: number;
  experienceYears: number | null;
  isListed: boolean;
  isVerified: boolean;
  workLocations: {
    id: string;
    type: WorkLocationType;
    name: string;
    city: string | null;
    district: string | null;
    lat: number | null;
    lng: number | null;
    isPrimary: boolean;
  }[];
  availability: {
    id: string;
    weekday: number;
    startTime: string;
    endTime: string;
    workLocationId: string | null;
  }[];
};

const SELECT = `
  bio, specialties, hourly_rate, session_duration_min, experience_years,
  is_listed, is_verified,
  profile:profiles!inner(full_name, city, district, avatar_url),
  work_locations(id, type, name, city, district, lat, lng, is_primary),
  trainer_availability(id, weekday, start_time, end_time, work_location_id)
`;

export function useMyTrainerProfile(trainerId: string | undefined) {
  return useQuery({
    queryKey: ["my-trainer-profile", trainerId],
    enabled: !!trainerId,
    queryFn: async (): Promise<MyTrainerProfile> => {
      const { data, error } = await supabase
        .from("trainers")
        .select(SELECT)
        .eq("id", trainerId as string)
        .single();
      if (error) throw error;

      const r = data as unknown as {
        bio: string | null;
        specialties: string[];
        hourly_rate: number | null;
        session_duration_min: number;
        experience_years: number | null;
        is_listed: boolean;
        is_verified: boolean;
        profile: {
          full_name: string | null;
          city: string | null;
          district: string | null;
          avatar_url: string | null;
        };
        work_locations: {
          id: string;
          type: WorkLocationType;
          name: string;
          city: string | null;
          district: string | null;
          lat: number | null;
          lng: number | null;
          is_primary: boolean;
        }[];
        trainer_availability: {
          id: string;
          weekday: number;
          start_time: string;
          end_time: string;
          work_location_id: string | null;
        }[];
      };

      return {
        fullName: r.profile.full_name,
        city: r.profile.city,
        district: r.profile.district,
        avatarUrl: r.profile.avatar_url,
        bio: r.bio,
        specialties: r.specialties,
        hourlyRate: r.hourly_rate,
        sessionDurationMin: r.session_duration_min,
        experienceYears: r.experience_years,
        isListed: r.is_listed,
        isVerified: r.is_verified,
        workLocations: r.work_locations
          .map((w) => ({
            id: w.id,
            type: w.type,
            name: w.name,
            city: w.city,
            district: w.district,
            lat: w.lat,
            lng: w.lng,
            isPrimary: w.is_primary,
          }))
          .sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary)),
        availability: r.trainer_availability
          .map((a) => ({
            id: a.id,
            weekday: a.weekday,
            startTime: a.start_time,
            endTime: a.end_time,
            workLocationId: a.work_location_id,
          }))
          .sort((a, b) => a.weekday - b.weekday || a.startTime.localeCompare(b.startTime)),
      };
    },
  });
}

// ---- Mutasyonlar ----

export type SaveProfileInput = {
  fullName: string;
  city: string;
  district: string;
  bio: string;
  specialties: string[];
  hourlyRate: number | null;
  sessionDurationMin: number;
  experienceYears: number | null;
};

export function useSaveTrainerProfile(trainerId: string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: SaveProfileInput) => {
      if (!trainerId) throw new Error("Oturum yok");

      const { error: pErr } = await supabase
        .from("profiles")
        .update({
          full_name: input.fullName || null,
          city: input.city || null,
          district: input.district || null,
        })
        .eq("id", trainerId);
      if (pErr) throw pErr;

      const { error: tErr } = await supabase
        .from("trainers")
        .update({
          bio: input.bio || null,
          specialties: input.specialties,
          hourly_rate: input.hourlyRate,
          session_duration_min: input.sessionDurationMin,
          experience_years: input.experienceYears,
        })
        .eq("id", trainerId);
      if (tErr) throw tErr;
    },
    onSuccess: () => invalidateProfile(qc, trainerId),
  });
}

/** Aramada görünürlüğü aç/kapat (yayınla). */
export function useSetListed(trainerId: string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (isListed: boolean) => {
      if (!trainerId) throw new Error("Oturum yok");
      const { error } = await supabase
        .from("trainers")
        .update({ is_listed: isListed })
        .eq("id", trainerId);
      if (error) throw error;
    },
    onSuccess: () => {
      invalidateProfile(qc, trainerId);
      qc.invalidateQueries({ queryKey: ["trainers"] });
    },
  });
}

function invalidateProfile(
  qc: ReturnType<typeof useQueryClient>,
  trainerId: string | undefined,
) {
  qc.invalidateQueries({ queryKey: ["my-trainer-profile", trainerId] });
  qc.invalidateQueries({ queryKey: ["trainer-detail", trainerId] });
  qc.invalidateQueries({ queryKey: ["trainers"] });
  qc.invalidateQueries({ queryKey: ["trainer-pins"] });
}

// ---- Çalışma noktaları (F-025) ----

export type WorkLocationInput = {
  type: WorkLocationType;
  name: string;
  city: string;
  district: string;
  lat: number | null;
  lng: number | null;
};

export function useSaveWorkLocation(trainerId: string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      input,
    }: {
      id: string | null; // null = yeni
      input: WorkLocationInput;
    }) => {
      if (!trainerId) throw new Error("Oturum yok");
      const row = {
        type: input.type,
        name: input.name,
        city: input.city || null,
        district: input.district || null,
        lat: input.lat,
        lng: input.lng,
      };
      if (id) {
        const { error } = await supabase.from("work_locations").update(row).eq("id", id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("work_locations")
          .insert({ ...row, trainer_id: trainerId });
        if (error) throw error;
      }
    },
    onSuccess: () => invalidateProfile(qc, trainerId),
  });
}

export function useDeleteWorkLocation(trainerId: string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("work_locations").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => invalidateProfile(qc, trainerId),
  });
}

// ---- Müsaitlik (F-021 / F-025) ----

export type AvailabilityInput = {
  weekday: number;
  startTime: string; // "09:00"
  endTime: string;
};

export function useAddAvailability(trainerId: string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: AvailabilityInput) => {
      if (!trainerId) throw new Error("Oturum yok");
      const { error } = await supabase.from("trainer_availability").insert({
        trainer_id: trainerId,
        weekday: input.weekday,
        start_time: input.startTime,
        end_time: input.endTime,
      });
      if (error) throw error;
    },
    onSuccess: () => invalidateProfile(qc, trainerId),
  });
}

export function useDeleteAvailability(trainerId: string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("trainer_availability").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => invalidateProfile(qc, trainerId),
  });
}
