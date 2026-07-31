import React, { useState } from "react";
import {
  View,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
  StatusBar,
  Modal,
  Image,
  Alert,
} from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import { useAuth } from "../../context/AuthContext";
import { apiService } from "../../services/api";
import { AppHeader as Header } from "../../components/ui/AppHeader";
import { Input } from "../../components/ui/Input";
import { Button } from "../../components/ui/Button";
import { ResponsiveContainer } from "../../components/ui/ResponsiveContainer";
import { Typography } from "../../components/ui/Typography";
import { Card } from "../../components/ui/Card";
import { Theme } from "../../constants/theme";

const CATEGORIES = ["Plumbing", "Electrical", "Carpentry", "Housekeeping", "Other"];
const SEVERITIES = ["low", "medium", "high"];

interface CreateComplaintProps {
  onBack?: () => void;
  onSubmitSuccess?: () => void;
}

export default function CreateComplaintScreen({ onBack, onSubmitSuccess }: CreateComplaintProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [severity, setSeverity] = useState("medium");
  const [simulatedImage, setSimulatedImage] = useState<string | null>(null);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  
  const { user } = useAuth();
  
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();

  const handleSimulateImage = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    if (Platform.OS === "web") {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        base64: true,
        allowsEditing: false,
        quality: 0.5,
      });
      if (!result.canceled && result.assets && result.assets.length > 0 && result.assets[0].base64) {
        setPreviewImage(`data:image/jpeg;base64,${result.assets[0].base64}`);
      }
      return;
    }

    Alert.alert(
      "Attach Image",
      "Choose a photo source",
      [
        {
          text: "Camera",
          onPress: async () => {
            const permissionResult = await ImagePicker.requestCameraPermissionsAsync();
            if (permissionResult.granted === false) {
              Alert.alert("Permission Required", "You need to allow camera access to take a photo.");
              return;
            }
            try {
              const result = await ImagePicker.launchCameraAsync({
                base64: true,
                allowsEditing: false,
                quality: 0.5,
              });
              if (!result.canceled && result.assets && result.assets.length > 0 && result.assets[0].base64) {
                setPreviewImage(`data:image/jpeg;base64,${result.assets[0].base64}`);
              }
            } catch (error) {
              console.warn("Camera error:", error);
            }
          }
        },
        {
          text: "Gallery",
          onPress: async () => {
            const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
            if (permissionResult.granted === false) {
              Alert.alert("Permission Required", "You need to allow gallery access to select a photo.");
              return;
            }
            try {
              const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ['images'],
                base64: true,
                allowsEditing: false,
                quality: 0.5,
              });
              if (!result.canceled && result.assets && result.assets.length > 0 && result.assets[0].base64) {
                setPreviewImage(`data:image/jpeg;base64,${result.assets[0].base64}`);
              }
            } catch (error) {
              console.warn("Gallery error:", error);
            }
          }
        },
        { text: "Cancel", style: "cancel" }
      ]
    );
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    if (!title.trim()) newErrors.title = "Issue title is required.";
    if (!description.trim()) newErrors.description = "Please describe the problem.";
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }
    if (!user?.room_id || !user?.hostel_id) {
      Alert.alert("Profile Error", "We could not find your room or hostel data. Please contact admin.");
      return;
    }

    setIsSubmitting(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      await apiService.post("/complaints", {
        title: title.trim(),
        description: description.trim(),
        category,
        room_id: user.room_id,
        hostel_id: user.hostel_id,
        severity,
        image_url: simulatedImage,
      });

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      if (Platform.OS === "web") {
        window.alert("Complaint Filed\n\nYour maintenance request has been submitted successfully and is now pending review.");
        if (onSubmitSuccess) {
          onSubmitSuccess();
        } else {
          router.replace("/dashboard" as any);
        }
      } else {
        Alert.alert(
          "Complaint Filed",
          "Your maintenance request has been submitted successfully and is now pending review.",
          [
            {
              text: "Go to Dashboard",
              onPress: () => {
                if (onSubmitSuccess) {
                  onSubmitSuccess();
                } else {
                  router.replace("/dashboard" as any);
                }
              },
            },
          ]
        );
      }
    } catch (err: any) {
      console.error("Submission failed:", err);
      Alert.alert("Submission Failed", err.message || "Failed to submit complaint. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={styles.container}
    >
      <StatusBar barStyle="light-content" />
      <Header title="File Complaint" showBackButton onBack={onBack} />

      <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
        <ResponsiveContainer>
        <Card style={styles.formCard}>
          <Typography variant="h3" style={{ marginBottom: Theme.spacing.md }}>Request Details</Typography>
          
          <Input
            label="Issue Title *"
            placeholder="e.g. Clogged washbasin leak"
            value={title}
            onChangeText={(text) => {
              setTitle(text);
              if (errors.title) setErrors({ ...errors, title: "" });
            }}
            error={errors.title}
          />

          <Typography variant="caption" style={styles.label}>Category *</Typography>
          <View style={styles.categoryGrid}>
            {CATEGORIES.map((cat) => {
              const isSelected = category === cat;
              return (
                <TouchableOpacity
                  key={cat}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setCategory(cat);
                  }}
                  style={[
                    styles.categoryBtn,
                    isSelected && styles.categoryBtnSelected,
                  ]}
                >
                  <Typography
                    variant="caption"
                    style={[
                      styles.categoryBtnText,
                      isSelected && styles.categoryBtnTextSelected,
                    ]}
                  >
                    {cat}
                  </Typography>
                </TouchableOpacity>
              );
            })}
          </View>

          <Input
            label="Problem Description *"
            placeholder="Describe the issue in detail so workers can bring the right tools..."
            value={description}
            onChangeText={(text) => {
              setDescription(text);
              if (errors.description) setErrors({ ...errors, description: "" });
            }}
            multiline
            numberOfLines={4}
            error={errors.description}
            style={styles.textArea}
          />

          <Typography variant="caption" style={styles.label}>Severity Level</Typography>
          <View style={styles.row}>
            {SEVERITIES.map((sev) => {
              const isSelected = severity === sev;
              const activeColor =
                sev === "low"
                  ? Theme.colors.low
                  : sev === "medium"
                  ? Theme.colors.medium
                  : Theme.colors.high;

              return (
                <TouchableOpacity
                  key={sev}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setSeverity(sev);
                  }}
                  style={[
                    styles.severityBtn,
                    isSelected && { borderColor: activeColor, backgroundColor: activeColor + "15" },
                  ]}
                >
                  <View
                    style={[
                      styles.severityDot,
                      { backgroundColor: activeColor },
                    ]}
                  />
                  <Typography
                    variant="caption"
                    style={[
                      styles.severityBtnText,
                      isSelected && { color: activeColor, fontWeight: "700" },
                    ]}
                  >
                    {sev.toUpperCase()}
                  </Typography>
                </TouchableOpacity>
              );
            })}
          </View>

          <Typography variant="caption" style={styles.label}>Attach Image</Typography>
          <TouchableOpacity
            onPress={handleSimulateImage}
            style={[
              styles.imagePicker,
              simulatedImage ? styles.imagePickerActive : {},
            ]}
          >
            {simulatedImage ? (
              <View style={styles.imagePickerContent}>
                <Ionicons name="image" size={32} color={Theme.colors.primary} />
                <Typography variant="body" weight="700" color={Theme.colors.primary} style={{ marginTop: Theme.spacing.xs }}>Photo Attached</Typography>
                <Typography variant="caption" color={Theme.colors.textLight} style={{ marginTop: 2 }}>Tap to replace photo. Click Submit below to upload.</Typography>
              </View>
            ) : (
              <View style={styles.imagePickerContent}>
                <Ionicons name="camera-outline" size={32} color={Theme.colors.textLight} />
                <Typography variant="body" weight="600" style={{ marginTop: Theme.spacing.xs }}>Upload a photo of the damage</Typography>
                <Typography variant="caption" color={Theme.colors.textLight} style={{ marginTop: 2 }}>Tap to open camera or gallery</Typography>
              </View>
            )}
          </TouchableOpacity>

          <Button
            title="Submit Complaint"
            onPress={handleSubmit}
            loading={isSubmitting}
            variant="primary"
            style={styles.submitBtn}
          />
        </Card>
        </ResponsiveContainer>
      </ScrollView>

      <Modal
        visible={!!previewImage}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setPreviewImage(null)}
      >
        <View style={styles.previewModalContainer}>
          <View style={styles.previewHeader}>
            <Typography variant="h2" color="#FFFFFF">Preview Photo</Typography>
            <TouchableOpacity onPress={() => setPreviewImage(null)} style={{ padding: 4 }}>
              <Ionicons name="close" size={28} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
          <View style={styles.previewImageWrapper}>
            {previewImage && (
              <Image source={{ uri: previewImage }} style={styles.previewImage} resizeMode="contain" />
            )}
          </View>
          <View style={styles.previewFooter}>
            <Button
              title="Cancel"
              onPress={() => setPreviewImage(null)}
              variant="outline"
              style={{ flex: 1, marginRight: Theme.spacing.sm, backgroundColor: '#FFFFFF' }}
            />
            <Button
              title="Next"
              onPress={() => {
                setSimulatedImage(previewImage);
                setPreviewImage(null);
              }}
              variant="primary"
              style={{ flex: 1, marginLeft: Theme.spacing.sm }}
            />
          </View>
        </View>
      </Modal>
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
  formCard: {
    width: "100%",
  },
  label: {
    color: Theme.colors.text,
    marginBottom: Theme.spacing.xs,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  categoryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginBottom: Theme.spacing.md,
    gap: Theme.spacing.xs,
  },
  categoryBtn: {
    paddingHorizontal: Theme.spacing.sm,
    paddingVertical: Theme.spacing.xs,
    borderRadius: Theme.roundness.md,
    backgroundColor: Theme.colors.border,
    borderWidth: 1,
    borderColor: "transparent",
  },
  categoryBtnSelected: {
    backgroundColor: Theme.colors.primary + "15",
    borderColor: Theme.colors.primary,
  },
  categoryBtnText: {
    color: Theme.colors.textLight,
  },
  categoryBtnTextSelected: {
    color: Theme.colors.primary,
    fontWeight: "700",
  },
  textArea: {
    minHeight: 120,
    textAlignVertical: "top",
    paddingTop: Theme.spacing.sm,
  },
  row: {
    flexDirection: "row",
    marginBottom: Theme.spacing.sm,
    gap: Theme.spacing.sm,
  },
  severityBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: Theme.colors.border,
    borderRadius: Theme.roundness.md,
    paddingVertical: Theme.spacing.sm,
    backgroundColor: Theme.colors.surface,
  },
  severityDot: {
    width: 8,
    height: 8,
    borderRadius: Theme.roundness.full,
    marginRight: 6,
  },
  severityBtnText: {
    color: Theme.colors.textLight,
  },
  imagePicker: {
    borderWidth: 2,
    borderColor: Theme.colors.border,
    borderStyle: "dashed",
    borderRadius: Theme.roundness.md,
    height: 120,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: Theme.spacing.md,
    backgroundColor: Theme.colors.background,
  },
  imagePickerActive: {
    borderColor: Theme.colors.resolved,
    backgroundColor: Theme.colors.resolved + "15",
  },
  imagePickerContent: {
    alignItems: "center",
  },
  submitBtn: {
    marginTop: Theme.spacing.xs,
  },
  previewModalContainer: {
    flex: 1,
    backgroundColor: '#000000',
  },
  previewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Theme.spacing.md,
    paddingTop: Platform.OS === 'ios' ? 50 : Theme.spacing.md,
    backgroundColor: 'rgba(0,0,0,0.5)',
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
  },
  previewImageWrapper: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  previewFooter: {
    flexDirection: 'row',
    padding: Theme.spacing.md,
    paddingBottom: Platform.OS === 'ios' ? 34 : Theme.spacing.md,
    backgroundColor: 'rgba(0,0,0,0.8)',
  }
});
