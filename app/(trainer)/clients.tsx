import { useMemo, useState } from "react";
import { View, Text, FlatList, TextInput, ActivityIndicator, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { Card } from "@/components/ui/Card";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/lib/auth";
import { colors } from "@/lib/theme";
import { formatPrice } from "@/lib/labels";
import { longDate } from "@/lib/booking/format";
import { useTrainerBookings } from "@/lib/queries/trainerBookings";
import { deriveClients, type Client } from "@/lib/clients";

// F-022: Müşteri listesi (CRM) — randevulardan türetilir.

function ClientCard({ client }: { client: Client }) {
  return (
    <Card>
      <View className="flex-row items-center">
        <Avatar name={client.fullName} uri={client.avatarUrl} size={48} />
        <View className="flex-1 ml-md">
          <Text className="text-ink text-base font-semibold" numberOfLines={1}>
            {client.fullName ?? "Sporcu"}
          </Text>
          <Text className="text-inkMuted text-sm mt-xs">
            {client.sessionCount} seans · {formatPrice(client.totalSpent, client.currency)}
          </Text>
        </View>
        {client.nextSessionAt ? (
          <View className="items-end">
            <Text className="text-lime text-sm font-semibold">Yaklaşan</Text>
            <Text className="text-inkMuted text-sm">
              {longDate(new Date(client.nextSessionAt))}
            </Text>
          </View>
        ) : client.lastSessionAt ? (
          <Text className="text-inkFaint text-sm">
            Son: {longDate(new Date(client.lastSessionAt))}
          </Text>
        ) : null}
      </View>
    </Card>
  );
}

export default function TrainerClients() {
  const { session } = useAuth();
  const { data, isPending, isError, error, refetch, isRefetching } =
    useTrainerBookings(session?.user.id);
  const [query, setQuery] = useState("");

  const clients = useMemo(() => {
    const all = deriveClients(data ?? []);
    const q = query.trim().toLocaleLowerCase("tr");
    if (!q) return all;
    return all.filter((c) =>
      (c.fullName ?? "").toLocaleLowerCase("tr").includes(q),
    );
  }, [data, query]);

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-slate">
      <View className="px-md pt-md">
        <Text className="text-ink text-3xl font-bold mb-md">Müşteriler</Text>
        <View className="flex-row items-center h-12 rounded-md bg-surface border border-border px-md">
          <Ionicons name="search" size={18} color={colors.inkFaint} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Müşteri ara"
            placeholderTextColor={colors.inkFaint}
            selectionColor={colors.lime}
            autoCapitalize="none"
            autoCorrect={false}
            className="flex-1 ml-sm text-ink text-base"
          />
          {query ? (
            <Pressable onPress={() => setQuery("")} hitSlop={8} accessibilityLabel="Temizle">
              <Ionicons name="close-circle" size={18} color={colors.inkFaint} />
            </Pressable>
          ) : null}
        </View>
      </View>

      {isPending ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color={colors.lime} />
        </View>
      ) : isError ? (
        <View className="flex-1 items-center justify-center px-lg">
          <Ionicons name="cloud-offline-outline" size={40} color={colors.inkFaint} />
          <Text className="text-ink text-lg font-semibold mt-md text-center">
            Müşteriler yüklenemedi
          </Text>
          <Text className="text-inkMuted text-base mt-xs text-center">
            {error instanceof Error ? error.message : "Bağlantını kontrol et."}
          </Text>
          <View className="mt-lg w-full">
            <Button label="Tekrar dene" variant="secondary" onPress={() => refetch()} />
          </View>
        </View>
      ) : (
        <FlatList
          data={clients}
          keyExtractor={(c) => c.athleteId}
          contentContainerStyle={{ padding: 16, gap: 12 }}
          showsVerticalScrollIndicator={false}
          refreshing={isRefetching}
          onRefresh={refetch}
          renderItem={({ item }) => <ClientCard client={item} />}
          ListEmptyComponent={
            <View className="items-center justify-center pt-xxl px-lg">
              <Ionicons name="people-outline" size={40} color={colors.inkFaint} />
              <Text className="text-ink text-lg font-semibold mt-md text-center">
                {query ? "Eşleşen müşteri yok" : "Henüz müşterin yok"}
              </Text>
              <Text className="text-inkMuted text-base mt-xs text-center leading-6">
                {query
                  ? "Farklı bir isim dene."
                  : "Sporcular randevu aldıkça müşteri listen burada oluşur."}
              </Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}
