import React, { useState, useCallback } from "react";
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useAuth } from "../context/AuthContext";
import { Header } from "../components/ui/Header";
import { Card } from "../components/ui/Card";
import { Input } from "../components/ui/Input";
import { Button } from "../components/ui/Button";
import { ResponsiveContainer } from "../components/ui/ResponsiveContainer";
import { Typography } from "../components/ui/Typography";
import { ChangePasswordModal } from "../components/ui/ChangePasswordModal";
import { Theme } from "../constants/theme";
import { useBackHandler } from "../hooks/useBackHandler";

interface ProfileScreenProps {
  onBack?: () => void;
}

export default function ProfileScreen({ onBack }: ProfileScreenProps) {
  const { user, updateProfile, logout } = useAuth();
  const [fullName, setFullName] = useState(user?.full_name || "");
  const [phone, setPhone] = useState(user?.phone_number || "");
  const [isPasswordModalVisible, setPasswordModalVisible] = useState(false);
  
  const [isEditing, setIsEditing] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);

  useBackHandler(
    useCallback(() => {
      if (isEditing) {
        setIsEditing(false);
        return true; 
      }
      if (onBack) {
        onBack();
        return true;
      }
      return false; 
    }, [isEditing, onBack])
  );

  const handleUpdateProfile = async () => {
    if (!fullName.trim()) {
      Alert.alert("Required", "Full name is required.");
      return;
    }

    setIsUpdating(true);
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }

    try {
      const updates: any = {
        full_name: fullName.trim(),
        phone_number: phone.trim() || null,
      };

      await updateProfile(updates);
      setIsEditing(false);
      if (Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      
      Alert.alert("Success", "Profile updated successfully.");
    } catch (err: any) {
      Alert.alert("Error", err.message || "Failed to update profile.");
    } finally {
      setIsUpdating(false);
    }
  };

  const handleLogout = () => {
    if (Platform.OS !== "web") {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    }
    if (Platform.OS === "web") {
      if (window.confirm("Are you sure you want to sign out of FixNest?")) {
        logout();
      }
    } else {
      Alert.alert(
        "Sign Out",
        "Are you sure you want to sign out of FixNest?",
        [
          { text: "Cancel", style: "cancel" },
          { text: "Sign Out", style: "destructive", onPress: logout },
        ]
      );
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={styles.container}
    >
      <StatusBar barStyle="light-content" />
      <Header title={isEditing ? "Edit Profile" : "My Profile"} showBackButton onBack={isEditing ? () => setIsEditing(false) : onBack} />

      <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
        <ResponsiveContainer>
        {/* User Card */}
        <Card style={styles.card}>
          <View style={styles.avatarRow}>
            <View style={styles.avatar}>
              <Typography variant="h2" color="#FFF">
                {user?.full_name.charAt(0).toUpperCase()}
              </Typography>
            </View>
            <View style={styles.userMeta}>
              <Typography variant="h3">{user?.full_name}</Typography>
              <Typography variant="badge" color={Theme.colors.accent} style={{marginTop: Theme.spacing.xs}}>
                Role: {user?.role ? String(user.role).replace("_", " ").toUpperCase() : "STUDENT"}
              </Typography>
              {user?.role === "worker" && user?.staff_category && (
                <Typography variant="badge" color={Theme.colors.primary} style={{marginTop: Theme.spacing.xs}}>
                  {user.staff_category}
                </Typography>
              )}
              <Typography variant="body" color={Theme.colors.textLight} style={{marginTop: Theme.spacing.xs}}>{user?.email}</Typography>
            </View>
          </View>
        </Card>

        {/* Update Form / Profile details Card */}
        <Card style={styles.card}>
          {isEditing ? (
            <View>
              <Typography variant="h3" style={{marginBottom: Theme.spacing.sm}}>Account Details</Typography>
              <Input
                label="Full Name"
                placeholder="Edit name"
                value={fullName}
                onChangeText={setFullName}
                iconName="person-outline"
              />

              <Input
                label="Phone Number"
                placeholder="Edit contact number"
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
                iconName="call-outline"
              />

              <View style={styles.passwordSection}>
                <Typography variant="h3" style={{ marginBottom: 12 }}>Security</Typography>
                <Button
                  title="Change Password"
                  variant="outline"
                  onPress={() => setPasswordModalVisible(true)}
                  icon={<Ionicons name="lock-closed-outline" size={20} color={Theme.colors.primary} style={{ marginRight: 8 }} />}
                  style={styles.changePasswordBtn}
                />
              </View>

              <Button
                title="Save Profile Updates"
                onPress={handleUpdateProfile}
                loading={isUpdating}
                variant="primary"
                style={{ marginTop: Theme.spacing.sm }}
              />

              <Button
                title="Cancel"
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setFullName(user?.full_name || "");
                  setPhone(user?.phone_number || "");
                  setIsEditing(false);
                }}
                variant="ghost"
                textStyle={{ color: Theme.colors.textLight }}
                style={{ marginTop: Theme.spacing.xs }}
              />
            </View>
          ) : (
            <View>
              <Typography variant="h3" style={{marginBottom: Theme.spacing.sm}}>Account Profile Info</Typography>
              
              <View style={{ marginVertical: Theme.spacing.sm }}>
                <View style={styles.infoRow}>
                  <Ionicons name="person-outline" size={18} color={Theme.colors.textLight} />
                  <Typography variant="body" color={Theme.colors.textLight} style={styles.infoLabel}>Full Name:</Typography>
                  <Typography variant="body" style={styles.infoValue}>{user?.full_name}</Typography>
                </View>
                
                <View style={styles.infoRow}>
                  <Ionicons name="call-outline" size={18} color={Theme.colors.textLight} />
                  <Typography variant="body" color={Theme.colors.textLight} style={styles.infoLabel}>Phone Number:</Typography>
                  <Typography variant="body" style={styles.infoValue}>{user?.phone_number || "Not set"}</Typography>
                </View>
                
                <View style={styles.infoRow}>
                  <Ionicons name="mail-outline" size={18} color={Theme.colors.textLight} />
                  <Typography variant="body" color={Theme.colors.textLight} style={styles.infoLabel}>Email Address:</Typography>
                  <Typography variant="body" style={styles.infoValue}>{user?.email}</Typography>
                </View>

                {user?.role === "student" && user?.room_number && (
                  <View style={styles.infoRow}>
                    <Ionicons name="business-outline" size={18} color={Theme.colors.textLight} />
                    <Typography variant="body" color={Theme.colors.textLight} style={styles.infoLabel}>Room Number:</Typography>
                    <Typography variant="body" style={styles.infoValue}>{user?.room_number}</Typography>
                  </View>
                )}

                {user?.role === "worker" && user?.staff_category && (
                  <View style={styles.infoRow}>
                    <Ionicons name="construct-outline" size={18} color={Theme.colors.textLight} />
                    <Typography variant="body" color={Theme.colors.textLight} style={styles.infoLabel}>Staff Category:</Typography>
                    <Typography variant="body" style={styles.infoValue}>{user?.staff_category}</Typography>
                  </View>
                )}

                <View style={styles.infoRow}>
                  <Ionicons name="shield-checkmark-outline" size={18} color={Theme.colors.textLight} />
                  <Typography variant="body" color={Theme.colors.textLight} style={styles.infoLabel}>Account Status:</Typography>
                  <Typography variant="body" color={Theme.colors.resolved} weight="700" style={styles.infoValue}>
                    {user?.status.toUpperCase()}
                  </Typography>
                </View>
              </View>

              <Button
                title="Edit Profile Details"
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setIsEditing(true);
                }}
                variant="secondary"
              />
            </View>
          )}
        </Card>

        {/* Action buttons */}
        <Button
          title="Sign Out"
          onPress={handleLogout}
          variant="ghost"
          textStyle={{ color: Theme.colors.emergency, fontWeight: "700" }}
          style={styles.logoutBtn}
        />
        </ResponsiveContainer>
      </ScrollView>
      <ChangePasswordModal 
        visible={isPasswordModalVisible}
        onClose={() => setPasswordModalVisible(false)}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.background,
  },
  scrollContainer: {
    padding: Theme.spacing.md,
    paddingBottom: Theme.spacing.xl,
  },
  card: {
    marginBottom: Theme.spacing.md,
    width: "100%",
  },
  avatarRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Theme.spacing.xs,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: Theme.roundness.full,
    backgroundColor: Theme.colors.secondary,
    justifyContent: "center",
    alignItems: "center",
  },
  userMeta: {
    marginLeft: Theme.spacing.sm,
    flex: 1,
  },
  logoutBtn: {
    marginTop: Theme.spacing.sm,
    height: 52,
    borderWidth: 1.5,
    borderColor: Theme.colors.emergency + "25",
    width: "100%",
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Theme.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.border,
  },
  infoLabel: {
    marginLeft: Theme.spacing.xs,
    width: 120,
  },
  infoValue: {
    flex: 1,
  },
  passwordSection: {
    marginTop: Theme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: Theme.colors.border,
    paddingTop: Theme.spacing.md,
  },
  changePasswordBtn: {
    width: "100%",
  },
});
