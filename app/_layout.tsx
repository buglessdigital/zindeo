import "../global.css";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { AuthProvider } from "@/lib/auth";
import { colors } from "@/lib/theme";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Mobilde ağ dalgalanması normal — sessizce bir kez yeniden dene.
      retry: 1,
      staleTime: 30_000,
    },
  },
});

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <AuthProvider>
            <StatusBar style="light" />
            <Stack
              screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: colors.slate },
                animation: "fade",
              }}
            >
              <Stack.Screen name="index" />
              <Stack.Screen name="(auth)" />
              <Stack.Screen name="(athlete)" />
              <Stack.Screen name="(trainer)" />
              {/* Tabların üstüne kayarak açılır */}
              <Stack.Screen name="trainer/[id]" options={{ animation: "slide_from_right" }} />
              <Stack.Screen name="booking/[trainerId]" options={{ animation: "slide_from_right" }} />
              <Stack.Screen name="review/[bookingId]" options={{ presentation: "modal" }} />
              <Stack.Screen name="trainer-profile/edit" options={{ animation: "slide_from_right" }} />
              <Stack.Screen name="trainer-profile/locations" options={{ animation: "slide_from_right" }} />
              <Stack.Screen name="trainer-profile/availability" options={{ animation: "slide_from_right" }} />
              <Stack.Screen name="trainer-profile/certificates" options={{ animation: "slide_from_right" }} />
            </Stack>
          </AuthProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
