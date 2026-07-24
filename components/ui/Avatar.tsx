import { View, Text, Image } from "react-native";

type Props = {
  name?: string | null;
  uri?: string | null;
  size?: number;
};

/** İsmin baş harfleri: "Deniz Kaya" → "DK" */
function initials(name?: string | null): string {
  if (!name) return "?";
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

export function Avatar({ name, uri, size = 48 }: Props) {
  if (uri) {
    return (
      <Image
        source={{ uri }}
        style={{ width: size, height: size, borderRadius: size / 2 }}
        accessibilityLabel={name ?? undefined}
      />
    );
  }

  return (
    <View
      className="bg-surfaceAlt border border-border items-center justify-center"
      style={{ width: size, height: size, borderRadius: size / 2 }}
    >
      <Text className="text-inkMuted font-semibold" style={{ fontSize: size * 0.36 }}>
        {initials(name)}
      </Text>
    </View>
  );
}
