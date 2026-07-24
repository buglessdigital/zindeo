import { View, Text } from "react-native";
import { Screen } from "@/components/ui/Screen";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/lib/auth";

// F-010: Sporcu ana sayfası.
// Şu an kabuk + oturum bilgisi. Yaklaşan seans, önerilen PT'ler ve
// gelişim özeti kartları PRD onaylanınca doldurulacak.

export default function AthleteHome() {
  const { profile, signOut } = useAuth();
  const firstName = profile?.full_name?.split(" ")[0] ?? "Sporcu";

  return (
    <Screen scroll edges={["top"]}>
      <View className="py-lg">
        <Text className="text-inkMuted text-base">Merhaba,</Text>
        <Text className="text-ink text-3xl font-bold mt-xs">{firstName}</Text>

        <View className="gap-md mt-xl">
          <Card>
            <Text className="text-inkMuted text-sm font-medium">
              YAKLAŞAN SEANS
            </Text>
            <Text className="text-ink text-lg mt-sm">Planlanmış seansın yok.</Text>
            <Text className="text-inkMuted text-base mt-xs leading-6">
              Arama sekmesinden sana uygun bir antrenör bulabilirsin.
            </Text>
          </Card>

          <Card>
            <Text className="text-inkMuted text-sm font-medium">
              GELİŞİM ÖZETİ
            </Text>
            <Text className="text-ink text-lg mt-sm">Henüz veri yok — F-014</Text>
          </Card>
        </View>

        <View className="mt-xxl">
          <Button label="Çıkış yap" variant="ghost" onPress={signOut} />
        </View>
      </View>
    </Screen>
  );
}
