import React from "react";
import { View, Text, StyleSheet, Image, Dimensions } from "react-native";
import { Theme } from "../../../constants/theme";

const { width } = Dimensions.get("window");

export const HeroSection: React.FC = () => {
  return (
    <View style={styles.container}>
      <Image
        source={require("../../../assets/images/logo.png")}
        style={styles.logo}
        resizeMode="contain"
        accessible={true}
        accessibilityLabel="FixNest Logo"
      />
      <Text style={styles.title}>
        <Text style={{ color: Theme.colors.surface }}>Fix</Text>
        <Text style={{ color: Theme.colors.warning }}>Nest</Text>
      </Text>
      <Text style={styles.tagline}>Fix Faster. Live Better.</Text>
      <Text style={styles.subtitle}>
        Smart Hostel Maintenance & Emergency Response Platform
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Theme.spacing.xxl,
    paddingHorizontal: Theme.spacing.lg,
  },
  logo: {
    width: 180,
    height: 180,
    marginBottom: 8,
  },
  title: {
    ...Theme.typography.h1,
    color: Theme.colors.surface,
    marginBottom: Theme.spacing.xs,
    letterSpacing: 0.5,
  },
  tagline: {
    ...Theme.typography.h3,
    color: Theme.colors.accent,
    marginBottom: Theme.spacing.sm,
    fontWeight: "600",
    fontSize: 16,
  },
  subtitle: {
    ...Theme.typography.body,
    color: Theme.colors.surface,
    textAlign: "center",
    lineHeight: 22,
    fontSize: 13,
    maxWidth: "85%",
  },
});
