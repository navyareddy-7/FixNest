import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  StatusBar,
  Platform,
  Modal,
  ScrollView,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";

import { useLocalSearchParams } from "expo-router";

import { useAuth } from "../../context/AuthContext";
import { apiService } from "../../services/api";
import { Complaint, ComplaintStatus, Notice } from "../../types";

import { AppHeader as Header } from "../../components/ui/AppHeader";
import { Card } from "../../components/ui/Card";
import { Badge } from "../../components/ui/Badge";
import { ResponsiveContainer } from "../../components/ui/ResponsiveContainer";
import { Typography } from "../../components/ui/Typography";
import { SegmentedControl } from "../../components/ui/SegmentedControl";
import { Input } from "../../components/ui/Input";

import { Theme } from "../../constants/theme";
import { useBackHandler } from "../../hooks/useBackHandler";

import ProfileScreen from "../ProfileScreen";
import CreateComplaintScreen from "./CreateComplaint";
import ComplaintDetailScreen from "./ComplaintDetail";
import EmergencySOSScreen from "./EmergencySOSScreen";

const FILTER_OPTIONS = ["All", "Pending", "Active", "Resolved"];
const FILTER_MAPPING: Record<string, "all" | ComplaintStatus> = {
  "All": "all",
  "Pending": "pending",
  "Active": "in_progress",
  "Resolved": "resolved",
};

export default function StudentDashboardScreen() {
  const [activeView, setActiveView] = useState<"dashboard" | "create" | "profile" | "detail" | "notices" | "sos">("dashboard");
  const [selectedComplaintId, setSelectedComplaintId] = useState<number | null>(null);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [filteredComplaints, setFilteredComplaints] = useState<Complaint[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeFilterIndex, setActiveFilterIndex] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [notices, setNotices] = useState<Notice[]>([]);
  const [isNoticesLoading, setIsNoticesLoading] = useState(false);
  const [noticeSearchQuery, setNoticeSearchQuery] = useState("");
  const [selectedNotice, setSelectedNotice] = useState<Notice | null>(null);
  
  const { user } = useAuth();
  const { complaint_id } = useLocalSearchParams();

  useEffect(() => {
    if (complaint_id) {
      const id = Number(complaint_id);
      if (!isNaN(id)) {
        setSelectedComplaintId(id);
        setActiveView("detail");
      }
    }
  }, [complaint_id]);

  // ─── Android hardware back button ─────────────────────────────────────────
  useBackHandler(
    useCallback(() => {
      if (activeView !== "dashboard") {
        setActiveView("dashboard");
        return true; 
      }
      return false; 
    }, [activeView])
  );

  const fetchComplaints = async (isRefreshing = false) => {
    if (!isRefreshing) setIsLoading(true);
    try {
      const data = await apiService.get<Complaint[]>("/complaints");
      setComplaints(data);
    } catch (err) {
      console.warn("Failed to load complaints:", err);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchComplaints();
  }, []);

  useEffect(() => {
    const filterKey = FILTER_OPTIONS[activeFilterIndex];
    const status = FILTER_MAPPING[filterKey];
    let result = complaints;

    if (status !== "all") {
      result = result.filter((c) => c.status === status);
    }

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(c => 
        (c.title && c.title.toLowerCase().includes(q)) || 
        (c.description && c.description.toLowerCase().includes(q)) ||
        (c.category && c.category.toLowerCase().includes(q))
      );
    }

    setFilteredComplaints(result);
  }, [complaints, activeFilterIndex, searchQuery]);

  const fetchNotices = async () => {
    setIsNoticesLoading(true);
    try {
      const data = await apiService.get<Notice[]>("/notices");
      setNotices(data);
    } catch (err) {
      console.warn("Failed to load notices:", err);
    } finally {
      setIsNoticesLoading(false);
    }
  };

  useEffect(() => {
    if (activeView === "notices") {
      fetchNotices();
    }
  }, [activeView]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchComplaints(true);
  };

  const handleFilterChange = (index: number) => {
    setActiveFilterIndex(index);
  };

  const getStats = () => {
    const total = complaints.length;
    const pending = complaints.filter((c) => c.status === "pending").length;
    const active = complaints.filter((c) => c.status === "in_progress").length;
    const resolved = complaints.filter((c) => c.status === "resolved").length;
    return { total, pending, active, resolved };
  };

  const stats = getStats();

  const renderComplaintCard = ({ item }: { item: Complaint }) => {
    const getIconByCategory = (category: string) => {
      switch (category.toLowerCase()) {
        case "plumbing": return "water-outline";
        case "electrical": return "flash-outline";
        case "carpentry": return "construct-outline";
        case "housekeeping": return "trash-outline";
        default: return "build-outline";
      }
    };

    return (
      <Card
        onPress={() => {
          setSelectedComplaintId(item.id);
          setActiveView("detail");
        }}
        style={styles.cardContainer}
      >
        <View style={styles.cardHeader}>
          <View style={styles.categoryRow}>
            <View style={styles.iconContainer}>
              <Ionicons
                name={getIconByCategory(item.category)}
                size={20}
                color={Theme.colors.primary}
              />
            </View>
            <Typography variant="badge" color={Theme.colors.textLight}>{item.category}</Typography>
          </View>
          <Badge type="status" value={item.status} label={String(item.status || "").replace("_", " ")} />
        </View>

        <Typography variant="h3" style={styles.cardTitle}>{item.title}</Typography>
        <Typography variant="body" color={Theme.colors.textLight} numberOfLines={2} style={styles.cardDesc}>
          {item.description}
        </Typography>

        <View style={styles.cardFooter}>
          <View style={styles.footerLeft}>
            <Ionicons name="calendar-outline" size={14} color={Theme.colors.textLight} />
            <Typography variant="caption" color={Theme.colors.textLight} style={{ marginLeft: 6 }}>
              {new Date(item.created_at).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
            </Typography>
          </View>
          <View style={styles.footerRight}>
            {item.worker && (
              <View style={styles.workerAvatar}>
                <Typography variant="caption" weight="700" color="#FFFFFF">
                  {item.worker.full_name.charAt(0).toUpperCase()}
                </Typography>
              </View>
            )}
            <Badge type="severity" value={item.severity} label={`${item.severity} priority`} />
          </View>
        </View>
      </Card>
    );
  };

  // State-driven view rendering
  if (activeView === "sos") {
    return <EmergencySOSScreen onBack={() => setActiveView("dashboard")} />;
  }

  if (activeView === "profile") {
    return <ProfileScreen onBack={() => setActiveView("dashboard")} />;
  }

  if (activeView === "create") {
    return (
      <CreateComplaintScreen
        onBack={() => setActiveView("dashboard")}
        onSubmitSuccess={() => {
          setActiveView("dashboard");
          fetchComplaints();
        }}
      />
    );
  }

  if (activeView === "detail" && selectedComplaintId !== null) {
    return (
      <ComplaintDetailScreen
        complaintId={selectedComplaintId}
        onBack={() => {
          setActiveView("dashboard");
          fetchComplaints();
        }}
      />
    );
  }

  if (activeView === "notices") {
    const filteredNotices = notices
      .filter((n) => {
        if (!noticeSearchQuery) return true;
        const q = noticeSearchQuery.toLowerCase();
        return (
          (n.title && n.title.toLowerCase().includes(q)) ||
          (n.content && n.content.toLowerCase().includes(q)) ||
          (n.hostel_name && n.hostel_name.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

    return (
      <View style={styles.container}>
        <Header title="Notice Board" showBackButton onBack={() => setActiveView("dashboard")} />
        <ResponsiveContainer>
        <View style={{ padding: Theme.spacing.md }}>
          <Input
            placeholder="Search notices..."
            value={noticeSearchQuery}
            onChangeText={setNoticeSearchQuery}
            iconName="search-outline"
          />
        </View>
        {isNoticesLoading ? (
          <View style={styles.loader}>
            <ActivityIndicator size="large" color={Theme.colors.primary} />
          </View>
        ) : (
          <FlatList
            data={filteredNotices}
            contentContainerStyle={[styles.listContent, { paddingHorizontal: Theme.spacing.md }]}
            keyExtractor={(item) => item.id.toString()}
            renderItem={({ item }) => (
              <Card 
                onPress={() => setSelectedNotice(item)}
                style={{ marginBottom: Theme.spacing.md }}
              >
                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                  <View style={{ paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, backgroundColor: Theme.colors.warning + "20" }}>
                    <Typography variant="badge" color={Theme.colors.warning}>
                      {item.hostel_name || "GLOBAL ALERT"}
                    </Typography>
                  </View>
                  <Typography variant="caption" color={Theme.colors.textLight}>
                    {new Date(item.created_at).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
                  </Typography>
                </View>
                <Typography variant="h3" style={{ marginBottom: 8 }}>{item.title}</Typography>
                <Typography variant="body" color={Theme.colors.textLight} numberOfLines={3}>{item.content}</Typography>
                <Typography variant="caption" color={Theme.colors.primary} style={{ marginTop: 8, fontWeight: "600" }}>Read more...</Typography>
              </Card>
            )}
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Ionicons name="megaphone-outline" size={48} color={Theme.colors.border} />
                <Typography variant="h3" style={{ marginTop: 16 }}>No Active Notices</Typography>
              </View>
            }
          />
        )}
        </ResponsiveContainer>

        <Modal
          visible={!!selectedNotice}
          transparent={true}
          animationType="slide"
          onRequestClose={() => setSelectedNotice(null)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Typography variant="h2" style={{ flex: 1, marginRight: 16 }}>Notice Details</Typography>
                <TouchableOpacity onPress={() => setSelectedNotice(null)} style={{ padding: 4 }}>
                  <Ionicons name="close" size={24} color={Theme.colors.text} />
                </TouchableOpacity>
              </View>
              {selectedNotice && (
                <ScrollView contentContainerStyle={{ padding: Theme.spacing.md }}>
                  <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                    <View style={{ paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, backgroundColor: Theme.colors.warning + "20" }}>
                      <Typography variant="badge" color={Theme.colors.warning}>
                        {selectedNotice.hostel_name || "GLOBAL ALERT"}
                      </Typography>
                    </View>
                    <Typography variant="caption" color={Theme.colors.textLight}>
                      {new Date(selectedNotice.created_at).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
                    </Typography>
                  </View>
                  <Typography variant="h3" style={{ marginBottom: 16 }}>{selectedNotice.title}</Typography>
                  <Typography variant="body" style={{ lineHeight: 24 }}>{selectedNotice.content}</Typography>
                </ScrollView>
              )}
            </View>
          </View>
        </Modal>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <Header
        title="Student Dashboard"
        showLogoutButton
        rightComponent={
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <TouchableOpacity
              onPress={() => {
                if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setActiveView("notices");
              }}
              style={{ padding: 8, marginRight: 4 }}
            >
              <Ionicons name="megaphone-outline" size={24} color="#FFFFFF" />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setActiveView("profile");
              }}
              style={{ padding: 8 }}
            >
              <Ionicons name="person-circle-outline" size={26} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        }
      />

      <ResponsiveContainer>
        <FlatList
          data={filteredComplaints}
          renderItem={renderComplaintCard}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              colors={[Theme.colors.primary]}
            />
          }
          ListHeaderComponent={
            <>
              {/* Header Profile Section */}
              <View style={styles.profileHeaderSection}>
                <View>
                  <Typography variant="caption" color={Theme.colors.textLight}>Welcome Back,</Typography>
                  <Typography variant="h1">{user?.full_name}</Typography>
                  <Typography variant="caption" color={Theme.colors.textLight} style={{ marginTop: 4 }}>
                    {user?.hostel_name} • Room {user?.room_number}
                  </Typography>
                </View>
                <TouchableOpacity
                  style={styles.fabBtn}
                  onPress={() => setActiveView("create")}
                  activeOpacity={0.8}
                >
                  <Ionicons name="add" size={28} color="#FFFFFF" />
                </TouchableOpacity>
              </View>

              {/* Emergency SOS strip */}
              <TouchableOpacity
                onPress={() => {
                  if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
                  setActiveView("sos");
                }}
                activeOpacity={0.85}
              >
                <LinearGradient
                  colors={["#DC2626", "#991B1B"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.sosGradient}
                >
                  <View style={styles.sosContent}>
                    <View style={styles.sosIconCircle}>
                      <Ionicons name="alert" size={24} color="#DC2626" />
                    </View>
                    <View style={{ flex: 1, marginLeft: 16 }}>
                      <Typography variant="h3" color="#FFFFFF" style={{ letterSpacing: 1 }}>EMERGENCY SOS</Typography>
                      <Typography variant="caption" color="rgba(255,255,255,0.8)">Assistance available 24/7</Typography>
                    </View>
                    <Ionicons name="chevron-forward" size={24} color="rgba(255,255,255,0.6)" />
                  </View>
                </LinearGradient>
              </TouchableOpacity>

              {/* Statistics */}
              <View style={styles.statsContainer}>
                <View style={styles.statBox}>
                  <Typography variant="h2">{stats.total}</Typography>
                  <Typography variant="badge" color={Theme.colors.textLight} style={{ marginTop: 4 }}>Total</Typography>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statBox}>
                  <Typography variant="h2" color={Theme.colors.pending}>{stats.pending}</Typography>
                  <Typography variant="badge" color={Theme.colors.textLight} style={{ marginTop: 4 }}>Pending</Typography>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statBox}>
                  <Typography variant="h2" color={Theme.colors.in_progress}>{stats.active}</Typography>
                  <Typography variant="badge" color={Theme.colors.textLight} style={{ marginTop: 4 }}>Active</Typography>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statBox}>
                  <Typography variant="h2" color={Theme.colors.resolved}>{stats.resolved}</Typography>
                  <Typography variant="badge" color={Theme.colors.textLight} style={{ marginTop: 4 }}>Solved</Typography>
                </View>
              </View>

              {/* Search */}
              <View style={{ marginHorizontal: Theme.spacing.md, marginTop: Theme.spacing.md, marginBottom: Theme.spacing.sm }}>
                <Input
                  placeholder="Search complaints..."
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  iconName="search-outline"
                />
              </View>

              {/* Filters */}
              <SegmentedControl
                options={FILTER_OPTIONS}
                selectedIndex={activeFilterIndex}
                onChange={handleFilterChange}
              />
            </>
          }
          ListEmptyComponent={
            !isLoading ? (
              <View style={styles.emptyContainer}>
                <Ionicons name="clipboard-outline" size={64} color={Theme.colors.border} />
                <Typography variant="h3" style={{ marginTop: Theme.spacing.md }}>No Complaints Found</Typography>
                <Typography variant="body" color={Theme.colors.textLight} align="center" style={{ marginTop: 8, paddingHorizontal: Theme.spacing.lg }}>
                  {activeFilterIndex === 0
                    ? "You haven't logged any maintenance requests yet."
                    : `You have no complaints marked as ${FILTER_OPTIONS[activeFilterIndex].toLowerCase()}.`}
                </Typography>
              </View>
            ) : (
              <View style={styles.loader}>
                <ActivityIndicator size="large" color={Theme.colors.primary} />
                <Typography variant="body" color={Theme.colors.textLight} style={{ marginTop: Theme.spacing.md }}>Loading complaints...</Typography>
              </View>
            )
          }
        />
      </ResponsiveContainer>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.background,
  },
  loader: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: Theme.spacing.xl,
  },
  listContent: {
    paddingBottom: Theme.spacing.xl,
  },
  profileHeaderSection: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: Theme.spacing.md,
    paddingTop: Theme.spacing.md,
    paddingBottom: Theme.spacing.sm,
  },
  fabBtn: {
    backgroundColor: Theme.colors.primary,
    width: 52,
    height: 52,
    borderRadius: 26,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: Theme.colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 8,
  },
  sosGradient: {
    marginHorizontal: Theme.spacing.md,
    marginVertical: Theme.spacing.md,
    borderRadius: Theme.roundness.lg,
    shadowColor: Theme.colors.emergency,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 8,
  },
  sosContent: {
    flexDirection: "row",
    alignItems: "center",
    padding: Theme.spacing.md,
  },
  sosIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
  },
  statsContainer: {
    flexDirection: "row",
    backgroundColor: Theme.colors.surface,
    marginHorizontal: Theme.spacing.md,
    marginBottom: Theme.spacing.md,
    borderRadius: Theme.roundness.md,
    paddingVertical: Theme.spacing.md,
    shadowColor: Theme.colors.cardShadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  statBox: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  statDivider: {
    width: 1,
    backgroundColor: Theme.colors.border,
    marginVertical: 4,
  },
  cardContainer: {
    marginHorizontal: Theme.spacing.md,
    marginBottom: Theme.spacing.sm,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Theme.spacing.sm,
  },
  categoryRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  iconContainer: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: Theme.colors.primary + "10",
    marginRight: 8,
  },
  cardTitle: {
    marginBottom: 4,
  },
  cardDesc: {
    marginBottom: Theme.spacing.sm,
  },
  cardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: Theme.colors.border,
    paddingTop: 12,
  },
  footerLeft: {
    flexDirection: "row",
    alignItems: "center",
  },
  footerRight: {
    flexDirection: "row",
    alignItems: "center",
  },
  workerAvatar: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Theme.colors.secondary,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 8,
  },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Theme.spacing.xl * 2,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: Theme.colors.background,
    borderTopLeftRadius: Theme.roundness.xl,
    borderTopRightRadius: Theme.roundness.xl,
    minHeight: "50%",
    maxHeight: "90%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: Theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.border,
  },
});
