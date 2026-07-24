import { View, ScrollView, KeyboardAvoidingView, Platform } from "react-native";
import { SafeAreaView, type Edge } from "react-native-safe-area-context";
import type { ReactNode } from "react";

type Props = {
  children: ReactNode;
  /** İçerik uzunsa kaydırılabilir yap (form ekranları için). */
  scroll?: boolean;
  /** Güvenli alan kenarları. Tab bar olan ekranlarda "bottom" hariç tutulur. */
  edges?: Edge[];
  /** Varsayılan yatay iç boşluğu kapat (tam genişlik görseller için). */
  padded?: boolean;
  className?: string;
};

/**
 * Tüm ekranların ortak kabuğu: koyu zemin, güvenli alan ve klavye davranışı.
 * Ekranlarda doğrudan <View className="flex-1 bg-slate"> yazmak yerine bunu
 * kullanın — çentik/klavye davranışı tek yerden yönetilsin.
 */
export function Screen({
  children,
  scroll = false,
  edges = ["top", "bottom"],
  padded = true,
  className = "",
}: Props) {
  const inner = padded ? "px-md" : "";

  return (
    <SafeAreaView edges={edges} className="flex-1 bg-slate">
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        className="flex-1"
      >
        {scroll ? (
          <ScrollView
            className={`flex-1 ${inner} ${className}`}
            contentContainerStyle={{ flexGrow: 1 }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {children}
          </ScrollView>
        ) : (
          <View className={`flex-1 ${inner} ${className}`}>{children}</View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
