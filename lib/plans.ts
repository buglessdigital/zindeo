// Abonelik planları — P-01 (free) / P-02 (pro) / P-03 (max).
//
// UYARI: Fiyatlar ve özellikler PRD (zindeo_ozellikler.md) elimizde olmadığı
// için YER TUTUCU. Plan limitleri ve komisyon oranları netleşince güncellenmeli.

import type { SubscriptionPlan } from "@/types";

export type PlanDef = {
  plan: SubscriptionPlan;
  name: string;
  tagline: string;
  monthlyPrice: number; // TRY, yer tutucu
  features: string[];
  highlight?: boolean; // önerilen plan
};

export const PLANS: PlanDef[] = [
  {
    plan: "free",
    name: "Ücretsiz",
    tagline: "Başlangıç için",
    monthlyPrice: 0,
    features: [
      "Aramada listelen",
      "5 aktif müşteriye kadar",
      "Temel takvim",
    ],
  },
  {
    plan: "pro",
    name: "Pro",
    tagline: "Büyüyen antrenörler",
    monthlyPrice: 299,
    highlight: true,
    features: [
      "Sınırsız müşteri",
      "Finans raporları",
      "Randevu hatırlatmaları",
      "Çoklu çalışma noktası",
    ],
  },
  {
    plan: "max",
    name: "Max",
    tagline: "Profesyonel işletme",
    monthlyPrice: 599,
    features: [
      "Pro'daki her şey",
      "Aramada öne çıkma",
      "Gelişmiş analitik",
      "Düşük işlem komisyonu",
      "Öncelikli destek",
    ],
  },
];

export const PLAN_ORDER: Record<SubscriptionPlan, number> = {
  free: 0,
  pro: 1,
  max: 2,
};
