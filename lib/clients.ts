// F-022: Antrenörün müşterileri randevulardan türetilir.
// Ayrı tablo yok — müşteri = antrenörle en az bir (iptal olmayan) randevusu
// olan sporcu. Bu dosya saf toplama mantığı, test edilebilir.

import type { TrainerBooking } from "@/lib/queries/trainerBookings";

export type Client = {
  athleteId: string;
  fullName: string | null;
  avatarUrl: string | null;
  /** İptal olmayan toplam seans. */
  sessionCount: number;
  /** Tamamlanan/onaylı seanslardan toplam gelir. */
  totalSpent: number;
  currency: string;
  /** En yakın gelecekteki onaylı seans (varsa). */
  nextSessionAt: string | null;
  /** En son geçmiş seans (varsa). */
  lastSessionAt: string | null;
};

const CANCELLED = new Set([
  "cancelled_by_athlete",
  "cancelled_by_trainer",
  "no_show",
]);

export function deriveClients(
  bookings: TrainerBooking[],
  now = new Date(),
): Client[] {
  const nowMs = now.getTime();
  const map = new Map<string, Client>();

  for (const b of bookings) {
    if (CANCELLED.has(b.status)) continue;

    let c = map.get(b.athleteId);
    if (!c) {
      c = {
        athleteId: b.athleteId,
        fullName: b.athlete.fullName,
        avatarUrl: b.athlete.avatarUrl,
        sessionCount: 0,
        totalSpent: 0,
        currency: b.currency,
        nextSessionAt: null,
        lastSessionAt: null,
      };
      map.set(b.athleteId, c);
    }

    c.sessionCount += 1;
    if (b.status === "confirmed" || b.status === "completed") {
      c.totalSpent += b.price ?? 0;
    }

    const startMs = new Date(b.startsAt).getTime();
    if (startMs >= nowMs) {
      // gelecekteki seanslardan en yakını
      if (!c.nextSessionAt || startMs < new Date(c.nextSessionAt).getTime()) {
        c.nextSessionAt = b.startsAt;
      }
    } else {
      // geçmiş seanslardan en yenisi
      if (!c.lastSessionAt || startMs > new Date(c.lastSessionAt).getTime()) {
        c.lastSessionAt = b.startsAt;
      }
    }
  }

  // Yaklaşan seansı olanlar önce, sonra ada göre
  return [...map.values()].sort((a, b) => {
    if (a.nextSessionAt && !b.nextSessionAt) return -1;
    if (!a.nextSessionAt && b.nextSessionAt) return 1;
    return (a.fullName ?? "").localeCompare(b.fullName ?? "", "tr");
  });
}
