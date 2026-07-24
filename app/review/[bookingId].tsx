import { useState } from "react";
import { View, Text, TextInput, Pressable, Alert } from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { StarRating } from "@/components/ui/StarRating";
import { useAuth } from "@/lib/auth";
import { colors } from "@/lib/theme";
import { authErrorMessage } from "@/lib/auth-errors";
import { useSubmitReview } from "@/lib/queries/review";

// F-016: Değerlendirme ekranı. Randevu listesindeki tamamlanan seansın
// "Değerlendir" butonundan açılır; parametreleri o karttan gelir.

export default function ReviewScreen() {
  const { session } = useAuth();
  const params = useLocalSearchParams<{
    bookingId: string;
    trainerId: string;
    trainerName?: string;
    avatarUrl?: string;
  }>();

  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const submit = useSubmitReview();

  const send = async () => {
    if (rating === 0 || !session) return;
    try {
      await submit.mutateAsync({
        bookingId: params.bookingId,
        athleteId: session.user.id,
        trainerId: params.trainerId,
        rating,
        comment: comment.trim() || null,
      });
      router.back();
    } catch (e) {
      Alert.alert("Değerlendirme gönderilemedi", authErrorMessage(e));
    }
  };

  return (
    <View className="flex-1 bg-slate">
      <SafeAreaView edges={["top"]}>
        <View className="flex-row items-center px-sm py-sm">
          <Pressable
            onPress={() => router.back()}
            accessibilityLabel="Kapat"
            hitSlop={8}
            className="w-10 h-10 items-center justify-center"
          >
            <Ionicons name="close" size={24} color={colors.ink} />
          </Pressable>
          <Text className="text-ink text-lg font-semibold ml-sm">Değerlendir</Text>
        </View>
      </SafeAreaView>

      <View className="flex-1 px-md pt-lg items-center">
        <Avatar name={params.trainerName} uri={params.avatarUrl} size={80} />
        <Text className="text-ink text-xl font-bold mt-md">
          {params.trainerName ?? "Antrenör"}
        </Text>
        <Text className="text-inkMuted text-base mt-xs text-center">
          Seansın nasıldı?
        </Text>

        <View className="mt-lg">
          <StarRating value={rating} onChange={setRating} size={44} />
        </View>

        <TextInput
          value={comment}
          onChangeText={setComment}
          placeholder="Bir yorum ekle (isteğe bağlı)"
          placeholderTextColor={colors.inkFaint}
          selectionColor={colors.lime}
          multiline
          numberOfLines={4}
          textAlignVertical="top"
          className="w-full mt-xl h-28 rounded-md bg-surface border border-border px-md py-sm text-ink text-base"
        />
      </View>

      <SafeAreaView edges={["bottom"]} className="px-md">
        <Button
          label="Gönder"
          onPress={send}
          disabled={rating === 0}
          loading={submit.isPending}
        />
        <View className="h-md" />
      </SafeAreaView>
    </View>
  );
}
