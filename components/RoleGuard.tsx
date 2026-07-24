import { View, ActivityIndicator } from "react-native";
import { Redirect } from "expo-router";
import type { ReactNode } from "react";
import { useAuth } from "@/lib/auth";
import { colors } from "@/lib/theme";
import type { UserRole } from "@/types";

/**
 * Rol bazlı erişim koruması.
 *
 * Bu OLMADAN (athlete)/(trainer) grupları deep-link ile herkese açık olur —
 * RLS veriyi korur ama kullanıcı yanlış arayüzü görür.
 */
export function RoleGuard({
  allow,
  children,
}: {
  allow: UserRole;
  children: ReactNode;
}) {
  const { loading, session, role } = useAuth();

  if (loading) {
    return (
      <View className="flex-1 bg-slate items-center justify-center">
        <ActivityIndicator color={colors.lime} />
      </View>
    );
  }

  if (!session) return <Redirect href="/(auth)/onboarding" />;
  if (!role) return <Redirect href="/(auth)/role-select" />;

  if (role !== allow) {
    return (
      <Redirect
        href={role === "trainer" ? "/(trainer)/dashboard" : "/(athlete)/home"}
      />
    );
  }

  return <>{children}</>;
}
