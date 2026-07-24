import { Pressable, Text } from "react-native";

type Props = {
  label: string;
  selected?: boolean;
  onPress?: () => void;
};

/** Filtre etiketi — seçiliyken vurgu rengiyle dolar. */
export function Chip({ label, selected = false, onPress }: Props) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      className={`h-9 px-md rounded-pill border justify-center ${
        selected
          ? "bg-lime border-lime"
          : "bg-surface border-border active:bg-surfaceAlt"
      }`}
    >
      <Text
        className={`text-sm font-medium ${selected ? "text-onLime" : "text-inkMuted"}`}
      >
        {label}
      </Text>
    </Pressable>
  );
}
