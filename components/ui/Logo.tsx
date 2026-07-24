import { View, Text } from "react-native";

type Props = {
  size?: number;
  /** Marka adını işaretin altına yaz. */
  withWordmark?: boolean;
};

/**
 * Geçici marka işareti — assets/icon.png ile aynı geometri (halka + iç daire).
 * Gerçek logo geldiğinde burası SVG/görsel ile değiştirilecek.
 */
export function Logo({ size = 72, withWordmark = false }: Props) {
  const ring = size;
  const ringBorder = Math.round(size * 0.14);
  const core = Math.round(size * 0.3);

  return (
    <View className="items-center">
      <View
        className="items-center justify-center rounded-pill border-lime"
        style={{ width: ring, height: ring, borderWidth: ringBorder }}
      >
        <View
          className="rounded-pill bg-lime"
          style={{ width: core, height: core }}
        />
      </View>

      {withWordmark ? (
        <Text
          className="text-ink font-bold mt-md tracking-widest"
          style={{ fontSize: Math.round(size * 0.33) }}
        >
          ZINDEO
        </Text>
      ) : null}
    </View>
  );
}
