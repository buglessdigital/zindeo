import { useMemo, useState } from "react";
import { View, Text, SectionList, ActivityIndicator, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button } from "@/components/ui/Button";
import { TrainerBookingCard } from "@/components/TrainerBookingCard";
import { useAuth } from "@/lib/auth";
import { colors } from "@/lib/theme";
import { authErrorMessage } from "@/lib/auth-errors";
import {
  useTrainerBookings,
  useUpdateBookingStatus,
  type TrainerBooking,
} from "@/lib/queries/trainerBookings";

// F-021: Antrenör takvimi — bekleyen talepler + yaklaşan/geçmiş seanslar.

export default function TrainerCalendar() {
  const { session } = useAuth();
  const trainerId = session?.user.id;

  const { data, isPending, isError, error, refetch, isRefetching } =
    useTrainerBookings(trainerId);
  const updateStatus = useUpdateBookingStatus(trainerId);
  const [actingId, setActingId] = useState<string | null>(null);

  const sections = useMemo(() => {
    const now = Date.now();
    const requests: TrainerBooking[] = []; // pending
    const upcoming: TrainerBooking[] = []; // confirmed, henüz gerçekleşmemiş
    const toComplete: TrainerBooking[] = []; // confirmed ama saati geçmiş
    const past: TrainerBooking[] = []; // tamamlanan / iptal edilen

    for (const b of data ?? []) {
      if (b.status === "pending") {
        requests.push(b);
      } else if (b.status === "confirmed") {
        (new Date(b.endsAt).getTime() >= now ? upcoming : toComplete).push(b);
      } else {
        past.push(b);
      }
    }

    const out: { title: string; data: TrainerBooking[] }[] = [];
    if (requests.length) out.push({ title: "Bekleyen talepler", data: requests });
    if (toComplete.length) out.push({ title: "Tamamlanmayı bekleyen", data: toComplete });
    if (upcoming.length) out.push({ title: "Yaklaşan", data: upcoming });
    if (past.length) out.push({ title: "Geçmiş", data: [...past].reverse() });
    return out;
  }, [data]);

  const act = async (
    booking: TrainerBooking,
    status: "confirmed" | "cancelled_by_trainer" | "completed",
  ) => {
    setActingId(booking.id);
    try {
      await updateStatus.mutateAsync({ id: booking.id, status });
    } catch (e) {
      Alert.alert("İşlem başarısız", authErrorMessage(e));
    } finally {
      setActingId(null);
    }
  };

  const confirmReject = (booking: TrainerBooking) => {
    Alert.alert(
      "Randevuyu reddet",
      `${booking.athlete.fullName ?? "Sporcu"} ile randevuyu reddetmek istediğine emin misin?`,
      [
        { text: "Vazgeç", style: "cancel" },
        {
          text: "Reddet",
          style: "destructive",
          onPress: () => act(booking, "cancelled_by_trainer"),
        },
      ],
    );
  };

  const confirmCancel = (booking: TrainerBooking) => {
    Alert.alert(
      "Seansı iptal et",
      `${booking.athlete.fullName ?? "Sporcu"} ile onaylanmış seansı iptal etmek istediğine emin misin? Sporcu bilgilendirilecek.`,
      [
        { text: "Vazgeç", style: "cancel" },
        {
          text: "İptal et",
          style: "destructive",
          onPress: () => act(booking, "cancelled_by_trainer"),
        },
      ],
    );
  };

  // Tamamlandı işaretlemek sporcunun değerlendirme yapabilmesinin ön koşulu.
  const markComplete = (booking: TrainerBooking) => act(booking, "completed");

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-slate">
      <View className="px-md pt-md pb-sm">
        <Text className="text-ink text-3xl font-bold">Takvim</Text>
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
            <View className="flex-row items-center mt-md mb-xs">
              <Text className="text-inkMuted text-sm font-semibold">
                {section.title.toLocaleUpperCase("tr")}
              </Text>
              {/* Aksiyon bekleyen bölümlerde sayaç göster */}
              {section.title === "Bekleyen talepler" ||
              section.title === "Tamamlanmayı bekleyen" ? (
                <View className="bg-warning/20 rounded-pill px-sm ml-sm">
                  <Text className="text-warning text-sm font-semibold">
                    {section.data.length}
                  </Text>
                </View>
              ) : null}
            </View>
          )}
          renderItem={({ item }) => (
            <TrainerBookingCard
              booking={item}
              busy={actingId === item.id}
              onApprove={() => act(item, "confirmed")}
              onReject={() => confirmReject(item)}
              onCancel={() => confirmCancel(item)}
              onComplete={() => markComplete(item)}
            />
          )}
          ListEmptyComponent={
            <View className="items-center justify-center pt-xxl px-lg">
              <Ionicons name="calendar-outline" size={40} color={colors.inkFaint} />
              <Text className="text-ink text-lg font-semibold mt-md text-center">
                Henüz randevu yok
              </Text>
              <Text className="text-inkMuted text-base mt-xs text-center leading-6">
                Sporcular seni bulup randevu talep ettiğinde burada görünecek.
              </Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}
