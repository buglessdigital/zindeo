import { Ionicons } from "@expo/vector-icons";

export type IconName = keyof typeof Ionicons.glyphMap;

/**
 * Sekme ikonu — seçiliyken dolu, değilken çizgili varyant.
 * (athlete) ve (trainer) layout'ları bunu paylaşır.
 */
export function TabIcon({
  active,
  inactive,
  focused,
  color,
  size,
}: {
  active: IconName;
  inactive: IconName;
  focused: boolean;
  color: string;
  size: number;
}) {
  return <Ionicons name={focused ? active : inactive} size={size} color={color} />;
}
