import { Tabs } from "expo-router";
import { RoleGuard } from "@/components/RoleGuard";
import { TabIcon, type IconName } from "@/components/ui/TabIcon";
import { useTabScreenOptions } from "@/components/ui/useTabScreenOptions";

// Sporcu Modülü sekme navigasyonu (F-010 – F-014)

const icon = (active: IconName, inactive: IconName) => {
  const Icon = (p: { color: string; focused: boolean; size: number }) => (
    <TabIcon active={active} inactive={inactive} {...p} />
  );
  Icon.displayName = `TabIcon(${active})`;
  return Icon;
};

export default function AthleteLayout() {
  const screenOptions = useTabScreenOptions();

  return (
    <RoleGuard allow="athlete">
      <Tabs screenOptions={screenOptions}>
        <Tabs.Screen
          name="home"
          options={{ title: "Ana Sayfa", tabBarIcon: icon("home", "home-outline") }}
        />
        <Tabs.Screen
          name="search"
          options={{ title: "Ara", tabBarIcon: icon("search", "search-outline") }}
        />
        <Tabs.Screen
          name="map"
          options={{ title: "Harita", tabBarIcon: icon("map", "map-outline") }}
        />
        <Tabs.Screen
          name="booking"
          options={{
            title: "Rezervasyon",
            tabBarIcon: icon("calendar", "calendar-outline"),
          }}
        />
        <Tabs.Screen
          name="progress"
          options={{
            title: "Gelişim",
            tabBarIcon: icon("trending-up", "trending-up-outline"),
          }}
        />
      </Tabs>
    </RoleGuard>
  );
}
