import { useMemo } from "react";
import { View, Text, ScrollView, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Card } from "@/components/ui/Card";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/lib/auth";
import { colors } from "@/lib/theme";
import { longDate, hhmm } from "@/lib/booking/format";
import { useMyBookings } from "@/lib/queries/myBookings";
import { buildProgressStats, formatDuration } from "@/lib/progress";

// F-014: Gelişim — seans geçmişinden özet.
// Ölçüm/hedef takibi (kilo, foto vb.) PRD netleşince ayrı tabloyla eklenecek.

function StatTile({
  icon,
  value,
  label,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  value: string;
  label: string;
}) {
  return (
    <Card className="flex-1">
      <Ionicons name={icon} size={20} color={colors.lime} />
      <Text className="text-ink text-2xl font-bold mt-sm">{value}</Text>
      <Text className="text-inkMuted text-sm mt-xs">{label}</Text>
    </Card>
  );
}

export default function AthleteProgress() {
  const { session } = useAuth();
  const { data, isPending, isError, error, refetch } = useMyBookings(
    session?.user.id,
  );

  const stats = useMemo(() => buildProgressStats(data ?? []), [data]);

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
          Gelişim verisi yüklenemedi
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

  const empty = stats.completedCount === 0 && stats.upcomingCount === 0;

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-slate">
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 24 }}
        showsVerticalScrollIndicator={false}
      >
        <Text className="text-ink text-3xl font-bold mb-lg">Gelişim</Text>

        {empty ? (
          <View className="items-center justify-center pt-xxl px-lg">
            <Ionicons name="trending-up-outline" size={40} color={colors.inkFaint} />
            <Text className="text-ink text-lg font-semibold mt-md text-center">
              Henüz seansın yok
            </Text>
            <Text className="text-inkMuted text-base mt-xs text-center leading-6">
              İlk seansını tamamladığında gelişimin burada birikmeye başlar.
            </Text>
            <View className="mt-lg w-full">
              <Button
                label="Antrenör bul"
                onPress={() => router.push("/(athlete)/search")}
              />
            </View>
          </View>
        ) : (
          <>
            {/* Öne çıkan: bu ay */}
            <Card>
              <Text className="text-inkMuted text-sm font-medium">BU AY</Text>
              <View className="flex-row items-end mt-xs">
                <Text className="text-lime text-4xl font-bold">
                  {stats.thisMonthCompleted}
                </Text>
                <Text className="text-inkMuted text-base ml-sm mb-xs">
                  tamamlanan seans
                </Text>
              </View>
            </Card>

            <View className="flex-row gap-md mt-md">
              <StatTile
                icon="checkmark-done"
                value={String(stats.completedCount)}
                label="Toplam seans"
              />
              <StatTile
                icon="time"
                value={formatDuration(stats.totalMinutes)}
                label="Toplam süre"
              />
            </View>

            <View className="flex-row gap-md mt-md">
              <StatTile
                icon="people"
                value={String(stats.trainerCount)}
                label="Antrenör"
              />
              <StatTile
                icon="calendar"
                value={String(stats.upcomingCount)}
                label="Yaklaşan"
              />
            </View>

            {/* Son seanslar */}
            <View className="mt-lg">
              <Text className="text-inkMuted text-sm font-semibold mb-sm">
                SON SEANSLAR
              </Text>
              {stats.recent.length === 0 ? (
                <Text className="text-inkFaint text-base">
                  Henüz tamamlanmış seans yok.
                </Text>
              ) : (
                <View className="gap-sm">
                  {stats.recent.map((b) => {
                    const start = new Date(b.startsAt);
                    return (
                      <View
                        key={b.id}
                        className="flex-row items-center bg-surface border border-border rounded-md px-md py-sm"
                      >
                        <Avatar
                          name={b.trainer.fullName}
                          uri={b.trainer.avatarUrl}
                          size={36}
                        />
                        <View className="flex-1 ml-sm">
                          <Text className="text-ink text-base" numberOfLines={1}>
                            {b.trainer.fullName ?? "Antrenör"}
                          </Text>
                          <Text className="text-inkMuted text-sm">
                            {longDate(start)} · {hhmm(start)}
                          </Text>
                        </View>
                        <Ionicons
                          name="checkmark-circle"
                          size={18}
                          color={colors.lime}
                        />
                      </View>
                    );
                  })}
                </View>
              )}
            </View>

            {/* F-016: Değerlendirme/yorum sistemi ileride buradan tetiklenecek. */}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
