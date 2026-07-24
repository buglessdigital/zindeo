import { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Switch,
  ActivityIndicator,
  Alert,
} from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Avatar } from "@/components/ui/Avatar";
import { useAuth } from "@/lib/auth";
import { colors } from "@/lib/theme";
import { authErrorMessage } from "@/lib/auth-errors";
import {
  useMyTrainerProfile,
  useSaveTrainerProfile,
  useSetListed,
} from "@/lib/queries/trainerProfile";

// F-025: Antrenör profil düzenleme + yayınlama.

function NavRow({
  icon,
  label,
  value,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      className="flex-row items-center bg-surface border border-border rounded-md px-md py-md active:bg-surfaceAlt"
    >
      <Ionicons name={icon} size={20} color={colors.lime} />
      <View className="flex-1 ml-md">
        <Text className="text-ink text-base">{label}</Text>
        <Text className="text-inkMuted text-sm mt-xs">{value}</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.inkFaint} />
    </Pressable>
  );
}

export default function TrainerProfileEdit() {
  const { session } = useAuth();
  const trainerId = session?.user.id;
  const { data, isPending, isError, refetch } = useMyTrainerProfile(trainerId);
  const save = useSaveTrainerProfile(trainerId);
  const setListed = useSetListed(trainerId);

  // Yerel form durumu
  const [fullName, setFullName] = useState("");
  const [city, setCity] = useState("");
  const [district, setDistrict] = useState("");
  const [bio, setBio] = useState("");
  const [specialties, setSpecialties] = useState<string[]>([]);
  const [specInput, setSpecInput] = useState("");
  const [rate, setRate] = useState("");
  const [duration, setDuration] = useState("");
  const [experience, setExperience] = useState("");

  // Formu yalnızca ilk veri gelişinde doldur (sonraki tazelemeler kullanıcının
  // yazdığını ezmesin). Alt ekranlardan (konum/müsaitlik) dönüldüğünde bu ekran
  // yeniden mount olduğu için tekrar doldurulur.
  const hydrated = useRef(false);
  useEffect(() => {
    if (!data || hydrated.current) return;
    hydrated.current = true;
    setFullName(data.fullName ?? "");
    setCity(data.city ?? "");
    setDistrict(data.district ?? "");
    setBio(data.bio ?? "");
    setSpecialties(data.specialties);
    setRate(data.hourlyRate != null ? String(data.hourlyRate) : "");
    setDuration(String(data.sessionDurationMin));
    setExperience(data.experienceYears != null ? String(data.experienceYears) : "");
  }, [data]);

  const addSpecialty = () => {
    const v = specInput.trim();
    if (v && !specialties.includes(v)) setSpecialties([...specialties, v]);
    setSpecInput("");
  };

  const onSave = async () => {
    try {
      await save.mutateAsync({
        fullName: fullName.trim(),
        city: city.trim(),
        district: district.trim(),
        bio: bio.trim(),
        specialties,
        hourlyRate: rate.trim() ? Number(rate) : null,
        sessionDurationMin: duration.trim() ? Number(duration) : 60,
        experienceYears: experience.trim() ? Number(experience) : null,
      });
      Alert.alert("Kaydedildi", "Profilin güncellendi.");
    } catch (e) {
      Alert.alert("Kaydedilemedi", authErrorMessage(e));
    }
  };

  const canList =
    !!data && data.workLocations.length > 0 && data.availability.length > 0;

  const toggleListed = async (next: boolean) => {
    if (next && !canList) {
      Alert.alert(
        "Önce eksikleri tamamla",
        "Aramada görünmek için en az bir çalışma noktası ve bir müsaitlik saati eklemelisin.",
      );
      return;
    }
    try {
      await setListed.mutateAsync(next);
    } catch (e) {
      Alert.alert("Güncellenemedi", authErrorMessage(e));
    }
  };

  if (isPending) {
    return (
      <View className="flex-1 bg-slate items-center justify-center">
        <ActivityIndicator color={colors.lime} />
      </View>
    );
  }
  if (isError || !data) {
    return (
      <SafeAreaView className="flex-1 bg-slate items-center justify-center px-lg">
        <Text className="text-ink text-lg font-semibold text-center">
          Profil yüklenemedi
        </Text>
        <View className="mt-lg w-full">
          <Button label="Tekrar dene" variant="secondary" onPress={() => refetch()} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <View className="flex-1 bg-slate">
      <SafeAreaView edges={["top"]}>
        <View className="flex-row items-center px-sm py-sm">
          <Pressable
            onPress={() => router.back()}
            accessibilityLabel="Geri"
            hitSlop={8}
            className="w-10 h-10 items-center justify-center"
          >
            <Ionicons name="chevron-back" size={24} color={colors.ink} />
          </Pressable>
          <Text className="text-ink text-lg font-semibold ml-sm">Profili düzenle</Text>
        </View>
      </SafeAreaView>

      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Yayınlama */}
        <View className="flex-row items-center bg-surface border border-border rounded-md px-md py-md">
          <View className="flex-1 mr-md">
            <Text className="text-ink text-base font-semibold">Aramada görün</Text>
            <Text className="text-inkMuted text-sm mt-xs leading-5">
              {data.isListed
                ? "Profilin sporcular tarafından bulunabilir."
                : canList
                  ? "Açtığında sporcular seni bulabilir."
                  : "Çalışma noktası ve müsaitlik ekledikten sonra açabilirsin."}
            </Text>
          </View>
          <Switch
            value={data.isListed}
            onValueChange={toggleListed}
            trackColor={{ true: colors.lime, false: colors.surfaceAlt }}
            thumbColor={colors.ink}
            disabled={setListed.isPending}
          />
        </View>

        <View className="items-center my-lg">
          <Avatar name={fullName} uri={data.avatarUrl} size={80} />
          {data.isVerified ? (
            <View className="flex-row items-center mt-sm">
              <Ionicons name="checkmark-circle" size={15} color={colors.lime} />
              <Text className="text-lime text-sm ml-xs">Doğrulanmış</Text>
            </View>
          ) : null}
        </View>

        <View className="gap-md">
          <Input label="Ad Soyad" value={fullName} onChangeText={setFullName} />
          <View className="flex-row gap-md">
            <View className="flex-1">
              <Input label="Şehir" value={city} onChangeText={setCity} />
            </View>
            <View className="flex-1">
              <Input label="İlçe" value={district} onChangeText={setDistrict} />
            </View>
          </View>
          <Input
            label="Hakkında"
            value={bio}
            onChangeText={setBio}
            placeholder="Kendini kısaca tanıt"
            multiline
            numberOfLines={3}
            style={{ height: 84, textAlignVertical: "top", paddingTop: 10 }}
          />

          {/* Uzmanlıklar */}
          <View>
            <Text className="text-inkMuted text-sm mb-xs font-medium">Uzmanlıklar</Text>
            <View className="flex-row flex-wrap gap-xs mb-sm">
              {specialties.map((s) => (
                <Pressable
                  key={s}
                  onPress={() => setSpecialties(specialties.filter((x) => x !== s))}
                  className="flex-row items-center bg-surface border border-border rounded-pill px-md py-xs"
                >
                  <Text className="text-ink text-sm">{s}</Text>
                  <Ionicons name="close" size={14} color={colors.inkMuted} style={{ marginLeft: 4 }} />
                </Pressable>
              ))}
            </View>
            <View className="flex-row gap-sm">
              <View className="flex-1">
                <Input
                  value={specInput}
                  onChangeText={setSpecInput}
                  placeholder="Uzmanlık ekle"
                  onSubmitEditing={addSpecialty}
                  returnKeyType="done"
                />
              </View>
              <Button label="Ekle" variant="secondary" size="md" fullWidth={false} onPress={addSpecialty} />
            </View>
          </View>

          <View className="flex-row gap-md">
            <View className="flex-1">
              <Input
                label="Seans ücreti (₺)"
                value={rate}
                onChangeText={setRate}
                keyboardType="numeric"
                placeholder="1000"
              />
            </View>
            <View className="flex-1">
              <Input
                label="Süre (dk)"
                value={duration}
                onChangeText={setDuration}
                keyboardType="numeric"
                placeholder="60"
              />
            </View>
          </View>
          <Input
            label="Deneyim (yıl)"
            value={experience}
            onChangeText={setExperience}
            keyboardType="numeric"
            placeholder="5"
          />
        </View>

        <View className="mt-lg">
          <Button label="Kaydet" onPress={onSave} loading={save.isPending} />
        </View>

        {/* Alt bölümler */}
        <View className="gap-sm mt-xl">
          <NavRow
            icon="location"
            label="Çalışma noktaları"
            value={`${data.workLocations.length} nokta`}
            onPress={() => router.push("/trainer-profile/locations")}
          />
          <NavRow
            icon="time"
            label="Müsaitlik saatleri"
            value={`${data.availability.length} zaman aralığı`}
            onPress={() => router.push("/trainer-profile/availability")}
          />
          <NavRow
            icon="ribbon"
            label="Sertifikalar"
            value={data.isVerified ? "Doğrulanmış" : "Doğrulama için belge yükle"}
            onPress={() => router.push("/trainer-profile/certificates")}
          />
        </View>
      </ScrollView>
    </View>
  );
}
