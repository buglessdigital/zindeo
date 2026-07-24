// F-014: Sporcu gelişim özeti — randevu geçmişinden türetilir.
//
// NOT: PRD (zindeo_ozellikler.md) elimizde olmadığı için "gelişim"in kesin
// tanımı belirsiz (kilo/ölçüm grafiği mi, antrenman logu mu?). Bu iskelet,
// var olan seans verisinden anlamlı bir özet çıkarır; ölçüm/hedef takibi
// PRD netleşince ayrı bir tabloyla eklenecek.

import type { MyBooking } from "@/lib/queries/myBookings";

export type ProgressStats = {
  completedCount: number;
  upcomingCount: number;
  totalMinutes: number;
  trainerCount: number;
  thisMonthCompleted: number;
  /** Tamamlanan son seanslar, yeniden eskiye. */
  recent: MyBooking[];
};

const CANCELLED = new Set([
  "cancelled_by_athlete",
  "cancelled_by_trainer",
  "no_show",
]);

export function buildProgressStats(
  bookings: MyBooking[],
  now = new Date(),
): ProgressStats {
  const nowMs = now.getTime();
  const thisYear = now.getFullYear();
  const thisMonth = now.getMonth();

  let completedCount = 0;
  let upcomingCount = 0;
  let totalMinutes = 0;
  let thisMonthCompleted = 0;
  const trainers = new Set<string>();
  const completed: MyBooking[] = [];

  for (const b of bookings) {
    if (CANCELLED.has(b.status)) continue;
    trainers.add(b.trainer.id);

    const start = new Date(b.startsAt);
    const end = new Date(b.endsAt);

    if (b.status === "completed") {
      completedCount += 1;
      totalMinutes += Math.max(0, (end.getTime() - start.getTime()) / 60000);
      if (start.getFullYear() === thisYear && start.getMonth() === thisMonth) {
        thisMonthCompleted += 1;
      }
      completed.push(b);
    } else if (
      (b.status === "confirmed" || b.status === "pending") &&
      end.getTime() >= nowMs
    ) {
      upcomingCount += 1;
    }
  }

  completed.sort((a, b) => b.startsAt.localeCompare(a.startsAt));

  return {
    completedCount,
    upcomingCount,
    totalMinutes,
    trainerCount: trainers.size,
    thisMonthCompleted,
    recent: completed.slice(0, 5),
  };
}

/** 90 → "1s 30dk", 60 → "1s", 45 → "45dk" */
export function formatDuration(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60);
  const m = Math.round(totalMinutes % 60);
  if (h === 0) return `${m}dk`;
  if (m === 0) return `${h}s`;
  return `${h}s ${m}dk`;
}
