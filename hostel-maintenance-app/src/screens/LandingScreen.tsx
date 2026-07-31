import React, { useEffect } from "react";
import {
  View,
  StyleSheet,
  ScrollView,
  Animated,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Theme } from "../constants/theme";
import { HeroSection } from "../components/ui/landing/HeroSection";
import { FeatureCard } from "../components/ui/landing/FeatureCard";
import { Button } from "../components/ui/Button";
import { Ionicons } from "@expo/vector-icons";

export default function LandingScreen() {
  const router = useRouter();

  // Animation Values
  const fadeAnimHero = React.useRef(new Animated.Value(0)).current;
  const slideAnimHero = React.useRef(new Animated.Value(30)).current;

  const fadeAnimCards = React.useRef(new Animated.Value(0)).current;
  const slideAnimCards = React.useRef(new Animated.Value(30)).current;

  const fadeAnimButtons = React.useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Staggered Animation Sequence
    Animated.sequence([
      // 1. Hero Section Fade In & Slide Up
      Animated.parallel([
        Animated.timing(fadeAnimHero, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnimHero, {
          toValue: 0,
          duration: 800,
          useNativeDriver: true,
        }),
      ]),
      // 2. Feature Cards Fade In & Slide Up
      Animated.parallel([
        Animated.timing(fadeAnimCards, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnimCards, {
          toValue: 0,
          duration: 600,
          useNativeDriver: true,
        }),
      ]),
      // 3. Buttons Fade In
      Animated.timing(fadeAnimButtons, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const handleGetStarted = () => {
    router.push("/login" as any);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        {/* HERO SECTION */}
        <Animated.View
          style={{
            opacity: fadeAnimHero,
            transform: [{ translateY: slideAnimHero }],
          }}
        >
          <HeroSection />
        </Animated.View>

        {/* FEATURES SECTION */}
        <Animated.View
          style={[
            styles.featuresContainer,
            {
              opacity: fadeAnimCards,
              transform: [{ translateY: slideAnimCards }],
            },
          ]}
        >
          <FeatureCard
            icon="construct"
            title="Smart Maintenance Requests"
            description="Report and track hostel maintenance issues in real time."
          />
          <FeatureCard
            icon="warning"
            title="Emergency SOS Support"
            description="Get immediate help during emergencies with one-tap assistance."
          />
          <FeatureCard
            icon="stats-chart"
            title="Real-Time Tracking"
            description="Track complaints, technician assignments, and issue resolution progress."
          />
        </Animated.View>

        {/* ACTIONS SECTION */}
        <Animated.View
          style={[styles.actionsContainer, { opacity: fadeAnimButtons }]}
        >
          <Button
            title="Get Started"
            onPress={handleGetStarted}
            variant="surface"
            style={styles.primaryButton}
            icon={<Ionicons name="arrow-forward" size={20} color={Theme.colors.primary} style={{ marginRight: 8 }} />}
          />
          <Button
            title="Learn More"
            onPress={() => router.push("/learn-more" as any)}
            variant="ghost"
            textStyle={styles.learnMoreText}
          />
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Theme.colors.primary, // Deep Navy Blue
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: Theme.spacing.lg,
    paddingTop: Platform.OS === "android" ? Theme.spacing.xl : Theme.spacing.lg,
    paddingBottom: Theme.spacing.xxl,
    justifyContent: "space-between",
  },
  featuresContainer: {
    marginTop: Theme.spacing.lg,
    marginBottom: Theme.spacing.xl,
  },
  actionsContainer: {
    marginTop: "auto",
    paddingTop: Theme.spacing.md,
  },
  primaryButton: {
    marginBottom: Theme.spacing.sm,
  },
  learnMoreText: {
    color: Theme.colors.surface,
    opacity: 0.8,
  },
});
