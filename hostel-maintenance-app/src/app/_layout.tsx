import { Stack, useRouter } from "expo-router";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AuthProvider } from "../context/AuthContext";
import * as Notifications from "expo-notifications";
import { useEffect } from "react";

import { Platform } from "react-native";

if (Platform.OS !== "web") {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
    }),
  });
}

export default function Layout() {
  const router = useRouter();

  useEffect(() => {
    if (Platform.OS === "web") return;

    // 1) Handle cold start notification tap
    Notifications.getLastNotificationResponseAsync().then((response) => {
      if (
        response &&
        response.actionIdentifier === Notifications.DEFAULT_ACTION_IDENTIFIER
      ) {
        const data = response.notification.request.content.data;
        const targetId = data?.complaint_id || data?.id || data?.target_id;
        
        if (targetId) {
          setTimeout(() => {
            router.push({ pathname: "/dashboard", params: { complaint_id: targetId } });
          }, 500); // slight delay to allow auth to mount
        }
      }
    }).catch(err => console.warn("Failed to get initial notification", err));

    // 2) Handle notification tap while app is already running
    const subscription = Notifications.addNotificationResponseReceivedListener(response => {
      if (response.actionIdentifier === Notifications.DEFAULT_ACTION_IDENTIFIER) {
        const data = response.notification.request.content.data;
        const targetId = data?.complaint_id || data?.id || data?.target_id;
        
        if (targetId) {
          router.push({ pathname: "/dashboard", params: { complaint_id: targetId } });
        }
      }
    });

    return () => subscription.remove();
  }, []);

  return (
    <SafeAreaProvider>
      <AuthProvider>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="login" />
          <Stack.Screen name="dashboard" />
        </Stack>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
