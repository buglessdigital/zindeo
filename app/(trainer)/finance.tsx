import { useMemo } from "react";
import { View, Text, ScrollView, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { Card } from "@/components/ui/Card";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/lib/auth";
import { colors } from "@/lib/theme";
import { formatPrice, bookingStatusLabel } from "@/lib/labels";
import { longDate } from "@/lib/booking/format";
import { useTrainerBookings } from "@/lib/queries/trainerBookings";
import { buildFinanceSummary, type MonthEarning } from "@/lib/finance";

// F-023: Finans — onaylı/tamamlanan seanslardan gelir.

function MonthBars({ months, currency }: { months: MonthEarning[]; currency: string }) {
  const max = Math.max(1, ...months.map((m) => m.amount));
  return (
    <View className="flex-row items-end justify-between h-32 mt-sm">
      {months.map((m) => {
        const ratio = m.amount / max;
        return (
          <View key={m.key} className="flex-1 items-center">
            <Text className="text-inkFaint text-xs mb-xs" numberOfLines={1}>
              {m.amount > 0 ? formatPrice(m.amount, currency) : ""}
            </Text>
            <View
              className="w-6 rounded-sm bg-lime"
              style={{ height: Math.max(4, ratio * 80), opacity: m.amount > 0 ? 1 : 0.15 }}
            />
            <Text className="text-inkMuted text-xs mt-xs">
              {m.label.split(" ")[0]}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

export default function TrainerFinance() {
  const { session } = useAuth();
  const { data, isPending, isError, error, refetch } = useTrainerBookings(
    session?.user.id,
  );

  const summary = useMemo(() => buildFinanceSummary(data ?? []), [data]);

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
          Finans verisi yüklenemedi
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
        <Text className="text-ink text-3xl font-bold mb-md">Finans</Text>

        {/* Bu ay öne çıkan */}
        <Card>
          <Text className="text-inkMuted text-sm font-medium">BU AY</Text>
          <Text className="text-lime text-4xl font-bold mt-xs">
            {formatPrice(summary.thisMonthEarned, summary.currency)}
          </Text>
          <Text className="text-inkMuted text-base mt-xs">Onaylı seanslardan</Text>
        </Card>

        <View className="flex-row gap-md mt-md">
          <Card className="flex-1">
            <Text className="text-inkMuted text-sm font-medium">BEKLEYEN</Text>
            <Text className="text-ink text-xl font-bold mt-xs">
              {formatPrice(summary.pendingAmount, summary.currency)}
            </Text>
            <Text className="text-inkFaint text-sm mt-xs">Onay bekliyor</Text>
          </Card>
          <Card className="flex-1">
            <Text className="text-inkMuted text-sm font-medium">TOPLAM</Text>
            <Text className="text-ink text-xl font-bold mt-xs">
              {formatPrice(summary.totalEarned, summary.currency)}
            </Text>
            <Text className="text-inkFaint text-sm mt-xs">Tüm zamanlar</Text>
          </Card>
        </View>

        {/* Aylık grafik */}
        <View className="mt-lg">
          <Text className="text-inkMuted text-sm font-semibold">SON 6 AY</Text>
          <MonthBars months={summary.months} currency={summary.currency} />
        </View>

        {/* İşlemler */}
        <View className="mt-lg">
          <Text className="text-inkMuted text-sm font-semibold mb-sm">
            SEANS GELİRLERİ
          </Text>
          {summary.transactions.length === 0 ? (
            <View className="items-center py-xl">
              <Ionicons name="wallet-outline" size={36} color={colors.inkFaint} />
              <Text className="text-inkMuted text-base mt-sm text-center">
                Henüz gelir yok. Onaylanan seanslar burada listelenir.
              </Text>
            </View>
          ) : (
            <View className="gap-sm">
              {summary.transactions.map((tx) => (
                <View
                  key={tx.id}
                  className="flex-row items-center bg-surface border border-border rounded-md px-md py-sm"
                >
                  <Avatar name={tx.athleteName} size={36} />
                  <View className="flex-1 ml-sm">
                    <Text className="text-ink text-base" numberOfLines={1}>
                      {tx.athleteName ?? "Sporcu"}
                    </Text>
                    <Text className="text-inkMuted text-sm">
                      {longDate(new Date(tx.at))} · {bookingStatusLabel[tx.status]}
                    </Text>
                  </View>
                  <Text className="text-lime text-base font-semibold">
                    +{formatPrice(tx.amount, summary.currency)}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* F-031: Salon-PT drop-in gelir paylaşımı ileride burada raporlanacak. */}
      </ScrollView>
    </SafeAreaView>
  );
}
