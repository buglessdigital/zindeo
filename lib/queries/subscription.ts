// P-01/02/03: Antrenör aboneliği.
//
// GÜVENLİK UYARISI: Şu an plan değişikliği doğrudan istemciden yazılıyor
// (iskelet). Ödeme sağlayıcısı (RevenueCat/iyzico) entegre edilince plan/status
// yazma yetkisi RLS'ten alınıp yalnızca webhook'un kullandığı service_role'a
// bırakılmalı — aksi halde kullanıcı ödemeden kendini 'max' plana yükseltir.
// (bkz. 20260723000002_rls_policies.sql içindeki not)

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import type { SubscriptionPlan, SubscriptionStatus } from "@/types";

export type CurrentSubscription = {
  id: string;
  plan: SubscriptionPlan;
  status: SubscriptionStatus;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
};

async function fetchSubscription(
  trainerId: string,
): Promise<CurrentSubscription | null> {
  const { data, error } = await supabase
    .from("subscriptions")
    .select("id, plan, status, current_period_end, cancel_at_period_end")
    .eq("trainer_id", trainerId)
    .in("status", ["trialing", "active"])
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  return {
    id: data.id,
    plan: data.plan,
    status: data.status,
    currentPeriodEnd: data.current_period_end,
    cancelAtPeriodEnd: data.cancel_at_period_end,
  };
}

export function useSubscription(trainerId: string | undefined) {
  return useQuery({
    queryKey: ["subscription", trainerId],
    queryFn: () => fetchSubscription(trainerId as string),
    enabled: !!trainerId,
  });
}

export function useChangePlan(trainerId: string | undefined) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({
      plan,
      current,
    }: {
      plan: SubscriptionPlan;
      current: CurrentSubscription | null;
    }) => {
      if (!trainerId) throw new Error("Oturum bulunamadı");

      // Aktif satır varsa güncelle, yoksa oluştur. (Ödeme entegrasyonunda bu
      // adımın tamamı webhook'a taşınacak.)
      if (current) {
        const { error } = await supabase
          .from("subscriptions")
          .update({ plan, cancel_at_period_end: false })
          .eq("id", current.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("subscriptions").insert({
          trainer_id: trainerId,
          plan,
          status: "active",
        });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["subscription", trainerId] });
    },
  });
}
