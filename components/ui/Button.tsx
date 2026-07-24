import { Pressable, Text, ActivityIndicator, View } from "react-native";
import type { ReactNode } from "react";
import { colors } from "@/lib/theme";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "md" | "lg";

type Props = {
  label: string;
  onPress?: () => void;
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  disabled?: boolean;
  /** Metnin soluna ikon/görsel. */
  icon?: ReactNode;
  fullWidth?: boolean;
};

const base = "flex-row items-center justify-center rounded-card";

const sizes: Record<Size, string> = {
  md: "h-12 px-md",
  lg: "h-14 px-lg",
};

const variants: Record<Variant, { box: string; text: string; spinner: string }> = {
  primary: {
    box: "bg-lime active:bg-lime/80",
    text: "text-onLime font-semibold",
    spinner: colors.onLime,
  },
  secondary: {
    box: "bg-surface border border-border active:bg-surfaceAlt",
    text: "text-ink font-semibold",
    spinner: colors.ink,
  },
  ghost: {
    box: "bg-transparent active:bg-surface",
    text: "text-inkMuted font-medium",
    spinner: colors.inkMuted,
  },
  danger: {
    box: "bg-danger active:opacity-80",
    text: "text-ink font-semibold",
    spinner: colors.ink,
  },
};

export function Button({
  label,
  onPress,
  variant = "primary",
  size = "lg",
  loading = false,
  disabled = false,
  icon,
  fullWidth = true,
}: Props) {
  const v = variants[variant];
  const isOff = disabled || loading;

  return (
    <Pressable
      onPress={onPress}
      disabled={isOff}
      accessibilityRole="button"
      accessibilityState={{ disabled: isOff, busy: loading }}
      className={`${base} ${sizes[size]} ${v.box} ${fullWidth ? "w-full" : "self-start"} ${
        isOff ? "opacity-40" : ""
      }`}
    >
      {loading ? (
        <ActivityIndicator color={v.spinner} />
      ) : (
        <>
          {icon ? <View className="mr-sm">{icon}</View> : null}
          <Text className={`text-base ${v.text}`}>{label}</Text>
        </>
      )}
    </Pressable>
  );
}
