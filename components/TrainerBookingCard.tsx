import { View, Text } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Card } from "@/components/ui/Card";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { colors } from "@/lib/theme";
import { workLocationLabel, bookingStatusLabel, formatPrice } from "@/lib/labels";
import { longDate, hhmm } from "@/lib/booking/format";
import type { TrainerBooking } from "@/lib/queries/trainerBookings";
import type { BookingStatus } from "@/types";

const STATUS_STYLE: Record<BookingStatus, { bg: string; text: string }> = {
  pending: { bg: "bg-warning/20", text: "text-warning" },
  confirmed: { bg: "bg-lime/20", text: "text-lime" },
  completed: { bg: "bg-surfaceAlt", text: "text-inkMuted" },
  cancelled_by_athlete: { bg: "bg-danger/15", text: "text-danger" },
  cancelled_by_trainer: { bg: "bg-danger/15", text: "text-danger" },
  no_show: { bg: "bg-danger/15", text: "text-danger" },
};

export function TrainerBookingCard({
  booking,
  onApprove,
  onReject,
  onCancel,
  onComplete,
  busy = false,
}: {
  booking: TrainerBooking;
  onApprove?: () => void;
  onReject?: () => void;
  /** Onaylı ve henüz gerçekleşmemiş seansı iptal et. */
  onCancel?: () => void;
  /** Biten onaylı seansı tamamlandı olarak işaretle. */
  onComplete?: () => void;
  busy?: boolean;
}) {
  const start = new Date(booking.startsAt);
  const end = new Date(booking.endsAt);
  const badge = STATUS_STYLE[booking.status];
  const isPending = booking.status === "pending";

  const isConfirmed = booking.status === "confirmed";
  const hasEnded = end.getTime() < Date.now();
  // Onaylı seans: bitmemişse iptal edilebilir, bitmişse tamamlandı işaretlenir
  const cancellable = isConfirmed && !hasEnded;
  const completable = isConfirmed && hasEnded;

  return (
    <Card>
      <View className="flex-row items-center">
        <Avatar name={booking.athlete.fullName} uri={booking.athlete.avatarUrl} size={44} />
        <View className="flex-1 ml-md">
          <Text className="text-ink text-base font-semibold" numberOfLines={1}>
            {booking.athlete.fullName ?? "Sporcu"}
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
          </Text>
          <Text className="text-lime text-sm font-semibold">
            {formatPrice(booking.price, booking.currency)}
          </Text>
        </View>
      ) : null}

      {/* Bekleyen randevu için onay/red */}
      {isPending ? (
        <View className="flex-row gap-sm mt-md">
          <View className="flex-1">
            <Button label="Reddet" variant="secondary" size="md" onPress={onReject} disabled={busy} />
          </View>
          <View className="flex-1">
            <Button label="Onayla" size="md" onPress={onApprove} loading={busy} />
          </View>
        </View>
      ) : null}

      {/* Biten onaylı seans — tamamlandı işaretlenmeden sporcu yorum yapamaz */}
      {completable && onComplete ? (
        <View className="mt-md">
          <Button label="Tamamlandı olarak işaretle" size="md" onPress={onComplete} loading={busy} />
        </View>
      ) : null}

      {/* Yaklaşan onaylı seans — iptal */}
      {cancellable && onCancel ? (
        <View className="mt-md">
          <Button label="Seansı iptal et" variant="secondary" size="md" onPress={onCancel} disabled={busy} />
        </View>
      ) : null}
    </Card>
  );
}
