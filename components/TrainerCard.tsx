import { View, Text } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Card } from "@/components/ui/Card";
import { Avatar } from "@/components/ui/Avatar";
import { colors } from "@/lib/theme";
import { workLocationLabel, formatPrice } from "@/lib/labels";
import type { TrainerSearchResult } from "@/lib/queries/trainers";

export function TrainerCard({
  trainer,
  onPress,
}: {
  trainer: TrainerSearchResult;
  onPress?: () => void;
}) {
  const { profile, work_locations: locations } = trainer;

  // Konum metni: birincil çalışma noktası varsa onun ilçesi, yoksa profilinki
  const primary = locations[0];
  const place =
    [primary?.district ?? profile.district, primary?.city ?? profile.city]
      .filter(Boolean)
      .join(", ") || "Konum belirtilmemiş";

  // Aynı tipte birden fazla nokta olabilir — tekilleştir
  const types = [...new Set(locations.map((l) => l.type))];

  return (
    <Card onPress={onPress}>
      <View className="flex-row">
        <Avatar name={profile.full_name} uri={profile.avatar_url} size={56} />

        <View className="flex-1 ml-md">
          <View className="flex-row items-center">
            <Text className="text-ink text-lg font-semibold flex-shrink" numberOfLines={1}>
              {profile.full_name ?? "İsimsiz"}
            </Text>
            {trainer.is_verified ? (
              <Ionicons
                name="checkmark-circle"
                size={16}
                color={colors.lime}
                style={{ marginLeft: 4 }}
              />
            ) : null}
          </View>

          <View className="flex-row items-center mt-xs">
            <Ionicons name="star" size={13} color={colors.warning} />
            <Text className="text-ink text-sm ml-xs font-medium">
              {trainer.rating_avg.toFixed(1)}
            </Text>
            <Text className="text-inkFaint text-sm ml-xs">
              ({trainer.rating_count})
            </Text>
            {trainer.experience_years ? (
              <Text className="text-inkMuted text-sm ml-sm">
                · {trainer.experience_years} yıl
              </Text>
            ) : null}
          </View>

          <View className="flex-row items-center mt-xs">
            <Ionicons name="location-outline" size={13} color={colors.inkFaint} />
            <Text className="text-inkMuted text-sm ml-xs flex-1" numberOfLines={1}>
              {place}
            </Text>
          </View>
        </View>

        <View className="items-end ml-sm">
          <Text className="text-lime text-lg font-bold">
            {formatPrice(trainer.hourly_rate, trainer.currency)}
          </Text>
          <Text className="text-inkFaint text-sm">/ seans</Text>
        </View>
      </View>

      {trainer.specialties.length > 0 || types.length > 0 ? (
        <View className="flex-row flex-wrap mt-md">
          {trainer.specialties.slice(0, 3).map((s) => (
            <View
              key={s}
              className="bg-surfaceAlt rounded-pill px-sm py-xs mr-xs mb-xs"
            >
              <Text className="text-inkMuted text-sm">{s}</Text>
            </View>
          ))}
          {types.map((t) => (
            <View
              key={t}
              className="border border-border rounded-pill px-sm py-xs mr-xs mb-xs"
            >
              <Text className="text-inkFaint text-sm">{workLocationLabel[t]}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </Card>
  );
}
