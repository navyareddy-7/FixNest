import React, { useState } from "react";
import { View, StyleSheet, Modal, Alert, ActivityIndicator, Platform, KeyboardAvoidingView } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { Theme } from "../../constants/theme";
import { Input } from "./Input";
import { Button } from "./Button";
import { Typography } from "./Typography";
import { apiService } from "../../services/api";
import { useAuth } from "../../context/AuthContext";

interface ChangePasswordModalProps {
  visible: boolean;
  onClose: () => void;
}

export const ChangePasswordModal: React.FC<ChangePasswordModalProps> = ({ visible, onClose }) => {
  const { logout } = useAuth();
  
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const resetForm = () => {
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setError("");
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleSubmit = async () => {
    setError("");
    
    if (!currentPassword) {
      setError("Current password is required.");
      return;
    }
    if (newPassword.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (currentPassword === newPassword) {
      setError("New password must be different from old password.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setIsSubmitting(true);
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }

    try {
      const response = await apiService.post<any>("/auth/change-password", {
        current_password: currentPassword,
        new_password: newPassword,
        confirm_password: confirmPassword
      });

      if (response && response.success) {
        if (Platform.OS !== "web") {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        }
        
        handleClose();
        
        Alert.alert(
          "Password Changed",
          "✅ Password changed successfully.\n\nFor security reasons, please login again using your new password.",
          [{ text: "OK", onPress: () => logout() }]
        );
      } else {
        throw new Error(response?.message || "Password update failed");
      }
      
    } catch (err: any) {
      if (Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      }
      setError(err.message || "Failed to change password. Please verify your current password.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={handleClose}
    >
      <View style={styles.modalOverlay}>
        <KeyboardAvoidingView 
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.keyboardView}
        >
          <View style={styles.modalContent}>
            <View style={styles.header}>
              <View style={styles.iconContainer}>
                <Ionicons name="lock-closed" size={24} color={Theme.colors.primary} />
              </View>
              <View style={{ flex: 1, marginLeft: 16 }}>
                <Typography variant="h3">Change Password</Typography>
                <Typography variant="caption" color={Theme.colors.textLight}>Update your account security credentials</Typography>
              </View>
              <Ionicons name="close" size={24} color={Theme.colors.textLight} onPress={handleClose} style={{ padding: 4 }} />
            </View>

            {error ? (
              <View style={styles.errorBanner}>
                <Ionicons name="alert-circle" size={18} color={Theme.colors.high} />
                <Typography variant="caption" color={Theme.colors.high} style={{ marginLeft: 8, flex: 1 }}>
                  {error}
                </Typography>
              </View>
            ) : null}

            <Input
              label="Current Password *"
              placeholder="Enter your old password"
              value={currentPassword}
              onChangeText={(text) => {
                setCurrentPassword(text);
                if (error) setError("");
              }}
              isPassword
              iconName="key-outline"
            />
            
            <Input
              label="New Password *"
              placeholder="Min 8 characters"
              value={newPassword}
              onChangeText={(text) => {
                setNewPassword(text);
                if (error) setError("");
              }}
              isPassword
              iconName="lock-closed-outline"
            />
            
            <Input
              label="Confirm New Password *"
              placeholder="Re-enter new password"
              value={confirmPassword}
              onChangeText={(text) => {
                setConfirmPassword(text);
                if (error) setError("");
              }}
              isPassword
              iconName="checkmark-circle-outline"
            />

            <View style={styles.actionRow}>
              <Button
                title="Cancel"
                variant="outline"
                onPress={handleClose}
                style={{ flex: 1, marginRight: 12 }}
                disabled={isSubmitting}
              />
              <Button
                title="Save Password"
                variant="primary"
                onPress={handleSubmit}
                loading={isSubmitting}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "flex-end",
  },
  keyboardView: {
    width: "100%",
  },
  modalContent: {
    backgroundColor: Theme.colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: Theme.spacing.lg,
    paddingBottom: Platform.OS === "ios" ? 40 : Theme.spacing.lg,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Theme.spacing.lg,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Theme.colors.primary + "15",
    alignItems: "center",
    justifyContent: "center",
  },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Theme.colors.high + "15",
    padding: 12,
    borderRadius: 8,
    marginBottom: Theme.spacing.md,
    borderWidth: 1,
    borderColor: Theme.colors.high + "30",
  },
  actionRow: {
    flexDirection: "row",
    marginTop: Theme.spacing.md,
  },
});
