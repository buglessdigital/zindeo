// Enum değerlerinin kullanıcıya gösterilen karşılıkları.
// Veritabanı değerleri İngilizce, arayüz Türkçe — çeviri tek yerde dursun.

import type { WorkLocationType, BookingStatus, SubscriptionPlan } from "@/types";

export const workLocationLabel: Record<WorkLocationType, string> = {
  gym: "Salon",
  studio: "Stüdyo",
  outdoor: "Açık hava",
  home_visit: "Eve geliyor",
};

export const bookingStatusLabel: Record<BookingStatus, string> = {
  pending: "Onay bekliyor",
  confirmed: "Onaylandı",
  completed: "Tamamlandı",
  cancelled_by_athlete: "Sporcu iptal etti",
  cancelled_by_trainer: "Antrenör iptal etti",
  no_show: "Gelinmedi",
};

export const subscriptionPlanLabel: Record<SubscriptionPlan, string> = {
  free: "Ücretsiz",
  pro: "Pro",
  max: "Max",
};

/** 1200 → "₺1.200" */
export function formatPrice(amount: number | null, currency = "TRY"): string {
  if (amount == null) return "—";
  const symbol = currency === "TRY" ? "₺" : currency + " ";
  return symbol + Math.round(amount).toLocaleString("tr-TR");
}
