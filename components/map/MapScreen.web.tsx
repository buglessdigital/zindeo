import { useMemo, useState } from "react";
import { View, Text, SectionList, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Chip } from "@/components/ui/Chip";
import { Button } from "@/components/ui/Button";
import { TrainerPinCard } from "@/components/TrainerPinCard";
import { useAuth } from "@/lib/auth";
import { colors } from "@/lib/theme";
import { useTrainerPins, type TrainerPin } from "@/lib/queries/trainerLocations";

// F-012 (web yedeği): react-native-maps web'de render etmiyor (UnimplementedView).
// Bu yüzden web'de haritayı, çalışma noktalarını ilçeye göre gruplayan bir
// liste ile veriyoruz. Native'de gerçek harita için map.tsx kullanılır.

export default function MapScreenWeb() {
  const { profile } = useAuth();
  const myCity = profile?.city ?? null;
  const [onlyMyCity, setOnlyMyCity] = useState(false);

  const { data, isPending, isError, error, refetch } = useTrainerPins(
    onlyMyCity ? myCity : null,
  );

  const sections = useMemo(() => {
    const byDistrict = new Map<string, TrainerPin[]>();
    for (const pin of data ?? []) {
      const key = pin.district ?? pin.city ?? "Diğer";
      const list = byDistrict.get(key) ?? [];
      list.push(pin);
      byDistrict.set(key, list);
    }
    return [...byDistrict.entries()]
      .sort((a, b) => a[0].localeCompare(b[0], "tr"))
      .map(([title, items]) => ({ title, data: items }));
  }, [data]);

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-slate">
      <View className="px-md pt-md">
        <Text className="text-ink text-3xl font-bold">Yakındaki noktalar</Text>

        {/* Etkileşimli haritanın mobilde olduğunu açıkça belirt */}
        <View className="flex-row items-center bg-surface border border-border rounded-md px-md py-sm mt-md">
          <Ionicons name="map-outline" size={18} color={colors.inkMuted} />
          <Text className="text-inkMuted text-sm ml-sm flex-1 leading-5">
            Etkileşimli harita mobil uygulamada. Web'de çalışma noktaları liste
            olarak gösterilir.
          </Text>
        </View>

        {myCity ? (
          <View className="flex-row mt-md">
            <Chip
              label={`${myCity}'de`}
              selected={onlyMyCity}
              onPress={() => setOnlyMyCity((v) => !v)}
            />
          </View>
        ) : null}
      </View>

      {isPending ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color={colors.lime} />
        </View>
      ) : isError ? (
        <View className="flex-1 items-center justify-center px-lg">
          <Ionicons name="cloud-offline-outline" size={40} color={colors.inkFaint} />
          <Text className="text-ink text-lg font-semibold mt-md text-center">
            Noktalar yüklenemedi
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
          keyExtractor={(item) => item.locationId}
          contentContainerStyle={{ padding: 16, paddingTop: 8, gap: 12 }}
          stickySectionHeadersEnabled={false}
          showsVerticalScrollIndicator={false}
          renderSectionHeader={({ section }) => (
            <Text className="text-inkMuted text-sm font-semibold mt-md mb-xs">
              {section.title.toLocaleUpperCase("tr")} · {section.data.length}
            </Text>
          )}
          renderItem={({ item }) => (
            <TrainerPinCard
              pin={item}
              onPress={() =>
                router.push({ pathname: "/trainer/[id]", params: { id: item.trainerId } })
              }
            />
          )}
          ListEmptyComponent={
            <View className="items-center justify-center pt-xxl px-lg">
              <Ionicons name="location-outline" size={40} color={colors.inkFaint} />
              <Text className="text-ink text-lg font-semibold mt-md text-center">
                Bu bölgede nokta yok
              </Text>
              <Text className="text-inkMuted text-base mt-xs text-center leading-6">
                {onlyMyCity
                  ? "Şehir filtresini kaldırıp tekrar dene."
                  : "Henüz konumu belirtilmiş antrenör bulunmuyor."}
              </Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}
