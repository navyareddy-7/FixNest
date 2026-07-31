import React, { useState, useEffect } from "react";
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
  Linking,
  StatusBar,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

import { apiService } from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import { Emergency, EmergencyType, EmergencyContacts } from "../../types";

import { AppHeader as Header } from "../../components/ui/AppHeader";
import { Typography } from "../../components/ui/Typography";
import { Card } from "../../components/ui/Card";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";

import { ContactCard } from "../../components/ui/emergency/ContactCard";
import { EmergencySummaryCard } from "../../components/ui/emergency/EmergencySummaryCard";
import { EmergencyTimeline } from "../../components/ui/emergency/EmergencyTimeline";
import { EmergencyActionButton } from "../../components/ui/emergency/EmergencyActionButton";

import { Theme } from "../../constants/theme";

interface EmergencyCategory {
  type: EmergencyType;
  label: string;
  icon: React.ComponentProps<typeof Ionicons>["name"];
  color: string;
}

const CATEGORIES: EmergencyCategory[] = [
  { type: "fire",         label: "Fire Emergency",       icon: "flame-outline",          color: Theme.colors.emergency },
  { type: "medical",      label: "Medical Emergency",    icon: "medkit-outline",         color: "#DB2777" },
  { type: "security",     label: "Security Threat",      icon: "shield-outline",         color: Theme.colors.primary },
  { type: "stuck_lift",   label: "Stuck in Lift",        icon: "layers-outline",         color: "#7C3AED" },
  { type: "electrical",   label: "Electrical Hazard",    icon: "flash-outline",          color: Theme.colors.warning },
  { type: "water_leakage",label: "Water Leakage/Flood",  icon: "water-outline",          color: Theme.colors.secondary },
  { type: "locked_room",  label: "Locked in Room",       icon: "lock-closed-outline",    color: Theme.colors.textLight },
  { type: "other",        label: "Other Emergency",      icon: "alert-circle-outline",   color: Theme.colors.accent },
];

interface EmergencySOSScreenProps {
  onBack: () => void;
}

type Phase = "category" | "status" | "offline" | "history";

export default function EmergencySOSScreen({ onBack }: EmergencySOSScreenProps) {
  const { user } = useAuth();
  const [phase, setPhase] = useState<Phase>("category");
  const [activeEmergency, setActiveEmergency] = useState<Emergency | null>(null);
  const [contacts, setContacts] = useState<EmergencyContacts | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [offlineError, setOfflineError] = useState("");
  const [history, setHistory] = useState<Emergency[]>([]);
  const [isHistoryLoading, setIsHistoryLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const loadContacts = async () => {
    try {
      const data = await apiService.get<EmergencyContacts>("/emergency-hotline/contacts");
      setContacts(data);
    } catch (err) {
      console.warn("Could not load emergency contacts.", err);
    }
  };

  const checkActiveEmergency = async () => {
    try {
      const activeList = await apiService.get<Emergency[]>("/emergency/active");
      if (activeList && activeList.length > 0) {
        setActiveEmergency(activeList[0]);
        setPhase("status");
      } else {
        // If there's no active emergency (e.g. it was just resolved and we fetch /active again)
        // We might want to keep the resolved state on screen until user manually cancels/goes back,
        // but if they just loaded the screen, we stay in 'category' phase.
      }
    } catch (err) {
      console.warn("Could not check active emergency.", err);
    }
  };

  useEffect(() => {
    loadContacts();
    checkActiveEmergency();
  }, []);

  useEffect(() => {
    if (phase === "history") {
      setIsHistoryLoading(true);
      apiService.get<Emergency[]>("/emergency/history")
        .then(setHistory)
        .catch(err => console.warn("Could not load history", err))
        .finally(() => setIsHistoryLoading(false));
    }
  }, [phase]);

  // Poll for real-time emergency status updates (e.g., when a worker resolves it)
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (phase === "status" && activeEmergency) {
      interval = setInterval(async () => {
        try {
          const updated = await apiService.get<Emergency>(`/emergency/${activeEmergency.id}`);
          setActiveEmergency(updated);
        } catch (err) {
          console.warn("Failed to poll emergency status", err);
        }
      }, 5000); // Poll every 5 seconds
    }
    return () => clearInterval(interval);
  }, [phase, activeEmergency?.id]);

  const handleSendSOS = async (type: EmergencyType) => {
    if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    setIsSending(true);
    try {
      await apiService.post<Emergency>("/emergency/sos", {
        emergency_type: type,
        description: `Triggered via Student Dashboard by ${user?.full_name}`,
      });
      // Fetch fully populated emergency object
      await checkActiveEmergency();
    } catch (err: any) {
      setOfflineError(err.message || "Network Error");
      setPhase("offline");
    } finally {
      setIsSending(false);
    }
  };

  const handleCancelSOS = async () => {
    if (!activeEmergency) return;
    setIsCancelling(true);
    try {
      await apiService.put(`/emergency/${activeEmergency.id}/cancel`, { reason: "False alarm" });
      setActiveEmergency(null);
      setPhase("category");
      if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (err: any) {
      Alert.alert("Cancel Failed", err.message || "Could not cancel the emergency.");
    } finally {
      setIsCancelling(false);
    }
  };

  if (phase === "offline") {
    return (
      <View style={styles.container}>
        <Header title="Emergency Alert" showBackButton onBack={onBack} />
        <View style={styles.offlineContainer}>
          <Ionicons name="cloud-offline" size={64} color={Theme.colors.border} />
          <Typography variant="h2" align="center" style={{ marginTop: Theme.spacing.md }}>Network Offline</Typography>
          <Typography variant="body" color={Theme.colors.textLight} align="center" style={{ marginTop: Theme.spacing.xs, marginBottom: Theme.spacing.xl }}>
            {offlineError}
            {"\n\n"}Please call for help directly.
          </Typography>

          <Button
            title={`Call Warden (${contacts?.warden?.name || "Not Set"})`}
            onPress={() => contacts?.warden?.phone && Linking.openURL(`tel:${contacts.warden.phone}`)}
            variant="primary"
            style={{ marginBottom: Theme.spacing.sm }}
          />
          <Button
            title="Call Campus Security / Hotline"
            onPress={() => Linking.openURL(`tel:${contacts?.hotline?.phone || "112"}`)}
            variant="danger"
            style={{ marginBottom: Theme.spacing.sm }}
          />
          <Button
            title="Try Again"
            onPress={() => setPhase("category")}
            variant="outline"
          />
        </View>
      </View>
    );
  }

  if (phase === "status" && activeEmergency) {
    const catMeta = CATEGORIES.find(c => c.type === activeEmergency.emergency_type);
    const isPast = activeEmergency.status === "resolved" || activeEmergency.status === "cancelled";
    
    return (
      <View style={styles.container}>
        <Header 
          title={isPast ? "Emergency Details" : "Active Emergency"} 
          showBackButton 
          onBack={() => {
            if (isPast) {
              setPhase("history");
              setActiveEmergency(null);
            } else {
              onBack();
            }
          }} 
        />
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <EmergencySummaryCard
            emergency={activeEmergency}
            categoryLabel={catMeta?.label ?? activeEmergency.emergency_type}
          />

          <EmergencyTimeline
            status={activeEmergency.status}
            createdAt={activeEmergency.created_at}
            assignedAt={activeEmergency.updated_at}
          />

          <Typography variant="h3" style={{ marginVertical: Theme.spacing.md }}>Emergency Contacts</Typography>
          
          <ContactCard
            label="Warden"
            name={contacts?.warden?.name ?? null}
            phone={contacts?.warden?.phone ?? null}
            color="#7C3AED"
            icon="shield-checkmark-outline"
            onCall={() => contacts?.warden?.phone && Linking.openURL(`tel:${contacts.warden.phone}`)}
          />

          <ContactCard
            label="Emergency Hotline"
            name={contacts?.hotline?.name ?? "Hostel Emergency Control Room"}
            phone={contacts?.hotline?.phone ?? null}
            color={Theme.colors.emergency}
            icon="call-outline"
            isHotline
            onCall={() => contacts?.hotline?.phone && Linking.openURL(`tel:${contacts.hotline.phone}`)}
          />

          {activeEmergency.status !== "resolved" && activeEmergency.status !== "cancelled" && (
            <EmergencyActionButton
              icon="close-circle-outline"
              label={isCancelling ? "Cancelling..." : "Cancel False Alarm"}
              color={Theme.colors.textLight}
              onPress={() => {
                Alert.alert(
                  "Cancel Alert?",
                  "Are you sure you want to cancel this emergency?",
                  [
                    { text: "No", style: "cancel" },
                    { text: "Yes, Cancel", style: "destructive", onPress: handleCancelSOS },
                  ]
                );
              }}
              disabled={isCancelling}
              outlined
            />
          )}
        </ScrollView>
      </View>
    );
  }

  if (phase === "history") {
    const filteredHistory = history.filter(h => {
      if (!searchQuery) return true;
      const catMeta = CATEGORIES.find(c => c.type === h.emergency_type);
      const query = searchQuery.toLowerCase();
      return (
        h.emergency_type.toLowerCase().includes(query) ||
        (catMeta?.label && catMeta.label.toLowerCase().includes(query)) ||
        (h.description && h.description.toLowerCase().includes(query)) ||
        h.status.toLowerCase().includes(query)
      );
    });

    return (
      <View style={styles.container}>
        <Header title="Emergency History" showBackButton onBack={() => setPhase("category")} />
        
        <View style={{ paddingHorizontal: Theme.spacing.md, paddingTop: Theme.spacing.md }}>
          <Input
            placeholder="Search history..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            iconName="search-outline"
          />
        </View>

        {isHistoryLoading ? (
          <View style={styles.offlineContainer}>
            <ActivityIndicator size="large" color={Theme.colors.primary} />
          </View>
        ) : (
          <ScrollView contentContainerStyle={styles.scrollContent}>
            {filteredHistory.length === 0 ? (
              <View style={styles.offlineContainer}>
                <Ionicons name="document-text-outline" size={64} color={Theme.colors.border} />
                <Typography variant="h3" style={{ marginTop: 16 }}>No Past Emergencies</Typography>
              </View>
            ) : (
              filteredHistory.map(emergency => {
                const catMeta = CATEGORIES.find(c => c.type === emergency.emergency_type);
                return (
                  <TouchableOpacity 
                    key={emergency.id} 
                    activeOpacity={0.9}
                    onPress={() => {
                      setActiveEmergency(emergency);
                      setPhase("status");
                    }}
                  >
                    <EmergencySummaryCard
                      emergency={emergency}
                      categoryLabel={catMeta?.label ?? emergency.emergency_type}
                    />
                  </TouchableOpacity>
                );
              })
            )}
          </ScrollView>
        )}
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={Theme.colors.primary} />
      <Header title="Emergency SOS" showBackButton onBack={onBack} />
      
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.headerAlert}>
          <Typography variant="h2" color="#FFFFFF">Select Emergency</Typography>
          <Typography variant="body" color="rgba(255,255,255,0.8)" style={{ marginTop: 4 }}>
            Only trigger for genuine emergencies.
          </Typography>
        </View>

        <View style={styles.grid}>
          {CATEGORIES.map(cat => (
            <TouchableOpacity
              key={cat.type}
              activeOpacity={0.8}
              style={styles.categoryCard}
              onPress={() => {
                Alert.alert(
                  "Send SOS",
                  `Trigger ${cat.label} Alert?`,
                  [
                    { text: "Cancel", style: "cancel" },
                    { text: "SEND SOS", style: "destructive", onPress: () => handleSendSOS(cat.type) }
                  ]
                );
              }}
              disabled={isSending}
            >
              <View style={[styles.iconBox, { backgroundColor: cat.color + "15" }]}>
                <Ionicons name={cat.icon} size={32} color={cat.color} />
              </View>
              <Typography variant="caption" weight="700" align="center" style={{ marginTop: Theme.spacing.sm }}>
                {cat.label}
              </Typography>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity 
          style={styles.historyBtn} 
          onPress={() => setPhase("history")}
        >
          <Ionicons name="time-outline" size={20} color={Theme.colors.textLight} />
          <Typography variant="body" color={Theme.colors.textLight} style={{ marginLeft: 8, fontWeight: "600" }}>
            View Past Emergencies
          </Typography>
        </TouchableOpacity>
      </ScrollView>

      {isSending && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#FFFFFF" />
          <Typography variant="h3" color="#FFFFFF" style={{ marginTop: Theme.spacing.md }}>Sending Alert...</Typography>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.background,
  },
  scrollContent: {
    padding: Theme.spacing.md,
    paddingBottom: Theme.spacing.xl,
  },
  offlineContainer: {
    flex: 1,
    padding: Theme.spacing.xl,
    justifyContent: "center",
    alignItems: "center",
  },
  headerAlert: {
    backgroundColor: Theme.colors.emergency,
    padding: Theme.spacing.md,
    borderRadius: Theme.roundness.md,
    marginBottom: Theme.spacing.md,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  categoryCard: {
    width: "48%",
    backgroundColor: Theme.colors.surface,
    padding: Theme.spacing.md,
    borderRadius: Theme.roundness.md,
    marginBottom: Theme.spacing.sm,
    alignItems: "center",
    shadowColor: Theme.colors.cardShadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  iconBox: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.7)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1000,
  },
  historyBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: Theme.spacing.md,
    marginTop: Theme.spacing.lg,
    backgroundColor: Theme.colors.surface,
    borderRadius: Theme.roundness.md,
    borderWidth: 1,
    borderColor: Theme.colors.border,
  }
});
