import { View, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@/lib/theme";

type Props = {
  value: number;
  onChange?: (v: number) => void;
  size?: number;
  /** Sadece göster (dokunulamaz). */
  readOnly?: boolean;
};

export function StarRating({ value, onChange, size = 36, readOnly = false }: Props) {
  return (
    <View className="flex-row" accessibilityRole="adjustable">
      {[1, 2, 3, 4, 5].map((n) => {
        const filled = n <= value;
        const star = (
          <Ionicons
            name={filled ? "star" : "star-outline"}
            size={size}
            color={filled ? colors.warning : colors.inkFaint}
          />
        );
        if (readOnly) {
          return (
            <View key={n} style={{ marginRight: 4 }}>
              {star}
            </View>
          );
        }
        return (
          <Pressable
            key={n}
            onPress={() => onChange?.(n)}
            accessibilityLabel={`${n} yıldız`}
            hitSlop={6}
            style={{ marginRight: 4 }}
          >
            {star}
          </Pressable>
        );
      })}
    </View>
  );
}
