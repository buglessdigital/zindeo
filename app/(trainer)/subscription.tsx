import { useState } from "react";
import { View, Text, ScrollView, ActivityIndicator, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/lib/auth";
import { colors } from "@/lib/theme";
import { formatPrice, subscriptionPlanLabel } from "@/lib/labels";
import { authErrorMessage } from "@/lib/auth-errors";
import { PLANS, PLAN_ORDER, type PlanDef } from "@/lib/plans";
import {
  useSubscription,
  useChangePlan,
  type CurrentSubscription,
} from "@/lib/queries/subscription";
import type { SubscriptionPlan } from "@/types";

// F-024 / P-01-02-03: Abonelik. Ödeme entegrasyonu YOK — iskelet plan seçimi.

function PlanCard({
  def,
  currentPlan,
  onSelect,
  busy,
}: {
  def: PlanDef;
  currentPlan: SubscriptionPlan;
  onSelect: () => void;
  busy: boolean;
}) {
  const isCurrent = def.plan === currentPlan;
  const isUpgrade = PLAN_ORDER[def.plan] > PLAN_ORDER[currentPlan];

  return (
    <Card selected={isCurrent} className={def.highlight && !isCurrent ? "border-lime/40" : ""}>
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center">
          <Text className="text-ink text-xl font-bold">{def.name}</Text>
          {def.highlight ? (
            <View className="bg-lime rounded-pill px-sm ml-sm">
              <Text className="text-onLime text-xs font-bold">ÖNERİLEN</Text>
            </View>
          ) : null}
        </View>
        {isCurrent ? (
          <View className="flex-row items-center">
            <Ionicons name="checkmark-circle" size={16} color={colors.lime} />
            <Text className="text-lime text-sm font-semibold ml-xs">Aktif</Text>
          </View>
        ) : null}
      </View>

      <Text className="text-inkMuted text-sm mt-xs">{def.tagline}</Text>

      <View className="flex-row items-end mt-md">
        <Text className="text-ink text-3xl font-bold">
          {def.monthlyPrice === 0 ? "Ücretsiz" : formatPrice(def.monthlyPrice)}
        </Text>
        {def.monthlyPrice > 0 ? (
          <Text className="text-inkMuted text-base ml-xs mb-xs">/ ay</Text>
        ) : null}
      </View>

      <View className="gap-sm mt-md">
        {def.features.map((f) => (
          <View key={f} className="flex-row items-center">
            <Ionicons name="checkmark" size={16} color={colors.lime} />
            <Text className="text-ink text-base ml-sm flex-1">{f}</Text>
          </View>
        ))}
      </View>

      {!isCurrent ? (
        <View className="mt-md">
          <Button
            label={isUpgrade ? `${def.name}'a yükselt` : `${def.name}'a geç`}
            variant={def.highlight ? "primary" : "secondary"}
            onPress={onSelect}
            loading={busy}
          />
        </View>
      ) : null}
    </Card>
  );
}

export default function TrainerSubscription() {
  const { session } = useAuth();
  const trainerId = session?.user.id;
  const { data: sub, isPending, isError, error, refetch } = useSubscription(trainerId);
  const changePlan = useChangePlan(trainerId);
  const [pendingPlan, setPendingPlan] = useState<SubscriptionPlan | null>(null);

  // Abonelik satırı yoksa varsayılan ücretsiz plan
  const currentPlan: SubscriptionPlan = sub?.plan ?? "free";
  const current: CurrentSubscription | null = sub ?? null;

  const select = (plan: SubscriptionPlan) => {
    const def = PLANS.find((p) => p.plan === plan);
    Alert.alert(
      `${def?.name} planına geç`,
      "Ödeme entegrasyonu henüz aktif değil. Bu, planı doğrudan değiştirir (test).",
      [
        { text: "Vazgeç", style: "cancel" },
        {
          text: "Devam",
          onPress: async () => {
            setPendingPlan(plan);
            try {
              await changePlan.mutateAsync({ plan, current });
            } catch (e) {
              Alert.alert("Plan değiştirilemedi", authErrorMessage(e));
            } finally {
              setPendingPlan(null);
            }
          },
        },
      ],
    );
  };

  if (isPending) {
    return (
      <View className="flex-1 bg-slate items-center justify-center">
        <ActivityIndicator color={colors.lime} />
      </View>
    );
  }

  if (isError) {
    return (
      <SafeAreaView className="flex-1 bg-slate items-center justify-center px-lg">
        <Ionicons name="cloud-offline-outline" size={40} color={colors.inkFaint} />
        <Text className="text-ink text-lg font-semibold mt-md text-center">
          Abonelik yüklenemedi
        </Text>
        <Text className="text-inkMuted text-base mt-xs text-center">
          {error instanceof Error ? error.message : "Bağlantını kontrol et."}
        </Text>
        <View className="mt-lg w-full">
          <Button label="Tekrar dene" variant="secondary" onPress={() => refetch()} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-slate">
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 24 }}
        showsVerticalScrollIndicator={false}
      >
        <Text className="text-ink text-3xl font-bold">Abonelik</Text>
        <Text className="text-inkMuted text-base mt-xs mb-lg">
          Mevcut planın:{" "}
          <Text className="text-lime font-semibold">
            {subscriptionPlanLabel[currentPlan]}
          </Text>
        </Text>

        <View className="gap-md">
          {PLANS.map((def) => (
            <PlanCard
              key={def.plan}
              def={def}
              currentPlan={currentPlan}
              busy={pendingPlan === def.plan}
              onSelect={() => select(def.plan)}
            />
          ))}
        </View>

        <Text className="text-inkFaint text-sm text-center mt-lg leading-5">
          Ödeme entegrasyonu yakında. Fiyatlar ve özellikler örnek amaçlıdır.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}
