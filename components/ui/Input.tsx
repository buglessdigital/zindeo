import { View, Text, TextInput, type TextInputProps } from "react-native";
import { useState } from "react";
import { colors } from "@/lib/theme";

type Props = TextInputProps & {
  label?: string;
  /** Alan altında kırmızı hata metni; doluysa kenarlık da kırmızıya döner. */
  error?: string;
  hint?: string;
};

export function Input({ label, error, hint, ...rest }: Props) {
  const [focused, setFocused] = useState(false);

  const borderClass = error
    ? "border-danger"
    : focused
      ? "border-lime"
      : "border-border";

  return (
    <View className="w-full">
      {label ? (
        <Text className="text-inkMuted text-sm mb-xs font-medium">{label}</Text>
      ) : null}

      <TextInput
        placeholderTextColor={colors.inkFaint}
        selectionColor={colors.lime}
        className={`h-12 w-full rounded-md bg-surface border ${borderClass} px-md text-ink text-base`}
        onFocus={(e) => {
          setFocused(true);
          rest.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          rest.onBlur?.(e);
        }}
        {...rest}
      />

      {error ? (
        <Text className="text-danger text-sm mt-xs">{error}</Text>
      ) : hint ? (
        <Text className="text-inkFaint text-sm mt-xs">{hint}</Text>
      ) : null}
    </View>
  );
}
