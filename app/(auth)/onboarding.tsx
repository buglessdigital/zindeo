import { useRef, useState } from "react";
import {
  View,
  Text,
  FlatList,
  useWindowDimensions,
  type NativeSyntheticEvent,
  type NativeScrollEvent,
} from "react-native";
import { router } from "expo-router";
import { Screen } from "@/components/ui/Screen";
import { Button } from "@/components/ui/Button";
import { Logo } from "@/components/ui/Logo";

// F-002: Onboarding.
// NOT: Aşağıdaki metinler PRD (zindeo_ozellikler.md) elimizde olmadığı için
// yer tutucudur — akış ve düzen doğru, kopya metinler onaylanmalı.

type Slide = { key: string; title: string; body: string };

const SLIDES: Slide[] = [
  {
    key: "discover",
    title: "Sana uygun\nantrenörü bul",
    body: "Uzmanlık alanına, konumuna ve bütçene göre filtrele. Doğrulanmış eğitmenlerle çalış.",
  },
  {
    key: "book",
    title: "Seansını\nsaniyeler içinde ayarla",
    body: "Antrenörün müsait saatlerini gör, uygun olanı seç. Takvim ve hatırlatmalar otomatik.",
  },
  {
    key: "progress",
    title: "Gelişimini\ntakip et",
    body: "Her seans kaydedilir. Nereden başladığını ve nereye geldiğini net olarak gör.",
  },
];

export default function Onboarding() {
  const { width } = useWindowDimensions();
  const [index, setIndex] = useState(0);
  const [listHeight, setListHeight] = useState(0);
  const listRef = useRef<FlatList<Slide>>(null);

  const isLast = index === SLIDES.length - 1;

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const next = Math.round(e.nativeEvent.contentOffset.x / width);
    if (next !== index) setIndex(next);
  };

  const goNext = () => {
    if (isLast) {
      router.push("/(auth)/login");
      return;
    }
    listRef.current?.scrollToIndex({ index: index + 1, animated: true });
  };

  return (
    <Screen padded={false}>
      <View className="flex-row justify-end px-md pt-sm">
        <Button
          label="Atla"
          variant="ghost"
          size="md"
          fullWidth={false}
          onPress={() => router.push("/(auth)/login")}
        />
      </View>

      {/* Yatay listede item'lar dikeyde içeriğe göre büzülür ve yüzde
          yükseklik hesaplanamaz — bu yüzden alanı ölçüp item'a veriyoruz. */}
      <View className="flex-1" onLayout={(e) => setListHeight(e.nativeEvent.layout.height)}>
        <FlatList
          ref={listRef}
          data={SLIDES}
          keyExtractor={(s) => s.key}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onScroll={onScroll}
          scrollEventThrottle={16}
          renderItem={({ item }) => (
            <View
              style={{ width, height: listHeight }}
              className="items-center justify-center px-lg"
            >
              <Logo size={96} />
              <Text className="text-ink text-3xl font-bold text-center mt-xxl leading-10">
                {item.title}
              </Text>
              <Text className="text-inkMuted text-base text-center mt-md leading-6">
                {item.body}
              </Text>
            </View>
          )}
        />
      </View>

      <View className="px-lg pb-lg">
        <View className="flex-row justify-center mb-lg">
          {SLIDES.map((s, i) => (
            <View
              key={s.key}
              className={`h-2 rounded-pill mx-xs ${
                i === index ? "w-6 bg-lime" : "w-2 bg-surfaceAlt"
              }`}
            />
          ))}
        </View>

        <Button label={isLast ? "Başla" : "Devam"} onPress={goNext} />
      </View>
    </Screen>
  );
}
