import React from "react";
import {
  View,
  TouchableOpacity,
  Text,
  ActivityIndicator,
  StyleSheet,
  ViewStyle,
  TextStyle,
  StyleProp,
  Platform,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { Theme } from "../../constants/theme";

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: "primary" | "secondary" | "danger" | "outline" | "ghost" | "surface";
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  icon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  title,
  onPress,
  variant = "primary",
  loading = false,
  disabled = false,
  style,
  textStyle,
  icon,
}) => {
  const handlePress = () => {
    if (loading || disabled) return;
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    onPress();
  };

  const isPrimary = variant === "primary";
  const isSecondary = variant === "secondary";

  const renderContent = () => {
    if (loading) {
      return (
        <ActivityIndicator
          color={variant === "outline" || variant === "ghost" ? Theme.colors.primary : "#FFFFFF"}
          size="small"
        />
      );
    }
    return (
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
        {icon && icon}
        <Text
          style={[
            styles.text,
            {
              color:
                variant === "surface"
                  ? Theme.colors.primary
                  : variant === "outline"
                  ? Theme.colors.primary
                  : variant === "ghost"
                  ? Theme.colors.textLight
                  : "#FFFFFF",
            },
            textStyle,
          ]}
        >
          {title}
        </Text>
      </View>
    );
  };

  if ((isPrimary || isSecondary) && !disabled) {
    const colors = isPrimary
      ? [Theme.colors.primary, Theme.colors.primary] as const
      : [Theme.colors.secondary, Theme.colors.secondary] as const;

    return (
      <TouchableOpacity
        onPress={handlePress}
        activeOpacity={0.85}
        style={[styles.container, style as any]}
      >
        <LinearGradient
          colors={colors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.gradient}
        >
          {renderContent()}
        </LinearGradient>
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity
      onPress={handlePress}
      activeOpacity={0.8}
      disabled={disabled || loading}
      style={[
        styles.container,
        (styles as any)[variant],
        disabled && styles.disabled,
        style,
      ]}
    >
      {renderContent()}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    height: 52,
    borderRadius: Theme.roundness.md,
    justifyContent: "center",
    alignItems: "center",
    width: "100%",
    overflow: "hidden",
  },
  gradient: {
    flex: 1,
    width: "100%",
    justifyContent: "center",
    alignItems: "center",
    flexDirection: "row",
  },
  outline: {
    backgroundColor: "transparent",
    borderWidth: 2,
    borderColor: Theme.colors.primary,
  },
  secondary: {
    backgroundColor: Theme.colors.secondary,
  },
  danger: {
    backgroundColor: Theme.colors.emergency,
  },
  ghost: {
    backgroundColor: "transparent",
  },
  surface: {
    backgroundColor: Theme.colors.surface,
  },
  disabled: {
    backgroundColor: Theme.colors.border,
    borderColor: Theme.colors.border,
    opacity: 0.6,
  },
  text: {
    fontSize: Theme.typography.button.fontSize,
    fontWeight: Theme.typography.button.fontWeight,
    letterSpacing: 0.5,
  },
});
