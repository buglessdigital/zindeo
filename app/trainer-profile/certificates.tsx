import { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  ActivityIndicator,
  Alert,
  Linking,
} from "react-native";
import { router } from "expo-router";
import * as DocumentPicker from "expo-document-picker";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useAuth } from "@/lib/auth";
import { colors } from "@/lib/theme";
import { authErrorMessage } from "@/lib/auth-errors";
import {
  useMyCertificates,
  useAddCertificate,
  useDeleteCertificate,
  getCertificateUrl,
  type PickedFile,
  type MyCertificate,
} from "@/lib/queries/certificates";
import type { VerificationStatus } from "@/types";

// F-026: Sertifika/lisans yükleme ve doğrulama durumu.

const STATUS: Record<
  VerificationStatus,
  { label: string; bg: string; text: string; icon: keyof typeof Ionicons.glyphMap }
> = {
  pending: { label: "İnceleniyor", bg: "bg-warning/20", text: "text-warning", icon: "hourglass-outline" },
  approved: { label: "Onaylandı", bg: "bg-lime/20", text: "text-lime", icon: "checkmark-circle" },
  rejected: { label: "Reddedildi", bg: "bg-danger/15", text: "text-danger", icon: "close-circle" },
};

export default function TrainerCertificates() {
  const { session } = useAuth();
  const trainerId = session?.user.id;
  const { data, isPending } = useMyCertificates(trainerId);
  const add = useAddCertificate(trainerId);
  const del = useDeleteCertificate(trainerId);

  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState("");
  const [issuer, setIssuer] = useState("");
  const [file, setFile] = useState<PickedFile | null>(null);

  const pick = async () => {
    const res = await DocumentPicker.getDocumentAsync({
      type: ["image/jpeg", "image/png", "image/webp", "application/pdf"],
      copyToCacheDirectory: true,
    });
    if (res.canceled || !res.assets?.[0]) return;
    const a = res.assets[0];
    setFile({ uri: a.uri, name: a.name, mimeType: a.mimeType ?? null });
  };

  const reset = () => {
    setAdding(false);
    setTitle("");
    setIssuer("");
    setFile(null);
  };

  const submit = async () => {
    if (!title.trim()) {
      Alert.alert("Eksik bilgi", "Sertifikaya bir ad ver.");
      return;
    }
    try {
      await add.mutateAsync({
        title: title.trim(),
        issuer: issuer.trim() || null,
        file,
      });
      reset();
    } catch (e) {
      Alert.alert("Yüklenemedi", authErrorMessage(e));
    }
  };

  const openDoc = async (cert: MyCertificate) => {
    if (!cert.documentPath) return;
    const url = await getCertificateUrl(cert.documentPath);
    if (url) Linking.openURL(url);
    else Alert.alert("Açılamadı", "Belge bağlantısı oluşturulamadı.");
  };

  const confirmDelete = (cert: MyCertificate) =>
    Alert.alert("Sertifikayı sil", `"${cert.title}" silinsin mi?`, [
      { text: "Vazgeç", style: "cancel" },
      {
        text: "Sil",
        style: "destructive",
        onPress: () =>
          del.mutateAsync(cert).catch((e) => Alert.alert("Silinemedi", authErrorMessage(e))),
      },
    ]);

  return (
    <View className="flex-1 bg-slate">
      <SafeAreaView edges={["top"]}>
        <View className="flex-row items-center px-sm py-sm">
          <Pressable onPress={() => router.back()} accessibilityLabel="Geri" hitSlop={8} className="w-10 h-10 items-center justify-center">
            <Ionicons name="chevron-back" size={24} color={colors.ink} />
          </Pressable>
          <Text className="text-ink text-lg font-semibold ml-sm flex-1">Sertifikalar</Text>
          {!adding ? (
            <Pressable onPress={() => setAdding(true)} accessibilityLabel="Yeni sertifika" hitSlop={8} className="w-10 h-10 items-center justify-center">
              <Ionicons name="add" size={26} color={colors.lime} />
            </Pressable>
          ) : null}
        </View>
      </SafeAreaView>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <Text className="text-inkMuted text-sm leading-5 mb-md">
          Sertifikaların ekibimizce incelenir. Onaylandığında profilinde
          &quot;doğrulanmış&quot; rozeti görünür.
        </Text>

        {adding ? (
          <Card>
            <Text className="text-ink text-lg font-semibold mb-md">Yeni sertifika</Text>
            <View className="gap-md">
              <Input label="Sertifika adı" value={title} onChangeText={setTitle} placeholder="Örn. NASM CPT" />
              <Input label="Veren kurum" value={issuer} onChangeText={setIssuer} placeholder="Örn. NASM" />

              <View>
                <Text className="text-inkMuted text-sm mb-xs font-medium">Belge</Text>
                <Pressable
                  onPress={pick}
                  className="flex-row items-center bg-surfaceAlt border border-border rounded-md px-md py-md active:opacity-80"
                >
                  <Ionicons name={file ? "document-text" : "cloud-upload-outline"} size={20} color={colors.lime} />
                  <Text className="text-ink text-base ml-sm flex-1" numberOfLines={1}>
                    {file ? file.name : "Dosya seç (PDF veya görsel)"}
                  </Text>
                  {file ? (
                    <Pressable onPress={() => setFile(null)} hitSlop={8} accessibilityLabel="Dosyayı kaldır">
                      <Ionicons name="close-circle" size={18} color={colors.inkFaint} />
                    </Pressable>
                  ) : null}
                </Pressable>
                <Text className="text-inkFaint text-sm mt-xs">En fazla 5 MB.</Text>
              </View>
            </View>

            <View className="flex-row gap-sm mt-lg">
              <View className="flex-1"><Button label="Vazgeç" variant="ghost" size="md" onPress={reset} /></View>
              <View className="flex-1"><Button label="Gönder" size="md" onPress={submit} loading={add.isPending} /></View>
            </View>
          </Card>
        ) : isPending ? (
          <View className="py-xl items-center"><ActivityIndicator color={colors.lime} /></View>
        ) : (data?.length ?? 0) === 0 ? (
          <View className="items-center pt-xl px-lg">
            <Ionicons name="ribbon-outline" size={40} color={colors.inkFaint} />
            <Text className="text-ink text-lg font-semibold mt-md text-center">Henüz sertifika yok</Text>
            <Text className="text-inkMuted text-base mt-xs text-center leading-6">
              Lisans veya sertifikanı yükleyerek profilini doğrulat.
            </Text>
            <View className="mt-lg w-full">
              <Button label="Sertifika ekle" onPress={() => setAdding(true)} />
            </View>
          </View>
        ) : (
          <View className="gap-md">
            {data!.map((c) => {
              const s = STATUS[c.status];
              return (
                <Card key={c.id}>
                  <View className="flex-row items-start">
                    <Ionicons name="ribbon" size={20} color={colors.lime} />
                    <View className="flex-1 ml-sm">
                      <Text className="text-ink text-base font-semibold">{c.title}</Text>
                      {c.issuer ? (
                        <Text className="text-inkMuted text-sm mt-xs">{c.issuer}</Text>
                      ) : null}
                    </View>
                    <View className={`flex-row items-center px-sm py-xs rounded-pill ${s.bg}`}>
                      <Ionicons name={s.icon} size={13} color={c.status === "approved" ? colors.lime : c.status === "rejected" ? colors.danger : colors.warning} />
                      <Text className={`text-sm font-medium ml-xs ${s.text}`}>{s.label}</Text>
                    </View>
                  </View>

                  {c.reviewNote ? (
                    <Text className="text-inkMuted text-sm mt-sm leading-5">{c.reviewNote}</Text>
                  ) : null}

                  <View className="flex-row gap-sm mt-md">
                    {c.documentPath ? (
                      <View className="flex-1">
                        <Button label="Belgeyi gör" variant="secondary" size="md" onPress={() => openDoc(c)} />
                      </View>
                    ) : null}
                    <View className={c.documentPath ? "" : "flex-1"}>
                      <Button label="Sil" variant="ghost" size="md" fullWidth={!c.documentPath} onPress={() => confirmDelete(c)} />
                    </View>
                  </View>
                </Card>
              );
            })}
          </View>
        )}
      </ScrollView>
    </View>
  );
}
