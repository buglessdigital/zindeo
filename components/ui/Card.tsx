import { View, Pressable } from "react-native";
import type { ReactNode } from "react";

type Props = {
  children: ReactNode;
  onPress?: () => void;
  /** Seçili hâl — rol seçimi gibi kart bazlı seçimlerde. */
  selected?: boolean;
  className?: string;
};

export function Card({ children, onPress, selected = false, className = "" }: Props) {
  const box = `rounded-card bg-surface border p-md ${
    selected ? "border-lime" : "border-border"
  } ${className}`;

  if (!onPress) {
    return <View className={box}>{children}</View>;
  }

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      className={`${box} active:bg-surfaceAlt`}
    >
      {children}
    </Pressable>
  );
}
