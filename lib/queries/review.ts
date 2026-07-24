// F-016: Değerlendirme gönderme.
// reviews.booking_id benzersiz — seans başına tek yorum. RLS yalnızca
// TAMAMLANMIŞ kendi seansına insert'e izin verir. Insert sonrası
// sync_trainer_rating trigger'ı antrenörün rating_avg/count'unu günceller.

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";

export type SubmitReviewInput = {
  bookingId: string;
  athleteId: string;
  trainerId: string;
  rating: number; // 1..5
  comment: string | null;
};

export function useSubmitReview() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: SubmitReviewInput) => {
      const { error } = await supabase.from("reviews").insert({
        booking_id: input.bookingId,
        athlete_id: input.athleteId,
        trainer_id: input.trainerId,
        rating: input.rating,
        comment: input.comment,
      });
      if (error) throw error;
    },
    onSuccess: (_data, input) => {
      qc.invalidateQueries({ queryKey: ["my-bookings"] });
      // Antrenörün puanı değişti — detay ve arama tazelensin
      qc.invalidateQueries({ queryKey: ["trainer-detail", input.trainerId] });
      qc.invalidateQueries({ queryKey: ["trainers"] });
    },
  });
}
