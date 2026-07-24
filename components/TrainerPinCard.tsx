import { View, Text } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Card } from "@/components/ui/Card";
import { Avatar } from "@/components/ui/Avatar";
import { colors } from "@/lib/theme";
import { workLocationLabel, formatPrice } from "@/lib/labels";
import type { TrainerPin } from "@/lib/queries/trainerLocations";

/**
 * Bir çalışma noktasının kompakt kartı — haritada işaretçi seçilince alt
 * kısımda, web yedeğinde ise liste öğesi olarak kullanılır.
 */
export function TrainerPinCard({
  pin,
  onPress,
}: {
  pin: TrainerPin;
  onPress?: () => void;
}) {
  const t = pin.trainer;
  const place =
    [pin.district, pin.city].filter(Boolean).join(", ") || pin.name;

  return (
    <Card onPress={onPress}>
      <View className="flex-row items-center">
        <Avatar name={t.fullName} uri={t.avatarUrl} size={48} />

        <View className="flex-1 ml-md">
          <View className="flex-row items-center">
            <Text
              className="text-ink text-base font-semibold flex-shrink"
              numberOfLines={1}
            >
              {t.fullName ?? "İsimsiz"}
            </Text>
            {t.isVerified ? (
              <Ionicons
                name="checkmark-circle"
                size={15}
                color={colors.lime}
                style={{ marginLeft: 4 }}
              />
            ) : null}
          </View>

          <View className="flex-row items-center mt-xs">
            <Ionicons name="star" size={12} color={colors.warning} />
            <Text className="text-ink text-sm ml-xs font-medium">
              {t.ratingAvg.toFixed(1)}
            </Text>
            <Text className="text-inkFaint text-sm ml-xs">
              ({t.ratingCount})
            </Text>
            <View className="border border-border rounded-pill px-sm ml-sm">
              <Text className="text-inkFaint text-sm">
                {workLocationLabel[pin.type]}
              </Text>
            </View>
          </View>

          <View className="flex-row items-center mt-xs">
            <Ionicons name="location-outline" size={12} color={colors.inkFaint} />
            <Text className="text-inkMuted text-sm ml-xs flex-1" numberOfLines={1}>
              {place}
            </Text>
          </View>
        </View>

        <Text className="text-lime text-base font-bold ml-sm">
          {formatPrice(t.hourlyRate, t.currency)}
        </Text>
      </View>
    </Card>
  );
}
