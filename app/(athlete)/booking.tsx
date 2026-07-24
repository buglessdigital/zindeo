import { useMemo, useState } from "react";
import { View, Text, SectionList, ActivityIndicator, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Button } from "@/components/ui/Button";
import { BookingCard } from "@/components/BookingCard";
import { useAuth } from "@/lib/auth";
import { colors } from "@/lib/theme";
import { authErrorMessage } from "@/lib/auth-errors";
import {
  useMyBookings,
  useCancelBooking,
  type MyBooking,
} from "@/lib/queries/myBookings";

// F-013: Sporcunun randevuları — yaklaşan / geçmiş olarak ayrılır.

const ACTIVE = new Set(["pending", "confirmed"]);

export default function AthleteBooking() {
  const { session } = useAuth();
  const { data, isPending, isError, error, refetch, isRefetching } = useMyBookings(
    session?.user.id,
  );
  const cancelBooking = useCancelBooking(session?.user.id);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const confirmCancel = (b: MyBooking) => {
    Alert.alert(
      "Randevuyu iptal et",
      `${b.trainer.fullName ?? "Antrenör"} ile randevunu iptal etmek istediğine emin misin?`,
      [
        { text: "Vazgeç", style: "cancel" },
        {
          text: "İptal et",
          style: "destructive",
          onPress: async () => {
            setCancellingId(b.id);
            try {
              await cancelBooking.mutateAsync(b.id);
            } catch (e) {
              Alert.alert("İptal edilemedi", authErrorMessage(e));
            } finally {
              setCancellingId(null);
            }
          },
        },
      ],
    );
  };

  const openReview = (b: MyBooking) =>
    router.push({
      pathname: "/review/[bookingId]",
      params: {
        bookingId: b.id,
        trainerId: b.trainer.id,
        trainerName: b.trainer.fullName ?? "",
        avatarUrl: b.trainer.avatarUrl ?? "",
      },
    });

  const sections = useMemo(() => {
    const now = Date.now();
    const upcoming: MyBooking[] = [];
    const past: MyBooking[] = [];
    for (const b of data ?? []) {
      const future = new Date(b.endsAt).getTime() >= now && ACTIVE.has(b.status);
      (future ? upcoming : past).push(b);
    }
    // Yaklaşanlar yakın tarih önce
    upcoming.sort((a, b) => a.startsAt.localeCompare(b.startsAt));
    const out = [];
    if (upcoming.length) out.push({ title: "Yaklaşan", data: upcoming });
    if (past.length) out.push({ title: "Geçmiş", data: past });
    return out;
  }, [data]);

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-slate">
      <View className="px-md pt-md pb-sm">
        <Text className="text-ink text-3xl font-bold">Randevularım</Text>
      </View>

      {isPending ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color={colors.lime} />
        </View>
      ) : isError ? (
        <View className="flex-1 items-center justify-center px-lg">
          <Ionicons name="cloud-offline-outline" size={40} color={colors.inkFaint} />
          <Text className="text-ink text-lg font-semibold mt-md text-center">
            Randevular yüklenemedi
          </Text>
          <Text className="text-inkMuted text-base mt-xs text-center">
            {error instanceof Error ? error.message : "Bağlantını kontrol et."}
          </Text>
          <View className="mt-lg w-full">
            <Button label="Tekrar dene" variant="secondary" onPress={() => refetch()} />
          </View>
        </View>
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ padding: 16, paddingTop: 8, gap: 12 }}
          stickySectionHeadersEnabled={false}
          showsVerticalScrollIndicator={false}
          refreshing={isRefetching}
          onRefresh={refetch}
          renderSectionHeader={({ section }) => (
            <Text className="text-inkMuted text-sm font-semibold mt-md mb-xs">
              {section.title.toLocaleUpperCase("tr")}
            </Text>
          )}
          renderItem={({ item }) => (
            <BookingCard
              booking={item}
              onPress={() =>
                router.push({
                  pathname: "/trainer/[id]",
                  params: { id: item.trainer.id },
                })
              }
              onCancel={() => confirmCancel(item)}
              onReview={() => openReview(item)}
              cancelling={cancellingId === item.id}
            />
          )}
          ListEmptyComponent={
            <View className="items-center justify-center pt-xxl px-lg">
              <Ionicons name="calendar-outline" size={40} color={colors.inkFaint} />
              <Text className="text-ink text-lg font-semibold mt-md text-center">
                Henüz randevun yok
              </Text>
              <Text className="text-inkMuted text-base mt-xs text-center leading-6">
                Bir antrenör bulup ilk seansını ayarla.
              </Text>
              <View className="mt-lg w-full">
                <Button
                  label="Antrenör bul"
                  onPress={() => router.push("/(athlete)/search")}
                />
              </View>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}
