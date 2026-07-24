import { useState } from "react";
import { View, Text } from "react-native";
import { router } from "expo-router";
import { Screen } from "@/components/ui/Screen";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { supabase } from "@/lib/supabase";
import { authErrorMessage } from "@/lib/auth-errors";
import { useAuth } from "@/lib/auth";
import type { UserRole } from "@/types";

// F-004: Rol seçimi.
// profiles.role yazılır ve role karşılık gelen detay satırı (athletes/trainers)
// açılır — sonraki ekranlar bu satırın varlığına güvenir.

const OPTIONS: { role: UserRole; title: string; body: string }[] = [
  {
    role: "athlete",
    title: "Sporcuyum",
    body: "Antrenör arıyorum, seans almak ve gelişimimi takip etmek istiyorum.",
  },
  {
    role: "trainer",
    title: "Antrenörüm",
    body: "Müşterilerimi, takvimimi ve gelirimi tek yerden yönetmek istiyorum.",
  },
];

export default function RoleSelect() {
  const { session, refreshProfile } = useAuth();
  const [selected, setSelected] = useState<UserRole | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const confirm = async () => {
    if (!selected || !session) return;
    setLoading(true);
    setError(null);

    try {
      const userId = session.user.id;

      const { error: profileErr } = await supabase
        .from("profiles")
        .update({ role: selected })
        .eq("id", userId);
      if (profileErr) throw profileErr;

      // Role özel detay satırı. Tekrar seçimde çakışmasın diye upsert.
      const detail =
        selected === "trainer"
          ? supabase.from("trainers").upsert({ id: userId })
          : supabase.from("athletes").upsert({ id: userId });

      const { error: detailErr } = await detail;
      if (detailErr) throw detailErr;

      await refreshProfile();

      router.replace(
        selected === "trainer" ? "/(trainer)/dashboard" : "/(athlete)/home",
      );
    } catch (e) {
      setError(authErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen scroll>
      <View className="flex-1 justify-center py-xl">
        <Text className="text-ink text-3xl font-bold">Seni nasıl tanıyalım?</Text>
        <Text className="text-inkMuted text-base mt-sm mb-xl leading-6">
          Bu seçim uygulamanın sana gösterdiği ekranları belirler. Sonradan
          değiştirmek için destekle iletişime geçmen gerekir.
        </Text>

        <View className="gap-md">
          {OPTIONS.map((opt) => (
            <Card
              key={opt.role}
              selected={selected === opt.role}
              onPress={() => setSelected(opt.role)}
            >
              <View className="flex-row items-start">
                <View
                  className={`w-5 h-5 rounded-pill border-2 mt-xs mr-md ${
                    selected === opt.role
                      ? "border-lime bg-lime"
                      : "border-inkFaint"
                  }`}
                />
                <View className="flex-1">
                  <Text className="text-ink text-lg font-semibold">
                    {opt.title}
                  </Text>
                  <Text className="text-inkMuted text-base mt-xs leading-6">
                    {opt.body}
                  </Text>
                </View>
              </View>
            </Card>
          ))}
        </View>

        {error ? (
          <Text className="text-danger text-sm mt-md">{error}</Text>
        ) : null}

        <View className="mt-xl">
          <Button
            label="Devam et"
            onPress={confirm}
            disabled={!selected}
            loading={loading}
          />
        </View>
      </View>
    </Screen>
  );
}
