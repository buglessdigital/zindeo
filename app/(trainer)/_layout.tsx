import { Tabs } from "expo-router";
import { RoleGuard } from "@/components/RoleGuard";
import { TabIcon, type IconName } from "@/components/ui/TabIcon";
import { useTabScreenOptions } from "@/components/ui/useTabScreenOptions";

// PT Modülü sekme navigasyonu (F-020 – F-024)

const icon = (active: IconName, inactive: IconName) => {
  const Icon = (p: { color: string; focused: boolean; size: number }) => (
    <TabIcon active={active} inactive={inactive} {...p} />
  );
  Icon.displayName = `TabIcon(${active})`;
  return Icon;
};

export default function TrainerLayout() {
  const screenOptions = useTabScreenOptions();

  return (
    <RoleGuard allow="trainer">
      <Tabs screenOptions={screenOptions}>
        <Tabs.Screen
          name="dashboard"
          options={{ title: "Komuta", tabBarIcon: icon("grid", "grid-outline") }}
        />
        <Tabs.Screen
          name="calendar"
          options={{
            title: "Takvim",
            tabBarIcon: icon("calendar", "calendar-outline"),
          }}
        />
        <Tabs.Screen
          name="clients"
          options={{ title: "Müşteriler", tabBarIcon: icon("people", "people-outline") }}
        />
        <Tabs.Screen
          name="finance"
          options={{ title: "Finans", tabBarIcon: icon("wallet", "wallet-outline") }}
        />
        <Tabs.Screen
          name="subscription"
          options={{
            title: "Abonelik",
            tabBarIcon: icon("diamond", "diamond-outline"),
          }}
        />
      </Tabs>
    </RoleGuard>
  );
}
