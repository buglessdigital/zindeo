// Rezervasyon slot hesaplama — saf fonksiyon, UI'dan bağımsız test edilebilir.
//
// Bir gün için: antrenörün o güne ait müsaitlik pencerelerinden seans süresi
// adımıyla slotlar üretir; geçmiş saatleri ve mevcut randevularla çakışanları
// "dolu" işaretler.

export type AvailabilityWindow = {
  /** Gün içi dakika: "09:00" → 540 */
  startMinutes: number;
  endMinutes: number;
};

/** Epoch ms cinsinden meşgul aralık [start, end). */
export type BusyInterval = { start: number; end: number };

export type Slot = {
  start: Date;
  end: Date;
  available: boolean;
};

/** "09:00" veya "09:00:00" → 540 (dakika). Geçersizse null. */
export function parseTimeToMinutes(t: string): number | null {
  const m = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(t.trim());
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) return null;
  return h * 60 + min;
}

function overlaps(aStart: number, aEnd: number, bStart: number, bEnd: number): boolean {
  return aStart < bEnd && bStart < aEnd;
}

export function generateSlots(params: {
  /** Hedef takvim günü (yerel). Saat bileşeni yok sayılır. */
  date: Date;
  windows: AvailabilityWindow[];
  sessionMinutes: number;
  /** Mevcut randevular (pending/confirmed) epoch ms aralıkları. */
  busy: BusyInterval[];
  /** Şu an — geçmiş slotları elemek için. */
  now: Date;
  /** Slotun en az bu kadar süre ilerde olması (dk). Varsayılan 0. */
  leadMinutes?: number;
}): Slot[] {
  const { date, windows, sessionMinutes, busy, now, leadMinutes = 0 } = params;
  if (sessionMinutes <= 0) return [];

  const y = date.getFullYear();
  const mo = date.getMonth();
  const d = date.getDate();
  const earliest = now.getTime() + leadMinutes * 60_000;

  const slots: Slot[] = [];

  for (const w of windows) {
    for (
      let m = w.startMinutes;
      m + sessionMinutes <= w.endMinutes;
      m += sessionMinutes
    ) {
      // Yerel takvim gününde, gün içi dakikadan gerçek Date kur
      const start = new Date(y, mo, d, 0, 0, 0, 0);
      start.setMinutes(m);
      const end = new Date(start.getTime() + sessionMinutes * 60_000);

      const inPast = start.getTime() < earliest;
      const clash = busy.some((b) =>
        overlaps(start.getTime(), end.getTime(), b.start, b.end),
      );

      slots.push({ start, end, available: !inPast && !clash });
    }
  }

  return slots.sort((a, b) => a.start.getTime() - b.start.getTime());
}
