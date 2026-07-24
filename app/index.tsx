import { View, ActivityIndicator } from "react-native";
import { Redirect } from "expo-router";
import { useAuth } from "@/lib/auth";
import { Logo } from "@/components/ui/Logo";
import { colors } from "@/lib/theme";

// F-001: Splash — oturum okunurken burada bekleriz, sonra role göre dağıtırız.

export default function Splash() {
  const { loading, session, role } = useAuth();

  if (loading) {
    return (
      <View className="flex-1 bg-slate items-center justify-center">
        <Logo size={88} withWordmark />
        <ActivityIndicator color={colors.lime} className="mt-xl" />
      </View>
    );
  }

  // Oturum yok → tanıtım akışı
  if (!session) return <Redirect href="/(auth)/onboarding" />;

  // Oturum var ama rol seçilmemiş → F-004
  if (!role) return <Redirect href="/(auth)/role-select" />;

  return role === "trainer" ? (
    <Redirect href="/(trainer)/dashboard" />
  ) : (
    <Redirect href="/(athlete)/home" />
  );
}
