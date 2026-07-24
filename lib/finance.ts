// F-023: Antrenör finans özeti — randevulardan türetilir.
// Gelir = onaylı (confirmed) veya tamamlanmış (completed) seanslar.
// Bekleyen = henüz onaylanmamış (pending) — potansiyel gelir.

import type { TrainerBooking } from "@/lib/queries/trainerBookings";

export type MonthEarning = {
  /** "2026-07" — sıralama anahtarı */
  key: string;
  /** "Tem 2026" — gösterim */
  label: string;
  amount: number;
};

export type Transaction = {
  id: string;
  athleteName: string | null;
  at: string;
  amount: number;
  status: "confirmed" | "completed";
};

export type FinanceSummary = {
  thisMonthEarned: number;
  pendingAmount: number;
  totalEarned: number;
  currency: string;
  months: MonthEarning[]; // son 6 ay, eskiden yeniye
  transactions: Transaction[]; // gelir getiren seanslar, yeniden eskiye
};

const MONTHS_SHORT = [
  "Oca", "Şub", "Mar", "Nis", "May", "Haz",
  "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara",
];

const monthKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;

const monthLabel = (d: Date) => `${MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}`;

function isEarning(status: string): status is "confirmed" | "completed" {
  return status === "confirmed" || status === "completed";
}

export function buildFinanceSummary(
  bookings: TrainerBooking[],
  now = new Date(),
): FinanceSummary {
  const currency = bookings[0]?.currency ?? "TRY";
  const thisKey = monthKey(now);

  let thisMonthEarned = 0;
  let pendingAmount = 0;
  let totalEarned = 0;

  const byMonth = new Map<string, number>();
  const transactions: Transaction[] = [];

  for (const b of bookings) {
    const price = b.price ?? 0;
    if (b.status === "pending") {
      pendingAmount += price;
      continue;
    }
    if (!isEarning(b.status)) continue; // iptaller sayılmaz

    const start = new Date(b.startsAt);
    const key = monthKey(start);

    totalEarned += price;
    if (key === thisKey) thisMonthEarned += price;
    byMonth.set(key, (byMonth.get(key) ?? 0) + price);

    transactions.push({
      id: b.id,
      athleteName: b.athlete.fullName,
      at: b.startsAt,
      amount: price,
      status: b.status,
    });
  }

  // Son 6 ay (bu ay dahil), eskiden yeniye
  const months: MonthEarning[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push({
      key: monthKey(d),
      label: monthLabel(d),
      amount: byMonth.get(monthKey(d)) ?? 0,
    });
  }

  transactions.sort((a, b) => b.at.localeCompare(a.at));

  return {
    thisMonthEarned,
    pendingAmount,
    totalEarned,
    currency,
    months,
    transactions,
  };
}
