import { useState } from "react";
import {
  View,
  Text,
  FlatList,
  TextInput,
  Pressable,
  ActivityIndicator,
  ScrollView,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Chip } from "@/components/ui/Chip";
import { Button } from "@/components/ui/Button";
import { TrainerCard } from "@/components/TrainerCard";
import { useAuth } from "@/lib/auth";
import { colors } from "@/lib/theme";
import { workLocationLabel } from "@/lib/labels";
import { useTrainerSearch, type SortKey } from "@/lib/queries/trainers";
import type { WorkLocationType } from "@/types";

// F-011: Arama / filtreleme
// F-015: Konum uyumuna göre filtreleme — "Şehrimde" anahtarı sporcunun
//        profilindeki şehri kullanır.

const LOCATION_TYPES: WorkLocationType[] = [
  "gym",
  "studio",
  "outdoor",
  "home_visit",
];

const SORTS: { key: SortKey; label: string }[] = [
  { key: "rating", label: "Puana göre" },
  { key: "price_asc", label: "Fiyata göre" },
];

export default function AthleteSearch() {
  const { profile } = useAuth();
  const [query, setQuery] = useState("");
  const [locationTypes, setLocationTypes] = useState<WorkLocationType[]>([]);
  const [onlyMyCity, setOnlyMyCity] = useState(false);
  const [sort, setSort] = useState<SortKey>("rating");

  const myCity = profile?.city ?? null;

  const { data, isPending, isError, error, refetch, isRefetching } =
    useTrainerSearch({
      query,
      locationTypes,
      city: onlyMyCity ? myCity : null,
      sort,
    });

  const toggleType = (t: WorkLocationType) =>
    setLocationTypes((prev) =>
      prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t],
    );

  const hasFilters = query !== "" || locationTypes.length > 0 || onlyMyCity;

  const clearFilters = () => {
    setQuery("");
    setLocationTypes([]);
    setOnlyMyCity(false);
  };

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-slate">
      <View className="px-md pt-md">
        <Text className="text-ink text-3xl font-bold mb-md">Antrenör bul</Text>

        {/* Arama kutusu */}
        <View className="flex-row items-center h-12 rounded-md bg-surface border border-border px-md">
          <Ionicons name="search" size={18} color={colors.inkFaint} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="İsim veya uzmanlık ara"
            placeholderTextColor={colors.inkFaint}
            selectionColor={colors.lime}
            autoCapitalize="none"
            autoCorrect={false}
            className="flex-1 ml-sm text-ink text-base"
          />
          {query ? (
            <Pressable
              onPress={() => setQuery("")}
              accessibilityLabel="Aramayı temizle"
              hitSlop={8}
            >
              <Ionicons name="close-circle" size={18} color={colors.inkFaint} />
            </Pressable>
          ) : null}
        </View>
      </View>

      {/* Filtre çipleri */}
      {/* shrink-0 şart: olmadan yatay ScrollView dikeyde sıkışıyor ve
          çipler 36px yerine 30px'e düşüp yazıları kırpılıyor. */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        className="grow-0 shrink-0 mt-md"
        contentContainerStyle={{
          paddingHorizontal: 16,
          gap: 8,
          alignItems: "center",
        }}
      >
        {myCity ? (
          <Chip
            label={`${myCity}'de`}
            selected={onlyMyCity}
            onPress={() => setOnlyMyCity((v) => !v)}
          />
        ) : null}
        {LOCATION_TYPES.map((t) => (
          <Chip
            key={t}
            label={workLocationLabel[t]}
            selected={locationTypes.includes(t)}
            onPress={() => toggleType(t)}
          />
        ))}
      </ScrollView>

      {/* Sonuç sayısı + sıralama */}
      <View className="flex-row items-center justify-between px-md mt-md mb-sm">
        <Text className="text-inkMuted text-sm">
          {isPending ? "Aranıyor…" : `${data?.length ?? 0} antrenör`}
        </Text>
        <View className="flex-row">
          {SORTS.map((s) => (
            <Pressable
              key={s.key}
              onPress={() => setSort(s.key)}
              className="ml-md"
              accessibilityRole="button"
              accessibilityState={{ selected: sort === s.key }}
            >
              <Text
                className={`text-sm ${
                  sort === s.key ? "text-lime font-semibold" : "text-inkMuted"
                }`}
              >
                {s.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {isPending ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color={colors.lime} />
        </View>
      ) : isError ? (
        <View className="flex-1 items-center justify-center px-lg">
          <Ionicons name="cloud-offline-outline" size={40} color={colors.inkFaint} />
          <Text className="text-ink text-lg font-semibold mt-md text-center">
            Sonuçlar yüklenemedi
          </Text>
          <Text className="text-inkMuted text-base mt-xs text-center">
            {error instanceof Error ? error.message : "Bağlantını kontrol et."}
          </Text>
          <View className="mt-lg w-full">
            <Button label="Tekrar dene" variant="secondary" onPress={() => refetch()} />
          </View>
        </View>
      ) : (
        <FlatList
          data={data}
          keyExtractor={(t) => t.id}
          contentContainerStyle={{ padding: 16, paddingTop: 0, gap: 12 }}
          showsVerticalScrollIndicator={false}
          refreshing={isRefetching}
          onRefresh={refetch}
          renderItem={({ item }) => (
            <TrainerCard
              trainer={item}
              onPress={() => router.push({ pathname: "/trainer/[id]", params: { id: item.id } })}
            />
          )}
          ListEmptyComponent={
            <View className="items-center justify-center pt-xxl px-lg">
              <Ionicons name="search-outline" size={40} color={colors.inkFaint} />
              <Text className="text-ink text-lg font-semibold mt-md text-center">
                Eşleşen antrenör yok
              </Text>
              <Text className="text-inkMuted text-base mt-xs text-center leading-6">
                {hasFilters
                  ? "Filtreleri gevşetmeyi dene."
                  : "Henüz listelenen antrenör bulunmuyor."}
              </Text>
              {hasFilters ? (
                <View className="mt-lg w-full">
                  <Button
                    label="Filtreleri temizle"
                    variant="secondary"
                    onPress={clearFilters}
                  />
                </View>
              ) : null}
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}
