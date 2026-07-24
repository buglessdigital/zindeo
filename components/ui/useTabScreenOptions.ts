import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors } from "@/lib/theme";

/**
 * (athlete) ve (trainer) sekme çubuklarının ortak görünümü.
 *
 * Yükseklik güvenli alana göre hesaplanır — sabit değer verilirse iPhone'un
 * home indicator'ı etiketlerin üstüne biner, web'de ise etiketler kırpılır.
 */
export function useTabScreenOptions() {
  const insets = useSafeAreaInsets();

  return {
    headerShown: false,
    tabBarActiveTintColor: colors.lime,
    tabBarInactiveTintColor: colors.inkMuted,
    // Yükseklik hesabı: ikon 24 + etiket ~14 = 38px içerik gerekir.
    // Sekme öğesinin kendi 5+5 dolgusu ve çubuğun 4+4 dolgusu üstüne binince
    // 60'ın altında etiket eziliyor ve overflow:hidden ile kırpılıyor.
    tabBarStyle: {
      backgroundColor: colors.surface,
      borderTopColor: colors.border,
      height: 60 + insets.bottom,
      paddingTop: 4,
      paddingBottom: insets.bottom + 4,
    },
    tabBarLabelStyle: { fontSize: 11, lineHeight: 14 },
  };
}
