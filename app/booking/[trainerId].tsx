import { useMemo, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button } from "@/components/ui/Button";
import { Avatar } from "@/components/ui/Avatar";
import { useAuth } from "@/lib/auth";
import { colors } from "@/lib/theme";
import { workLocationLabel, formatPrice } from "@/lib/labels";
import {
  useBookingTrainerInfo,
  useBusySlots,
  useCreateBooking,
  SlotTakenError,
} from "@/lib/queries/booking";
import { generateSlots, parseTimeToMinutes, type Slot } from "@/lib/booking/slots";
import {
  nextDays,
  relativeDayLabel,
  hhmm,
  longDate,
} from "@/lib/booking/format";
import { authErrorMessage } from "@/lib/auth-errors";

// F-013: Rezervasyon akışı — antrenörün müsait saatinden seans oluşturma.

const DAYS_AHEAD = 14;
const LEAD_MINUTES = 60; // en erken 1 saat sonrasına randevu

export default function BookingScreen() {
  const { trainerId } = useLocalSearchParams<{ trainerId: string }>();
  const { session } = useAuth();

  const days = useMemo(() => nextDays(DAYS_AHEAD), []);
  const rangeFrom = days[0];
  const rangeTo = useMemo(() => {
    const d = new Date(days[days.length - 1]);
    d.setDate(d.getDate() + 1);
    return d;
  }, [days]);

  const [selectedDay, setSelectedDay] = useState(days[0]);
  const [locationId, setLocationId] = useState<string | null>(null);
  const [slot, setSlot] = useState<Slot | null>(null);

  const info = useBookingTrainerInfo(trainerId);
  const busy = useBusySlots(trainerId, rangeFrom, rangeTo);
  const createBooking = useCreateBooking();

  // Konum seçili değilse ilk çalışma noktasını varsay
  const activeLocationId =
    locationId ?? info.data?.workLocations[0]?.id ?? null;

  const slots = useMemo<Slot[]>(() => {
    if (!info.data) return [];
    const weekday = selectedDay.getDay();
    const windows = info.data.availability
      .filter(
        (a) =>
          a.weekday === weekday &&
          (a.workLocationId === activeLocationId || a.workLocationId === null),
      )
      .map((a) => ({
        startMinutes: parseTimeToMinutes(a.startTime),
        endMinutes: parseTimeToMinutes(a.endTime),
      }))
      .filter(
        (w): w is { startMinutes: number; endMinutes: number } =>
          w.startMinutes !== null && w.endMinutes !== null,
      );

    return generateSlots({
      date: selectedDay,
      windows,
      sessionMinutes: info.data.sessionDurationMin,
      busy: busy.data ?? [],
      now: new Date(),
      leadMinutes: LEAD_MINUTES,
    });
  }, [info.data, selectedDay, activeLocationId, busy.data]);

  const confirm = async () => {
    if (!slot || !info.data || !session) return;
    try {
      await createBooking.mutateAsync({
        athleteId: session.user.id,
        trainerId: info.data.id,
        workLocationId: activeLocationId,
        start: slot.start,
        end: slot.end,
        price: info.data.hourlyRate,
        currency: info.data.currency,
      });
      // Başarılı — rezervasyonlarım sekmesine dön
      router.replace("/(athlete)/booking");
    } catch (e) {
      if (e instanceof SlotTakenError) {
        setSlot(null);
        Alert.alert("Saat dolu", e.message);
      } else {
        Alert.alert("Randevu oluşturulamadı", authErrorMessage(e));
      }
    }
  };

  if (info.isPending) {
    return (
      <View className="flex-1 bg-slate items-center justify-center">
        <ActivityIndicator color={colors.lime} />
      </View>
    );
  }

  if (info.isError || !info.data) {
    return (
      <SafeAreaView className="flex-1 bg-slate items-center justify-center px-lg">
        <Ionicons name="cloud-offline-outline" size={40} color={colors.inkFaint} />
        <Text className="text-ink text-lg font-semibold mt-md text-center">
          Antrenör bilgisi yüklenemedi
        </Text>
        <View className="mt-lg w-full">
          <Button label="Geri dön" variant="secondary" onPress={() => router.back()} />
        </View>
      </SafeAreaView>
    );
  }

  const t = info.data;
  const hasMultipleLocations = t.workLocations.length > 1;

  return (
    <View className="flex-1 bg-slate">
      <SafeAreaView edges={["top"]}>
        <View className="flex-row items-center px-sm py-sm">
          <Pressable
            onPress={() => router.back()}
            accessibilityLabel="Geri"
            hitSlop={8}
            className="w-10 h-10 items-center justify-center"
          >
            <Ionicons name="chevron-back" size={24} color={colors.ink} />
          </Pressable>
          <Avatar name={t.fullName} uri={t.avatarUrl} size={32} />
          <Text className="text-ink text-lg font-semibold ml-sm">
            {t.fullName ?? "Antrenör"}
          </Text>
        </View>
      </SafeAreaView>

      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 24 }}
        showsVerticalScrollIndicator={false}
      >
        {hasMultipleLocations ? (
          <View className="mb-lg">
            <Text className="text-inkMuted text-sm font-semibold mb-sm">KONUM</Text>
            <View className="flex-row flex-wrap gap-sm">
              {t.workLocations.map((w) => {
                const active = w.id === activeLocationId;
                return (
                  <Pressable
                    key={w.id}
                    onPress={() => {
                      setLocationId(w.id);
                      setSlot(null);
                    }}
                    className={`px-md py-sm rounded-md border ${
                      active ? "bg-lime border-lime" : "bg-surface border-border"
                    }`}
                  >
                    <Text className={active ? "text-onLime font-semibold" : "text-ink"}>
                      {w.name}
                    </Text>
                    <Text className={active ? "text-onLime text-sm" : "text-inkMuted text-sm"}>
                      {workLocationLabel[w.type]}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : null}

        {/* Tarih şeridi */}
        <Text className="text-inkMuted text-sm font-semibold mb-sm">TARİH</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8, paddingRight: 16 }}
          className="grow-0 shrink-0"
        >
          {days.map((d) => {
            const active = d.getTime() === selectedDay.getTime();
            return (
              <Pressable
                key={d.toISOString()}
                onPress={() => {
                  setSelectedDay(d);
                  setSlot(null);
                }}
                className={`w-16 h-20 rounded-md border items-center justify-center ${
                  active ? "bg-lime border-lime" : "bg-surface border-border"
                }`}
              >
                <Text
                  className={`text-sm ${active ? "text-onLime" : "text-inkMuted"}`}
                >
                  {relativeDayLabel(d)}
                </Text>
                <Text
                  className={`text-xl font-bold mt-xs ${
                    active ? "text-onLime" : "text-ink"
                  }`}
                >
                  {d.getDate()}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Slotlar */}
        <Text className="text-inkMuted text-sm font-semibold mt-lg mb-sm">SAAT</Text>

        {busy.isPending ? (
          <View className="py-xl items-center">
            <ActivityIndicator color={colors.lime} />
          </View>
        ) : slots.length === 0 ? (
          <View className="py-xl items-center">
            <Ionicons name="calendar-clear-outline" size={32} color={colors.inkFaint} />
            <Text className="text-inkMuted text-base mt-sm">
              Bu gün için müsait saat yok.
            </Text>
          </View>
        ) : (
          <View className="flex-row flex-wrap gap-sm">
            {slots.map((s) => {
              const active = slot?.start.getTime() === s.start.getTime();
              return (
                <Pressable
                  key={s.start.getTime()}
                  disabled={!s.available}
                  onPress={() => setSlot(s)}
                  className={`px-md h-11 rounded-md border items-center justify-center ${
                    active
                      ? "bg-lime border-lime"
                      : s.available
                        ? "bg-surface border-border"
                        : "bg-slate border-border opacity-40"
                  }`}
                >
                  <Text
                    className={`text-base ${
                      active
                        ? "text-onLime font-semibold"
                        : s.available
                          ? "text-ink"
                          : "text-inkFaint line-through"
                    }`}
                  >
                    {hhmm(s.start)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Onay çubuğu */}
      <SafeAreaView edges={["bottom"]} className="border-t border-border bg-surface">
        <View className="px-md py-sm">
          {slot ? (
            <Text className="text-ink text-base mb-sm">
              {longDate(slot.start)} · {hhmm(slot.start)}–{hhmm(slot.end)} ·{" "}
              <Text className="text-lime font-semibold">
                {formatPrice(t.hourlyRate, t.currency)}
              </Text>
            </Text>
          ) : (
            <Text className="text-inkFaint text-base mb-sm">
              Bir saat seç
            </Text>
          )}
          <Button
            label="Randevuyu onayla"
            onPress={confirm}
            disabled={!slot}
            loading={createBooking.isPending}
          />
        </View>
      </SafeAreaView>
    </View>
  );
}
