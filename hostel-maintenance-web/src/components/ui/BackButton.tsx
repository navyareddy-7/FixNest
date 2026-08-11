import React from "react";
import {
  Pressable,
  StyleSheet,
  Platform,
  ViewStyle,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Theme } from "../../constants/theme";

interface BackButtonProps {
  onPress?: () => void;
  style?: ViewStyle;
  iconColor?: string;
  backgroundColor?: string;
  size?: number;
}

export const BackButton: React.FC<BackButtonProps> = ({
  onPress,
  style,
  iconColor = Theme.colors.primary,
  backgroundColor = Theme.colors.surface,
  size = 56, // User preferred 56x56
}) => {
  const router = useRouter();

  const handlePress = () => {
    if (onPress) {
      onPress();
    } else {
      if (router.canGoBack()) {
        router.back();
      } else {
        router.push("/");
      }
    }
  };

  return (
    <View style={[styles.container, style, { width: size, height: size, borderRadius: size / 2 }]}>
      <Pressable
        style={({ pressed }) => [
          styles.button,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor,
            opacity: Platform.OS === 'ios' && pressed ? 0.7 : 1,
          },
        ]}
        onPress={handlePress}
        accessibilityLabel="Go Back"
        accessibilityRole="button"
        android_ripple={{ color: 'rgba(0, 0, 0, 0.15)', borderless: false, radius: size / 2 }}
      >
        <Ionicons name="arrow-back" size={28} color={iconColor} />
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
    overflow: Platform.OS === 'android' ? 'hidden' : 'visible',
  },
  button: {
    alignItems: "center",
    justifyContent: "center",
  },
});
