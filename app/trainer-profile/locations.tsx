import { useState } from "react";
import { View, Text, ScrollView, Pressable, ActivityIndicator, Alert } from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useAuth } from "@/lib/auth";
import { colors } from "@/lib/theme";
import { workLocationLabel } from "@/lib/labels";
import { authErrorMessage } from "@/lib/auth-errors";
import {
  useMyTrainerProfile,
  useSaveWorkLocation,
  useDeleteWorkLocation,
} from "@/lib/queries/trainerProfile";
import type { WorkLocationType } from "@/types";

// F-025: Çalışma noktaları yönetimi.

const TYPES: WorkLocationType[] = ["gym", "studio", "outdoor", "home_visit"];

type Editing = {
  id: string | null;
  type: WorkLocationType;
  name: string;
  city: string;
  district: string;
  lat: string;
  lng: string;
};

const blank: Editing = {
  id: null,
  type: "gym",
  name: "",
  city: "",
  district: "",
  lat: "",
  lng: "",
};

export default function TrainerLocations() {
  const { session } = useAuth();
  const trainerId = session?.user.id;
  const { data, isPending } = useMyTrainerProfile(trainerId);
  const saveLoc = useSaveWorkLocation(trainerId);
  const deleteLoc = useDeleteWorkLocation(trainerId);
  const [editing, setEditing] = useState<Editing | null>(null);

  const save = async () => {
    if (!editing) return;
    if (!editing.name.trim()) {
      Alert.alert("Eksik bilgi", "Noktaya bir ad ver.");
      return;
    }
    try {
      await saveLoc.mutateAsync({
        id: editing.id,
        input: {
          type: editing.type,
          name: editing.name.trim(),
          city: editing.city.trim(),
          district: editing.district.trim(),
          lat: editing.lat.trim() ? Number(editing.lat) : null,
          lng: editing.lng.trim() ? Number(editing.lng) : null,
        },
      });
      setEditing(null);
    } catch (e) {
      Alert.alert("Kaydedilemedi", authErrorMessage(e));
    }
  };

  const confirmDelete = (id: string, name: string) => {
    Alert.alert("Noktayı sil", `"${name}" silinsin mi?`, [
      { text: "Vazgeç", style: "cancel" },
      {
        text: "Sil",
        style: "destructive",
        onPress: () => deleteLoc.mutateAsync(id).catch((e) => Alert.alert("Silinemedi", authErrorMessage(e))),
      },
    ]);
  };

  return (
    <View className="flex-1 bg-slate">
      <SafeAreaView edges={["top"]}>
        <View className="flex-row items-center px-sm py-sm">
          <Pressable onPress={() => router.back()} accessibilityLabel="Geri" hitSlop={8} className="w-10 h-10 items-center justify-center">
            <Ionicons name="chevron-back" size={24} color={colors.ink} />
          </Pressable>
          <Text className="text-ink text-lg font-semibold ml-sm flex-1">Çalışma noktaları</Text>
          {!editing ? (
            <Pressable onPress={() => setEditing(blank)} accessibilityLabel="Yeni nokta" hitSlop={8} className="w-10 h-10 items-center justify-center">
              <Ionicons name="add" size={26} color={colors.lime} />
            </Pressable>
          ) : null}
        </View>
      </SafeAreaView>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {editing ? (
          <Card>
            <Text className="text-ink text-lg font-semibold mb-md">
              {editing.id ? "Noktayı düzenle" : "Yeni nokta"}
            </Text>

            <Text className="text-inkMuted text-sm mb-xs font-medium">Tür</Text>
            <View className="flex-row flex-wrap gap-xs mb-md">
              {TYPES.map((t) => {
                const active = editing.type === t;
                return (
                  <Pressable
                    key={t}
                    onPress={() => setEditing({ ...editing, type: t })}
                    className={`px-md py-xs rounded-pill border ${active ? "bg-lime border-lime" : "bg-surface border-border"}`}
                  >
                    <Text className={active ? "text-onLime font-medium" : "text-inkMuted"}>
                      {workLocationLabel[t]}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View className="gap-md">
              <Input label="Ad" value={editing.name} onChangeText={(v) => setEditing({ ...editing, name: v })} placeholder="Örn. Fit Studio Kadıköy" />
              <View className="flex-row gap-md">
                <View className="flex-1"><Input label="Şehir" value={editing.city} onChangeText={(v) => setEditing({ ...editing, city: v })} /></View>
                <View className="flex-1"><Input label="İlçe" value={editing.district} onChangeText={(v) => setEditing({ ...editing, district: v })} /></View>
              </View>
              <View className="flex-row gap-md">
                <View className="flex-1"><Input label="Enlem (lat)" value={editing.lat} onChangeText={(v) => setEditing({ ...editing, lat: v })} keyboardType="numeric" placeholder="41.01" /></View>
                <View className="flex-1"><Input label="Boylam (lng)" value={editing.lng} onChangeText={(v) => setEditing({ ...editing, lng: v })} keyboardType="numeric" placeholder="28.98" /></View>
              </View>
              <Text className="text-inkFaint text-sm">
                Haritada görünmek için enlem/boylam gerekli.
              </Text>
            </View>

            <View className="flex-row gap-sm mt-lg">
              <View className="flex-1"><Button label="Vazgeç" variant="ghost" size="md" onPress={() => setEditing(null)} /></View>
              <View className="flex-1"><Button label="Kaydet" size="md" onPress={save} loading={saveLoc.isPending} /></View>
            </View>
          </Card>
        ) : isPending ? (
          <View className="py-xl items-center"><ActivityIndicator color={colors.lime} /></View>
        ) : (data?.workLocations.length ?? 0) === 0 ? (
          <View className="items-center pt-xxl px-lg">
            <Ionicons name="location-outline" size={40} color={colors.inkFaint} />
            <Text className="text-ink text-lg font-semibold mt-md text-center">Henüz nokta yok</Text>
            <Text className="text-inkMuted text-base mt-xs text-center leading-6">
              Sporcuların seni bulabilmesi için en az bir çalışma noktası ekle.
            </Text>
            <View className="mt-lg w-full">
              <Button label="Nokta ekle" onPress={() => setEditing(blank)} />
            </View>
          </View>
        ) : (
          <View className="gap-md">
            {data!.workLocations.map((w) => (
              <Card key={w.id}>
                <View className="flex-row items-center">
                  <Ionicons name="pin" size={20} color={colors.lime} />
                  <View className="flex-1 ml-sm">
                    <Text className="text-ink text-base font-semibold">{w.name}</Text>
                    <Text className="text-inkMuted text-sm mt-xs">
                      {workLocationLabel[w.type]}
                      {w.district ? ` · ${w.district}` : ""}
                      {w.lat == null ? " · konum yok" : ""}
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => setEditing({ id: w.id, type: w.type, name: w.name, city: w.city ?? "", district: w.district ?? "", lat: w.lat != null ? String(w.lat) : "", lng: w.lng != null ? String(w.lng) : "" })}
                    hitSlop={8}
                    className="w-9 h-9 items-center justify-center"
                    accessibilityLabel="Düzenle"
                  >
                    <Ionicons name="create-outline" size={20} color={colors.inkMuted} />
                  </Pressable>
                  <Pressable
                    onPress={() => confirmDelete(w.id, w.name)}
                    hitSlop={8}
                    className="w-9 h-9 items-center justify-center"
                    accessibilityLabel="Sil"
                  >
                    <Ionicons name="trash-outline" size={20} color={colors.danger} />
                  </Pressable>
                </View>
              </Card>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}
