import { View, Text } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Card } from "@/components/ui/Card";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { StarRating } from "@/components/ui/StarRating";
import { colors } from "@/lib/theme";
import { workLocationLabel, bookingStatusLabel, formatPrice } from "@/lib/labels";
import { longDate, hhmm } from "@/lib/booking/format";
import type { MyBooking } from "@/lib/queries/myBookings";
import type { BookingStatus } from "@/types";

// Duruma göre rozet rengi
const STATUS_STYLE: Record<BookingStatus, { bg: string; text: string }> = {
  pending: { bg: "bg-warning/20", text: "text-warning" },
  confirmed: { bg: "bg-lime/20", text: "text-lime" },
  completed: { bg: "bg-surfaceAlt", text: "text-inkMuted" },
  cancelled_by_athlete: { bg: "bg-danger/15", text: "text-danger" },
  cancelled_by_trainer: { bg: "bg-danger/15", text: "text-danger" },
  no_show: { bg: "bg-danger/15", text: "text-danger" },
};

export function BookingCard({
  booking,
  onPress,
  onCancel,
  onReview,
  cancelling = false,
}: {
  booking: MyBooking;
  onPress?: () => void;
  /** Verilirse ve randevu iptal edilebilirse "İptal et" gösterilir. */
  onCancel?: () => void;
  /** Verilirse ve seans tamamlanmış/değerlendirilmemişse "Değerlendir" gösterilir. */
  onReview?: () => void;
  cancelling?: boolean;
}) {
  const start = new Date(booking.startsAt);
  const end = new Date(booking.endsAt);
  const badge = STATUS_STYLE[booking.status];

  const cancellable =
    (booking.status === "pending" || booking.status === "confirmed") &&
    end.getTime() >= Date.now();
  const reviewable = booking.status === "completed" && booking.reviewId === null;

  return (
    <Card onPress={onPress}>
      <View className="flex-row items-center">
        <Avatar
          name={booking.trainer.fullName}
          uri={booking.trainer.avatarUrl}
          size={44}
        />
        <View className="flex-1 ml-md">
          <Text className="text-ink text-base font-semibold" numberOfLines={1}>
            {booking.trainer.fullName ?? "Antrenör"}
          </Text>
          <View className="flex-row items-center mt-xs">
            <Ionicons name="calendar-outline" size={13} color={colors.inkFaint} />
            <Text className="text-inkMuted text-sm ml-xs">
              {longDate(start)} · {hhmm(start)}–{hhmm(end)}
            </Text>
          </View>
        </View>
        <View className={`px-sm py-xs rounded-pill ${badge.bg}`}>
          <Text className={`text-sm font-medium ${badge.text}`}>
            {bookingStatusLabel[booking.status]}
          </Text>
        </View>
      </View>

      {booking.location ? (
        <View className="flex-row items-center mt-sm">
          <Ionicons name="location-outline" size={13} color={colors.inkFaint} />
          <Text className="text-inkMuted text-sm ml-xs flex-1" numberOfLines={1}>
            {booking.location.name} · {workLocationLabel[booking.location.type]}
            {booking.location.district ? ` · ${booking.location.district}` : ""}
          </Text>
          <Text className="text-lime text-sm font-semibold">
            {formatPrice(booking.price, booking.currency)}
          </Text>
        </View>
      ) : null}

      {/* Değerlendirilmiş seansın puanı */}
      {booking.reviewRating !== null ? (
        <View className="flex-row items-center mt-sm">
          <StarRating value={booking.reviewRating} readOnly size={15} />
          <Text className="text-inkMuted text-sm ml-sm">Değerlendirdin</Text>
        </View>
      ) : null}

      {/* Aksiyonlar */}
      {reviewable && onReview ? (
        <View className="mt-md">
          <Button label="Değerlendir" size="md" onPress={onReview} />
        </View>
      ) : null}
      {cancellable && onCancel ? (
        <View className="mt-md">
          <Button
            label="İptal et"
            variant="secondary"
            size="md"
            onPress={onCancel}
            loading={cancelling}
          />
        </View>
      ) : null}
    </Card>
  );
}
