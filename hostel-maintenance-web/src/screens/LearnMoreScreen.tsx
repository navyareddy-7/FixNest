import React, { useRef, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Animated,
  TouchableOpacity,
  Dimensions,
  Image,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { Theme } from "../constants/theme";
import { BackButton } from "../components/ui/BackButton";

const { width } = Dimensions.get("window");
const LOGO_SIZE = Math.min(width * 0.25, 100); // Responsive sizing: 80px-120px range, safely clamped.

export default function LearnMoreScreen() {
  const router = useRouter();

  // We will animate sections entering one by one using a stagger effect
  const numSections = 10; // Extra safety margin
  const fadeAnims = useRef(Array.from({ length: numSections }).map(() => new Animated.Value(0))).current;
  const slideAnims = useRef(Array.from({ length: numSections }).map(() => new Animated.Value(30))).current;
  const [imageError, setImageError] = React.useState(false);

  useEffect(() => {
    const animations = fadeAnims.map((fadeAnim, index) => {
      return Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnims[index], {
          toValue: 0,
          duration: 500,
          useNativeDriver: true,
        }),
      ]);
    });

    Animated.stagger(100, animations).start();
  }, []);

  const AnimatedSection = ({ children, index, style }: any) => {
    // Safe fallback to prevent 'getValue of undefined' crash
    const fade = fadeAnims && fadeAnims[index] ? fadeAnims[index] : new Animated.Value(1);
    const slide = slideAnims && slideAnims[index] ? slideAnims[index] : new Animated.Value(0);

    return (
      <Animated.View
        style={[
          style,
          {
            opacity: fade,
            transform: [{ translateY: slide }],
          },
        ]}
      >
        {children}
      </Animated.View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <BackButton />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <AnimatedSection index={0}>
          <LinearGradient
            colors={["#0A192F", "#172A45", "#203A43"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.heroContainer}
          >
            {imageError ? (
              <View style={styles.logoPlaceholderBadge}>
                <Ionicons name="home" size={48} color="#64FFDA" />
              </View>
            ) : (
              <Image
                source={require("../assets/images/logo.png")}
                style={styles.heroLogo}
                resizeMode="contain"
                onError={() => setImageError(true)}
              />
            )}
            <Text style={styles.heroTitle}>FixNest</Text>
            <Text style={styles.heroTagline}>Fix Faster. Live Better.</Text>
            <Text style={styles.heroDesc}>
              Smart Hostel Maintenance & Emergency Response Platform
            </Text>
          </LinearGradient>
        </AnimatedSection>

        <AnimatedSection index={1} style={styles.section}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.statsScroll}>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>100+</Text>
              <Text style={styles.statLabel}>Complaints Managed</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>24/7</Text>
              <Text style={styles.statLabel}>Emergency Support</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>3 Roles</Text>
              <Text style={styles.statLabel}>Students • Staff • Warden</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>Real-Time</Text>
              <Text style={styles.statLabel}>Tracking</Text>
            </View>
          </ScrollView>
        </AnimatedSection>

        <AnimatedSection index={2} style={styles.section}>
          <Text style={styles.sectionTitle}>Feature Highlights</Text>
          <View style={styles.gridContainer}>
            <View style={styles.gridCard}>
              <View style={styles.iconCircle}>
                <Ionicons name="construct" size={20} color={Theme.colors.primary} />
              </View>
              <Text style={styles.cardTitle}>Smart Maintenance</Text>
              <Text style={styles.cardDesc}>Track complaints from creation to resolution.</Text>
            </View>
            <View style={styles.gridCard}>
              <View style={[styles.iconCircle, { backgroundColor: "rgba(239, 68, 68, 0.1)" }]}>
                <Ionicons name="warning" size={20} color={Theme.colors.high} />
              </View>
              <Text style={styles.cardTitle}>Emergency SOS</Text>
              <Text style={styles.cardDesc}>One-tap emergency response system.</Text>
            </View>
            <View style={styles.gridCard}>
              <View style={[styles.iconCircle, { backgroundColor: "rgba(16, 185, 129, 0.1)" }]}>
                <Ionicons name="stats-chart" size={20} color={Theme.colors.resolved} />
              </View>
              <Text style={styles.cardTitle}>Real-Time Tracking</Text>
              <Text style={styles.cardDesc}>Monitor complaint progress instantly.</Text>
            </View>
            <View style={styles.gridCard}>
              <View style={styles.iconCircle}>
                <Ionicons name="people" size={20} color={Theme.colors.primary} />
              </View>
              <Text style={styles.cardTitle}>Staff Management</Text>
              <Text style={styles.cardDesc}>Manage electricians, plumbers, and technicians.</Text>
            </View>
            <View style={styles.gridCard}>
              <View style={styles.iconCircle}>
                <Ionicons name="grid" size={20} color={Theme.colors.primary} />
              </View>
              <Text style={styles.cardTitle}>Dispatch Board</Text>
              <Text style={styles.cardDesc}>Assign and monitor maintenance requests.</Text>
            </View>
            <View style={styles.gridCard}>
              <View style={[styles.iconCircle, { backgroundColor: "rgba(245, 158, 11, 0.1)" }]}>
                <Ionicons name="notifications" size={20} color={Theme.colors.medium} />
              </View>
              <Text style={styles.cardTitle}>Notifications</Text>
              <Text style={styles.cardDesc}>Receive instant updates and alerts.</Text>
            </View>
          </View>
        </AnimatedSection>

        <AnimatedSection index={3} style={styles.section}>
          <Text style={styles.sectionTitle}>How FixNest Works</Text>
          <View style={styles.timelineContainer}>
            
            <View style={styles.timelineItem}>
              <View style={styles.timelineLine} />
              <View style={styles.timelineDot} />
              <View style={styles.timelineContent}>
                <Text style={styles.timelineTitle}>Student Reports Issue</Text>
              </View>
            </View>

            <View style={styles.timelineItem}>
              <View style={styles.timelineLine} />
              <View style={styles.timelineDot} />
              <View style={styles.timelineContent}>
                <Text style={styles.timelineTitle}>Admin Reviews Complaint</Text>
              </View>
            </View>

            <View style={styles.timelineItem}>
              <View style={styles.timelineLine} />
              <View style={styles.timelineDot} />
              <View style={styles.timelineContent}>
                <Text style={styles.timelineTitle}>Technician Assigned</Text>
              </View>
            </View>

            <View style={styles.timelineItem}>
              <View style={styles.timelineLine} />
              <View style={styles.timelineDot} />
              <View style={styles.timelineContent}>
                <Text style={styles.timelineTitle}>Repair In Progress</Text>
              </View>
            </View>

            <View style={styles.timelineItem}>
              <View style={[styles.timelineDot, styles.timelineDotEnd]} />
              <View style={styles.timelineContent}>
                <Text style={styles.timelineTitle}>Issue Resolved</Text>
              </View>
            </View>

          </View>
        </AnimatedSection>

        <AnimatedSection index={4} style={styles.section}>
          <Text style={styles.sectionTitle}>User Roles</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.statsScroll}>
            <View style={styles.roleBox}>
              <Ionicons name="school" size={28} color={Theme.colors.primary} style={styles.roleIcon} />
              <Text style={styles.roleTitle}>Student</Text>
              <Text style={styles.roleBullet}>• Report issues</Text>
              <Text style={styles.roleBullet}>• Track complaints</Text>
              <Text style={styles.roleBullet}>• Raise SOS alerts</Text>
            </View>
            <View style={styles.roleBox}>
              <Ionicons name="hammer" size={28} color={Theme.colors.primary} style={styles.roleIcon} />
              <Text style={styles.roleTitle}>Staff</Text>
              <Text style={styles.roleBullet}>• Manage assigned tasks</Text>
              <Text style={styles.roleBullet}>• Update repair status</Text>
              <Text style={styles.roleBullet}>• Respond to emergencies</Text>
            </View>
            <View style={styles.roleBox}>
              <Ionicons name="shield-checkmark" size={28} color={Theme.colors.primary} style={styles.roleIcon} />
              <Text style={styles.roleTitle}>Warden / Admin</Text>
              <Text style={styles.roleBullet}>• Manage users</Text>
              <Text style={styles.roleBullet}>• Assign technicians</Text>
              <Text style={styles.roleBullet}>• Monitor emergencies</Text>
            </View>
          </ScrollView>
        </AnimatedSection>

        <AnimatedSection index={5} style={styles.section}>
          <Text style={styles.sectionTitle}>Why Choose FixNest</Text>
          <View style={styles.benefitsCard}>
            <View style={styles.benefitRow}>
              <Ionicons name="checkmark-circle" size={22} color={Theme.colors.resolved} style={styles.benefitIcon} />
              <Text style={styles.benefitText}>Faster issue resolution</Text>
            </View>
            <View style={styles.benefitRow}>
              <Ionicons name="checkmark-circle" size={22} color={Theme.colors.resolved} style={styles.benefitIcon} />
              <Text style={styles.benefitText}>Better emergency response</Text>
            </View>
            <View style={styles.benefitRow}>
              <Ionicons name="checkmark-circle" size={22} color={Theme.colors.resolved} style={styles.benefitIcon} />
              <Text style={styles.benefitText}>Transparent complaint tracking</Text>
            </View>
            <View style={styles.benefitRow}>
              <Ionicons name="checkmark-circle" size={22} color={Theme.colors.resolved} style={styles.benefitIcon} />
              <Text style={styles.benefitText}>Improved hostel maintenance</Text>
            </View>
            <View style={styles.benefitRow}>
              <Ionicons name="checkmark-circle" size={22} color={Theme.colors.resolved} style={styles.benefitIcon} />
              <Text style={styles.benefitText}>Efficient staff coordination</Text>
            </View>
            <View style={styles.benefitRow}>
              <Ionicons name="checkmark-circle" size={22} color={Theme.colors.resolved} style={styles.benefitIcon} />
              <Text style={styles.benefitText}>Real-time communication</Text>
            </View>
          </View>
        </AnimatedSection>

        <AnimatedSection index={6} style={styles.section}>
          <Text style={styles.sectionTitle}>Preview</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.statsScroll}>
            <View style={styles.screenshotBox}>
              <View style={styles.screenshotPlaceholder}>
                <Ionicons name="build-outline" size={32} color={Theme.colors.primary} />
              </View>
              <Text style={styles.screenshotText}>Maintenance Requests</Text>
            </View>
            <View style={styles.screenshotBox}>
              <View style={[styles.screenshotPlaceholder, { backgroundColor: "rgba(239, 68, 68, 0.05)" }]}>
                <Ionicons name="alert-circle-outline" size={32} color={Theme.colors.high} />
              </View>
              <Text style={styles.screenshotText}>Emergency SOS</Text>
            </View>
            <View style={styles.screenshotBox}>
              <View style={styles.screenshotPlaceholder}>
                <Ionicons name="list-outline" size={32} color={Theme.colors.primary} />
              </View>
              <Text style={styles.screenshotText}>Dispatch Board</Text>
            </View>
            <View style={styles.screenshotBox}>
              <View style={styles.screenshotPlaceholder}>
                <Ionicons name="search-outline" size={32} color={Theme.colors.primary} />
              </View>
              <Text style={styles.screenshotText}>Complaint Tracking</Text>
            </View>
          </ScrollView>
        </AnimatedSection>

        <AnimatedSection index={7} style={styles.section}>
          <View style={styles.appInfoCard}>
            <View style={styles.appInfoHeader}>
              <Ionicons name="information-circle" size={24} color={Theme.colors.primary} />
              <Text style={styles.appInfoTitle}>FixNest</Text>
            </View>
            <Text style={styles.appInfoText}>Version 1.0.0</Text>
            <Text style={styles.appInfoText}>Hostel Maintenance & Emergency Response System</Text>
          </View>
        </AnimatedSection>

        <AnimatedSection index={8} style={[styles.section, { paddingBottom: 60 }]}>
          <LinearGradient
            colors={["#E3F2FD", "#BBDEFB"]}
            style={styles.supportCard}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <Ionicons name="headset" size={32} color={Theme.colors.primary} />
            <Text style={styles.supportTitle}>Need Assistance?</Text>
            <Text style={styles.supportText}>
              Contact your Hostel Administrator.
            </Text>
          </LinearGradient>
        </AnimatedSection>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Theme.colors.background,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Theme.spacing.md,
    paddingVertical: Theme.spacing.sm,
    backgroundColor: Theme.colors.background,
    zIndex: 10, // Ensure header sits above other elements
  },
  scrollContent: {
    paddingTop: Theme.spacing.md,
  },
  section: {
    marginBottom: Theme.spacing.xl,
    paddingHorizontal: Theme.spacing.lg,
  },
  sectionTitle: {
    ...Theme.typography.body,
    fontWeight: "bold",
    fontSize: 20,
    color: Theme.colors.text,
    marginBottom: Theme.spacing.md,
    letterSpacing: 0.5,
  },
  heroContainer: {
    marginHorizontal: Theme.spacing.lg,
    borderRadius: 24,
    padding: Theme.spacing.xl,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 8,
    marginBottom: Theme.spacing.xl,
  },
  heroLogo: {
    width: LOGO_SIZE,
    height: LOGO_SIZE,
    marginBottom: Theme.spacing.md,
  },
  logoPlaceholderBadge: {
    width: LOGO_SIZE,
    height: LOGO_SIZE,
    borderRadius: LOGO_SIZE / 2,
    backgroundColor: "rgba(100, 255, 218, 0.15)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Theme.spacing.md,
  },
  heroTitle: {
    ...Theme.typography.h1,
    color: "#FFFFFF",
    fontSize: 32,
    marginBottom: 4,
  },
  heroTagline: {
    ...Theme.typography.body,
    fontWeight: "600",
    color: "#64FFDA",
    fontSize: 16,
    marginBottom: 12,
  },
  heroDesc: {
    ...Theme.typography.body,
    color: "rgba(255,255,255,0.8)",
    textAlign: "center",
    lineHeight: 22,
    paddingHorizontal: 10,
  },
  statsScroll: {
    paddingRight: Theme.spacing.lg,
    gap: 12,
  },
  statCard: {
    backgroundColor: Theme.colors.surface,
    borderRadius: 16,
    padding: Theme.spacing.lg,
    minWidth: 140,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 3,
  },
  statValue: {
    ...Theme.typography.body,
    fontWeight: "bold",
    fontSize: 24,
    color: Theme.colors.primary,
    marginBottom: 4,
  },
  statLabel: {
    ...Theme.typography.body,
    fontSize: 13,
    color: Theme.colors.textLight,
  },
  gridContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: 12,
  },
  gridCard: {
    width: (width - Theme.spacing.lg * 2 - 12) / 2,
    backgroundColor: Theme.colors.surface,
    borderRadius: 16,
    padding: Theme.spacing.md,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    marginBottom: 12,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(30, 136, 229, 0.1)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  cardTitle: {
    ...Theme.typography.body,
    fontWeight: "bold",
    fontSize: 14,
    color: Theme.colors.text,
    marginBottom: 4,
  },
  cardDesc: {
    ...Theme.typography.body,
    fontSize: 12,
    color: Theme.colors.textLight,
    lineHeight: 18,
  },
  timelineContainer: {
    backgroundColor: Theme.colors.surface,
    borderRadius: 16,
    padding: Theme.spacing.lg,
    paddingVertical: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  timelineItem: {
    flexDirection: "row",
    marginBottom: 24,
    position: "relative",
  },
  timelineLine: {
    position: "absolute",
    left: 7,
    top: 20,
    bottom: -24,
    width: 2,
    backgroundColor: Theme.colors.border,
  },
  timelineDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: Theme.colors.primary,
    borderWidth: 3,
    borderColor: "rgba(30, 136, 229, 0.2)",
    marginTop: 2,
  },
  timelineDotEnd: {
    backgroundColor: Theme.colors.resolved,
    borderColor: "rgba(16, 185, 129, 0.2)",
  },
  timelineContent: {
    flex: 1,
    marginLeft: 16,
  },
  timelineTitle: {
    ...Theme.typography.body,
    fontWeight: "600",
    fontSize: 15,
    color: Theme.colors.text,
  },
  roleBox: {
    backgroundColor: Theme.colors.surface,
    borderRadius: 16,
    padding: Theme.spacing.lg,
    width: 200,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 3,
  },
  roleIcon: {
    marginBottom: Theme.spacing.sm,
  },
  roleTitle: {
    ...Theme.typography.body,
    fontWeight: "bold",
    fontSize: 18,
    color: Theme.colors.text,
    marginBottom: Theme.spacing.md,
  },
  roleBullet: {
    ...Theme.typography.body,
    fontSize: 13,
    color: Theme.colors.textLight,
    marginBottom: 6,
  },
  benefitsCard: {
    backgroundColor: Theme.colors.surface,
    borderRadius: 16,
    padding: Theme.spacing.lg,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  benefitRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  benefitIcon: {
    marginRight: 12,
  },
  benefitText: {
    ...Theme.typography.body,
    fontSize: 15,
    color: Theme.colors.text,
  },
  screenshotBox: {
    width: 160,
  },
  screenshotPlaceholder: {
    width: "100%",
    height: 220,
    backgroundColor: "rgba(30, 136, 229, 0.05)",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(30, 136, 229, 0.1)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Theme.spacing.sm,
  },
  screenshotText: {
    ...Theme.typography.body,
    fontWeight: "600",
    fontSize: 13,
    color: Theme.colors.text,
    textAlign: "center",
  },
  appInfoCard: {
    backgroundColor: Theme.colors.surface,
    borderRadius: 16,
    padding: Theme.spacing.lg,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    alignItems: "center",
  },
  appInfoHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  appInfoTitle: {
    ...Theme.typography.body,
    fontWeight: "bold",
    fontSize: 18,
    color: Theme.colors.text,
    marginLeft: 8,
  },
  appInfoText: {
    ...Theme.typography.body,
    fontSize: 13,
    color: Theme.colors.textLight,
    marginBottom: 4,
  },
  supportCard: {
    borderRadius: 16,
    padding: Theme.spacing.xl,
    alignItems: "center",
  },
  supportTitle: {
    ...Theme.typography.body,
    fontWeight: "bold",
    fontSize: 18,
    color: Theme.colors.primary,
    marginTop: Theme.spacing.sm,
    marginBottom: 4,
  },
  supportText: {
    ...Theme.typography.body,
    fontSize: 14,
    color: Theme.colors.text,
    textAlign: "center",
  },
});
