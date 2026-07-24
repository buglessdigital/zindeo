import { useEffect, useRef, useState } from "react";
import { View, Text, Pressable, ActivityIndicator, Platform } from "react-native";
import MapView, { Marker, PROVIDER_DEFAULT, type Region } from "react-native-maps";
import * as Location from "expo-location";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { TrainerPinCard } from "@/components/TrainerPinCard";
import { colors } from "@/lib/theme";
import { formatPrice } from "@/lib/labels";
import { useTrainerPins, type TrainerPin } from "@/lib/queries/trainerLocations";
import { darkMapStyle } from "@/lib/mapStyle";

// F-012: Harita görünümü — çalışma noktaları işaretçi olarak.
// Web'de react-native-maps render etmediği için map.web.tsx devreye girer.

// Kullanıcı konumu alınamazsa varsayılan merkez: İstanbul
const DEFAULT_REGION: Region = {
  latitude: 41.0082,
  longitude: 28.9784,
  latitudeDelta: 0.4,
  longitudeDelta: 0.4,
};

export default function MapScreenNative() {
  const mapRef = useRef<MapView>(null);
  const [hasLocation, setHasLocation] = useState(false);
  const [selected, setSelected] = useState<TrainerPin | null>(null);

  const { data: pins, isPending } = useTrainerPins(null);

  useEffect(() => {
    let active = true;
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") return; // izin yoksa varsayılan bölge kalır
      try {
        const pos = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        if (!active) return;
        setHasLocation(true);
        mapRef.current?.animateToRegion(
          {
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            latitudeDelta: 0.1,
            longitudeDelta: 0.1,
          },
          600,
        );
      } catch {
        // sessizce varsayılan bölgede kal
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const recenter = async () => {
    const pos = await Location.getLastKnownPositionAsync();
    if (!pos) return;
    mapRef.current?.animateToRegion(
      {
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
        latitudeDelta: 0.1,
        longitudeDelta: 0.1,
      },
      600,
    );
  };

  return (
    <View className="flex-1 bg-slate">
      <MapView
        ref={mapRef}
        style={{ flex: 1 }}
        provider={PROVIDER_DEFAULT}
        initialRegion={DEFAULT_REGION}
        onPress={() => setSelected(null)}
        showsUserLocation={hasLocation}
        showsMyLocationButton={false}
        customMapStyle={Platform.OS === "android" ? darkMapStyle : undefined}
        userInterfaceStyle="dark"
      >
        {(pins ?? []).map((pin) => {
          const active = selected?.locationId === pin.locationId;
          return (
            <Marker
              key={pin.locationId}
              coordinate={{ latitude: pin.lat, longitude: pin.lng }}
              onPress={() => setSelected(pin)}
              tracksViewChanges={false}
            >
              {/* Fiyat baloncuğu — seçiliyken vurgu rengi */}
              <View
                className={`px-sm py-xs rounded-pill border ${
                  active ? "bg-lime border-lime" : "bg-surface border-border"
                }`}
              >
                <Text
                  className={`text-sm font-bold ${
                    active ? "text-onLime" : "text-ink"
                  }`}
                >
                  {formatPrice(pin.trainer.hourlyRate, pin.trainer.currency)}
                </Text>
              </View>
            </Marker>
          );
        })}
      </MapView>

      {/* Üst başlık şeridi */}
      <SafeAreaView edges={["top"]} className="absolute top-0 left-0 right-0">
        <View className="mx-md mt-sm px-md py-sm rounded-md bg-surface border border-border flex-row items-center">
          <Ionicons name="map" size={18} color={colors.lime} />
          <Text className="text-ink text-base font-semibold ml-sm">
            Yakındaki antrenörler
          </Text>
          {isPending ? (
            <ActivityIndicator color={colors.lime} size="small" style={{ marginLeft: "auto" }} />
          ) : (
            <Text className="text-inkMuted text-sm ml-auto">
              {pins?.length ?? 0} nokta
            </Text>
          )}
        </View>
      </SafeAreaView>

      {/* Konumuma dön */}
      <Pressable
        onPress={recenter}
        accessibilityLabel="Konumuma dön"
        className="absolute right-md w-12 h-12 rounded-pill bg-surface border border-border items-center justify-center"
        style={{ bottom: selected ? 200 : 32 }}
      >
        <Ionicons name="locate" size={22} color={colors.lime} />
      </Pressable>

      {/* Seçili nokta kartı */}
      {selected ? (
        <SafeAreaView edges={["bottom"]} className="absolute bottom-0 left-0 right-0">
          <View className="p-md">
            <TrainerPinCard
              pin={selected}
              onPress={() =>
                router.push({ pathname: "/trainer/[id]", params: { id: selected.trainerId } })
              }
            />
          </View>
        </SafeAreaView>
      ) : null}
    </View>
  );
}
