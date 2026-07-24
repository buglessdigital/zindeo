import { View, Text, ScrollView, Pressable, ActivityIndicator } from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { colors } from "@/lib/theme";
import { workLocationLabel, formatPrice } from "@/lib/labels";
import { useTrainerDetail } from "@/lib/queries/trainerDetail";

// Antrenör detay ekranı — arama ve haritadaki kartlardan buraya gelinir.
// Tabların üstüne itilir (kök Stack'te tanımlı), bu yüzden geri butonu var.

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View className="mt-lg">
      <Text className="text-inkMuted text-sm font-semibold mb-sm">
        {title.toLocaleUpperCase("tr")}
      </Text>
      {children}
    </View>
  );
}

export default function TrainerDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, isPending, isError, error, refetch } = useTrainerDetail(id);

  return (
    <View className="flex-1 bg-slate">
      {/* Geri butonu */}
      <SafeAreaView edges={["top"]} className="absolute top-0 left-0 z-10">
        <Pressable
          onPress={() => router.back()}
          accessibilityLabel="Geri"
          hitSlop={8}
          className="m-md w-10 h-10 rounded-pill bg-surface/90 border border-border items-center justify-center"
        >
          <Ionicons name="chevron-back" size={22} color={colors.ink} />
        </Pressable>
      </SafeAreaView>

      {isPending ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color={colors.lime} />
        </View>
      ) : isError ? (
        <SafeAreaView className="flex-1 items-center justify-center px-lg">
          <Ionicons name="cloud-offline-outline" size={40} color={colors.inkFaint} />
          <Text className="text-ink text-lg font-semibold mt-md text-center">
            Profil yüklenemedi
          </Text>
          <Text className="text-inkMuted text-base mt-xs text-center">
            {error instanceof Error ? error.message : "Bağlantını kontrol et."}
          </Text>
          <View className="mt-lg w-full">
            <Button label="Tekrar dene" variant="secondary" onPress={() => refetch()} />
          </View>
        </SafeAreaView>
      ) : !data ? (
        <SafeAreaView className="flex-1 items-center justify-center px-lg">
          <Ionicons name="person-outline" size={40} color={colors.inkFaint} />
          <Text className="text-ink text-lg font-semibold mt-md">
            Antrenör bulunamadı
          </Text>
          <View className="mt-lg w-full">
            <Button label="Geri dön" variant="secondary" onPress={() => router.back()} />
          </View>
        </SafeAreaView>
      ) : (
        <>
          <ScrollView
            contentContainerStyle={{ padding: 16, paddingTop: 72, paddingBottom: 24 }}
            showsVerticalScrollIndicator={false}
          >
            {/* Başlık */}
            <View className="items-center">
              <Avatar name={data.profile.fullName} uri={data.profile.avatarUrl} size={96} />
              <View className="flex-row items-center mt-md">
                <Text className="text-ink text-2xl font-bold">
                  {data.profile.fullName ?? "İsimsiz"}
                </Text>
                {data.isVerified ? (
                  <Ionicons
                    name="checkmark-circle"
                    size={20}
                    color={colors.lime}
                    style={{ marginLeft: 6 }}
                  />
                ) : null}
              </View>

              <View className="flex-row items-center mt-xs">
                <Ionicons name="star" size={15} color={colors.warning} />
                <Text className="text-ink text-base ml-xs font-medium">
                  {data.ratingAvg.toFixed(1)}
                </Text>
                <Text className="text-inkFaint text-base ml-xs">
                  ({data.ratingCount} değerlendirme)
                </Text>
                {data.experienceYears ? (
                  <Text className="text-inkMuted text-base ml-sm">
                    · {data.experienceYears} yıl deneyim
                  </Text>
                ) : null}
              </View>

              {data.profile.city ? (
                <View className="flex-row items-center mt-xs">
                  <Ionicons name="location-outline" size={14} color={colors.inkFaint} />
                  <Text className="text-inkMuted text-base ml-xs">
                    {[data.profile.district, data.profile.city]
                      .filter(Boolean)
                      .join(", ")}
                  </Text>
                </View>
              ) : null}
            </View>

            {data.bio ? (
              <Section title="Hakkında">
                <Text className="text-ink text-base leading-6">{data.bio}</Text>
              </Section>
            ) : null}

            {data.specialties.length > 0 ? (
              <Section title="Uzmanlık">
                <View className="flex-row flex-wrap">
                  {data.specialties.map((s) => (
                    <View
                      key={s}
                      className="bg-surface border border-border rounded-pill px-md py-xs mr-xs mb-xs"
                    >
                      <Text className="text-inkMuted text-sm">{s}</Text>
                    </View>
                  ))}
                </View>
              </Section>
            ) : null}

            <Section title="Çalışma noktaları">
              <View className="gap-sm">
                {data.workLocations.map((w) => (
                  <View
                    key={w.id}
                    className="flex-row items-center bg-surface border border-border rounded-md px-md py-sm"
                  >
                    <Ionicons name="pin-outline" size={18} color={colors.lime} />
                    <View className="ml-sm flex-1">
                      <Text className="text-ink text-base">{w.name}</Text>
                      <Text className="text-inkMuted text-sm">
                        {workLocationLabel[w.type]}
                        {w.district ? ` · ${w.district}` : ""}
                      </Text>
                    </View>
                  </View>
                ))}
                {data.workLocations.length === 0 ? (
                  <Text className="text-inkFaint text-base">
                    Çalışma noktası belirtilmemiş.
                  </Text>
                ) : null}
              </View>
            </Section>

            {data.certificates.length > 0 ? (
              <Section title="Sertifikalar">
                <View className="gap-sm">
                  {data.certificates.map((c) => (
                    <View key={c.id} className="flex-row items-center">
                      <Ionicons name="ribbon-outline" size={18} color={colors.lime} />
                      <Text className="text-ink text-base ml-sm flex-1">
                        {c.title}
                        {c.issuer ? (
                          <Text className="text-inkMuted"> · {c.issuer}</Text>
                        ) : null}
                      </Text>
                    </View>
                  ))}
                </View>
              </Section>
            ) : null}

            {data.reviews.length > 0 ? (
              <Section title="Yorumlar">
                <View className="gap-md">
                  {data.reviews.map((rev) => (
                    <View key={rev.id} className="bg-surface border border-border rounded-md p-md">
                      <View className="flex-row items-center justify-between">
                        <Text className="text-ink text-base font-medium">
                          {rev.athleteName ?? "Sporcu"}
                        </Text>
                        <View className="flex-row items-center">
                          <Ionicons name="star" size={13} color={colors.warning} />
                          <Text className="text-ink text-sm ml-xs">{rev.rating}</Text>
                        </View>
                      </View>
                      {rev.comment ? (
                        <Text className="text-inkMuted text-base mt-xs leading-6">
                          {rev.comment}
                        </Text>
                      ) : null}
                    </View>
                  ))}
                </View>
              </Section>
            ) : null}
          </ScrollView>

          {/* Alt aksiyon çubuğu: fiyat + randevu al */}
          <SafeAreaView edges={["bottom"]} className="border-t border-border bg-surface">
            <View className="flex-row items-center px-md py-sm">
              <View className="flex-1">
                <Text className="text-lime text-xl font-bold">
                  {formatPrice(data.hourlyRate, data.currency)}
                </Text>
                <Text className="text-inkFaint text-sm">
                  {data.sessionDurationMin} dk / seans
                </Text>
              </View>
              <View className="flex-1">
                <Button
                  label="Randevu al"
                  onPress={() =>
                    router.push({
                      pathname: "/booking/[trainerId]",
                      params: { trainerId: data.id },
                    })
                  }
                />
              </View>
            </View>
          </SafeAreaView>
        </>
      )}
    </View>
  );
}
