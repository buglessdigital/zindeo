import { useMemo, useState } from "react";
import { View, Text, ScrollView, Pressable, ActivityIndicator, Alert } from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/lib/auth";
import { colors } from "@/lib/theme";
import { authErrorMessage } from "@/lib/auth-errors";
import {
  useMyTrainerProfile,
  useAddAvailability,
  useDeleteAvailability,
} from "@/lib/queries/trainerProfile";

// F-025: Haftalık müsaitlik saatleri.

// Türkçe hafta sırası; value = DB weekday (0=Pazar)
const WEEKDAYS = [
  { value: 1, label: "Pzt" },
  { value: 2, label: "Sal" },
  { value: 3, label: "Çar" },
  { value: 4, label: "Per" },
  { value: 5, label: "Cum" },
  { value: 6, label: "Cmt" },
  { value: 0, label: "Paz" },
];

// 06:00 – 22:00 saat başları
const HOURS = Array.from({ length: 17 }, (_, i) => `${String(i + 6).padStart(2, "0")}:00`);

const hhmm = (t: string) => t.slice(0, 5); // "09:00:00" -> "09:00"

export default function TrainerAvailability() {
  const { session } = useAuth();
  const trainerId = session?.user.id;
  const { data, isPending } = useMyTrainerProfile(trainerId);
  const add = useAddAvailability(trainerId);
  const del = useDeleteAvailability(trainerId);

  const [weekday, setWeekday] = useState(1);
  const [start, setStart] = useState("09:00");
  const [end, setEnd] = useState("18:00");

  const dayRanges = useMemo(
    () =>
      (data?.availability ?? [])
        .filter((a) => a.weekday === weekday)
        .sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [data, weekday],
  );

  const onAdd = async () => {
    if (end <= start) {
      Alert.alert("Geçersiz aralık", "Bitiş saati başlangıçtan sonra olmalı.");
      return;
    }
    // Aynı güne çakışan aralık var mı?
    const clash = dayRanges.some(
      (r) => start < hhmm(r.endTime) && hhmm(r.startTime) < end,
    );
    if (clash) {
      Alert.alert("Çakışma", "Bu aralık mevcut bir müsaitlikle çakışıyor.");
      return;
    }
    try {
      await add.mutateAsync({ weekday, startTime: start, endTime: end });
    } catch (e) {
      Alert.alert("Eklenemedi", authErrorMessage(e));
    }
  };

  return (
    <View className="flex-1 bg-slate">
      <SafeAreaView edges={["top"]}>
        <View className="flex-row items-center px-sm py-sm">
          <Pressable onPress={() => router.back()} accessibilityLabel="Geri" hitSlop={8} className="w-10 h-10 items-center justify-center">
            <Ionicons name="chevron-back" size={24} color={colors.ink} />
          </Pressable>
          <Text className="text-ink text-lg font-semibold ml-sm">Müsaitlik saatleri</Text>
        </View>
      </SafeAreaView>

      {isPending ? (
        <View className="flex-1 items-center justify-center"><ActivityIndicator color={colors.lime} /></View>
      ) : (
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
          {/* Gün seçici */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }} className="grow-0 shrink-0">
            {WEEKDAYS.map((d) => {
              const active = d.value === weekday;
              const count = (data?.availability ?? []).filter((a) => a.weekday === d.value).length;
              return (
                <Pressable
                  key={d.value}
                  onPress={() => setWeekday(d.value)}
                  className={`w-14 h-16 rounded-md border items-center justify-center ${active ? "bg-lime border-lime" : "bg-surface border-border"}`}
                >
                  <Text className={active ? "text-onLime font-semibold" : "text-inkMuted"}>{d.label}</Text>
                  {count > 0 ? (
                    <View className={`mt-xs w-1.5 h-1.5 rounded-pill ${active ? "bg-onLime" : "bg-lime"}`} />
                  ) : null}
                </Pressable>
              );
            })}
          </ScrollView>

          {/* Mevcut aralıklar */}
          <Text className="text-inkMuted text-sm font-semibold mt-lg mb-sm">
            {WEEKDAYS.find((d) => d.value === weekday)?.label} GÜNÜ
          </Text>
          {dayRanges.length === 0 ? (
            <Text className="text-inkFaint text-base mb-md">Bu gün için müsaitlik yok.</Text>
          ) : (
            <View className="gap-sm mb-md">
              {dayRanges.map((r) => (
                <View key={r.id} className="flex-row items-center bg-surface border border-border rounded-md px-md py-sm">
                  <Ionicons name="time-outline" size={18} color={colors.lime} />
                  <Text className="text-ink text-base ml-sm flex-1">
                    {hhmm(r.startTime)} – {hhmm(r.endTime)}
                  </Text>
                  <Pressable onPress={() => del.mutateAsync(r.id).catch((e) => Alert.alert("Silinemedi", authErrorMessage(e)))} hitSlop={8} accessibilityLabel="Sil" className="w-9 h-9 items-center justify-center">
                    <Ionicons name="trash-outline" size={18} color={colors.danger} />
                  </Pressable>
                </View>
              ))}
            </View>
          )}

          {/* Yeni aralık */}
          <View className="bg-surface border border-border rounded-md p-md mt-sm">
            <Text className="text-ink text-base font-semibold mb-sm">Yeni aralık ekle</Text>

            <Text className="text-inkMuted text-sm mb-xs">Başlangıç</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }} className="grow-0 shrink-0 mb-md">
              {HOURS.map((h) => (
                <Pressable key={h} onPress={() => setStart(h)} className={`px-sm h-9 rounded-md border items-center justify-center ${start === h ? "bg-lime border-lime" : "bg-slate border-border"}`}>
                  <Text className={start === h ? "text-onLime text-sm font-medium" : "text-inkMuted text-sm"}>{h}</Text>
                </Pressable>
              ))}
            </ScrollView>

            <Text className="text-inkMuted text-sm mb-xs">Bitiş</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }} className="grow-0 shrink-0 mb-md">
              {HOURS.map((h) => (
                <Pressable key={h} onPress={() => setEnd(h)} className={`px-sm h-9 rounded-md border items-center justify-center ${end === h ? "bg-lime border-lime" : "bg-slate border-border"}`}>
                  <Text className={end === h ? "text-onLime text-sm font-medium" : "text-inkMuted text-sm"}>{h}</Text>
                </Pressable>
              ))}
            </ScrollView>

            <Button label="Ekle" onPress={onAdd} loading={add.isPending} />
          </View>
        </ScrollView>
      )}
    </View>
  );
}
