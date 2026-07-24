import { useMemo } from "react";
import { View, Text, Pressable } from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Screen } from "@/components/ui/Screen";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/lib/auth";
import { colors } from "@/lib/theme";
import { useTrainerBookings } from "@/lib/queries/trainerBookings";
import { formatPrice } from "@/lib/labels";

// F-020: Komuta Merkezi. Bugünün seansları + bekleyen talepler gerçek veriden.
// Gelir özeti (F-023) tamamlandıkça bağlanacak.

function Stat({
  label,
  value,
  onPress,
}: {
  label: string;
  value: string;
  onPress?: () => void;
}) {
  return (
    <Card className="flex-1" onPress={onPress}>
      <Text className="text-inkMuted text-sm font-medium">{label}</Text>
      <Text className="text-ink text-2xl font-bold mt-xs">{value}</Text>
    </Card>
  );
}

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export default function TrainerDashboard() {
  const { profile, session, signOut } = useAuth();
  const firstName = profile?.full_name?.split(" ")[0] ?? "Antrenör";

  const { data } = useTrainerBookings(session?.user.id);

  const stats = useMemo(() => {
    const today = new Date();
    let todaySessions = 0;
    let pending = 0;
    let monthRevenue = 0;

    for (const b of data ?? []) {
      if (b.status === "pending") pending += 1;
      const start = new Date(b.startsAt);
      if (b.status === "confirmed" && isSameDay(start, today)) todaySessions += 1;
      // Bu ayki onaylı/tamamlanmış seansların geliri
      if (
        (b.status === "confirmed" || b.status === "completed") &&
        start.getFullYear() === today.getFullYear() &&
        start.getMonth() === today.getMonth()
      ) {
        monthRevenue += b.price ?? 0;
      }
    }
    return { todaySessions, pending, monthRevenue };
  }, [data]);

  return (
    <Screen scroll edges={["top"]}>
      <View className="py-lg">
        <View className="flex-row items-start justify-between">
          <View className="flex-1">
            <Text className="text-inkMuted text-base">Komuta Merkezi</Text>
            <Text className="text-ink text-3xl font-bold mt-xs">{firstName}</Text>
          </View>
          <Pressable
            onPress={() => router.push("/trainer-profile/edit")}
            accessibilityLabel="Profili düzenle"
            hitSlop={8}
            className="w-11 h-11 rounded-pill bg-surface border border-border items-center justify-center"
          >
            <Ionicons name="person-outline" size={20} color={colors.ink} />
          </Pressable>
        </View>

        <View className="flex-row gap-md mt-xl">
          <Stat
            label="BUGÜN"
            value={`${stats.todaySessions} seans`}
            onPress={() => router.push("/(trainer)/calendar")}
          />
          <Stat
            label="BEKLEYEN"
            value={`${stats.pending} talep`}
            onPress={() => router.push("/(trainer)/calendar")}
          />
        </View>

        <View className="mt-md">
          <Card>
            <Text className="text-inkMuted text-sm font-medium">BU AY</Text>
            <Text className="text-ink text-2xl font-bold mt-xs">
              {formatPrice(stats.monthRevenue)}
            </Text>
            <Text className="text-inkMuted text-base mt-xs">
              Onaylı seanslardan · detaylar F-023
            </Text>
          </Card>
        </View>

        <View className="mt-xxl">
          <Button label="Çıkış yap" variant="ghost" onPress={signOut} />
        </View>
      </View>
    </Screen>
  );
}
