// Uygulama genelinde kullanılan tipler.
//
// Kaynak: `types/database.ts` — bu dosya Supabase şemasından OTOMATİK üretilir,
// elle düzenlemeyin. Şema değiştikten sonra yeniden üretmek için:
//
//   npx supabase gen types typescript --project-id ukfyszilrfdrnszdhbgb > types/database.ts
//
// Aşağıdakiler sadece okunabilirlik için kısaltma (alias). Böylece ekranlarda
// `Database["public"]["Tables"]["trainers"]["Row"]` yazmak zorunda kalmıyoruz.

import type { Database } from "./database";

type Tables = Database["public"]["Tables"];
type Enums = Database["public"]["Enums"];

// ---- Enum'lar ----
export type UserRole = Enums["user_role"];                     // athlete | trainer
export type WorkLocationType = Enums["work_location_type"];    // gym | studio | outdoor | home_visit
export type SubscriptionPlan = Enums["subscription_plan"];     // free | pro | max — P-01 / P-02 / P-03
export type SubscriptionStatus = Enums["subscription_status"];
export type BookingStatus = Enums["booking_status"];
export type VerificationStatus = Enums["verification_status"];
export type FitnessLevel = Enums["fitness_level"];

// ---- Satır tipleri (okuma) ----
export type Profile = Tables["profiles"]["Row"];
export type Athlete = Tables["athletes"]["Row"];
export type Trainer = Tables["trainers"]["Row"];
export type TrainerCertificate = Tables["trainer_certificates"]["Row"];  // F-026
export type WorkLocation = Tables["work_locations"]["Row"];              // F-025
export type TrainerAvailability = Tables["trainer_availability"]["Row"]; // F-021
export type Booking = Tables["bookings"]["Row"];
export type Review = Tables["reviews"]["Row"];
export type Subscription = Tables["subscriptions"]["Row"];

// ---- Yazma tipleri ----
export type ProfileInsert = Tables["profiles"]["Insert"];
export type ProfileUpdate = Tables["profiles"]["Update"];
export type TrainerInsert = Tables["trainers"]["Insert"];
export type TrainerUpdate = Tables["trainers"]["Update"];
export type AthleteInsert = Tables["athletes"]["Insert"];
export type AthleteUpdate = Tables["athletes"]["Update"];
export type WorkLocationInsert = Tables["work_locations"]["Insert"];
export type BookingInsert = Tables["bookings"]["Insert"];
export type BookingUpdate = Tables["bookings"]["Update"];

// ---- Birleşik görünümler ----
// F-011 arama sonucu: PT + profil bilgisi + çalışma noktaları birlikte gelir.
export type TrainerWithProfile = Trainer & {
  profile: Profile;
  work_locations: WorkLocation[];
};

export type { Database };
