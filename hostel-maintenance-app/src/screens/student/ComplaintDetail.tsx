import React, { useState, useEffect } from "react";
import {
  View,
  StyleSheet,
  ScrollView,
  Image,
  ActivityIndicator,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Alert,
  StatusBar,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { apiService } from "../../services/api";
import { Complaint, Comment, Feedback } from "../../types";
import { AppHeader as Header } from "../../components/ui/AppHeader";
import { Card } from "../../components/ui/Card";
import { Badge } from "../../components/ui/Badge";
import { Input } from "../../components/ui/Input";
import { Button } from "../../components/ui/Button";
import { StatusTimeline } from "../../components/ui/StatusTimeline";
import { ResponsiveContainer } from "../../components/ui/ResponsiveContainer";
import { Typography } from "../../components/ui/Typography";
import { Theme } from "../../constants/theme";

interface ComplaintDetailProps {
  complaintId?: number;
  onBack?: () => void;
}

export default function ComplaintDetailScreen({ complaintId, onBack }: ComplaintDetailProps = {}) {
  const params = useLocalSearchParams<{ id: string }>();
  const id = complaintId || (params.id ? Number(params.id) : undefined);
  const [complaint, setComplaint] = useState<Complaint | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState("");
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [newFeedback, setNewFeedback] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isPosting, setIsPosting] = useState(false);
  const [isPostingFeedback, setIsPostingFeedback] = useState(false);
  
  const router = useRouter();

  const loadData = async () => {
    if (!id) return;
    try {
      const compData = await apiService.get<Complaint>(`/complaints/${id}`);
      setComplaint(compData);
      
      const commData = await apiService.get<Comment[]>(`/complaints/${id}/comments`);
      setComments(commData);
      
      if (compData.status === "resolved") {
        try {
          const fbData = await apiService.get<Feedback>(`/complaints/${id}/feedback`);
          setFeedback(fbData);
        } catch (fbErr) {
          // Feedback might not exist yet, ignore 404
        }
      }
    } catch (err) {
      console.error("Failed to load complaint detail:", err);
      Alert.alert("Error", "Could not load complaint details.");
      if (onBack) {
        onBack();
      } else {
        router.back();
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id]);

  const handlePostComment = async () => {
    if (!newComment.trim() || !id) return;
    setIsPosting(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    try {
      const addedComment = await apiService.post<Comment>(`/complaints/${id}/comments`, {
        text: newComment.trim(),
      });
      
      // Refresh comments
      setComments([...comments, addedComment]);
      setNewComment("");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      if (Platform.OS === "web") {
        window.alert("Comment Added Successfully.");
      } else {
        Alert.alert("Success", "Comment Added.");
      }
    } catch (err: any) {
      Alert.alert("Comment Failed", err.message || "Failed to post your comment.");
    } finally {
      setIsPosting(false);
    }
  };

  const handlePostFeedback = async () => {
    if (!newFeedback.trim() || !id) return;
    setIsPostingFeedback(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    try {
      const fbData = await apiService.post<Feedback>(`/complaints/${id}/feedback`, {
        student_comment: newFeedback.trim(),
      });
      setFeedback(fbData);
      setNewFeedback("");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      if (Platform.OS === "web") {
        window.alert("Feedback Added Successfully.");
      } else {
        Alert.alert("Success", "Feedback Added.");
      }
    } catch (err: any) {
      Alert.alert("Feedback Failed", err.message || "Failed to post your feedback.");
    } finally {
      setIsPostingFeedback(false);
    }
  };

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Theme.colors.primary} />
        <Typography variant="body" color={Theme.colors.textLight} style={{ marginTop: Theme.spacing.sm }}>
          Fetching details...
        </Typography>
      </View>
    );
  }

  if (!complaint) return null;

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={styles.container}
    >
      <StatusBar barStyle="light-content" />
      <Header title="Ticket Details" showBackButton onBack={onBack} />

      <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
        <ResponsiveContainer>
        {/* Ticket Header Card */}
        <Card style={styles.card}>
          <View style={styles.rowBetween}>
            <Typography variant="badge" color={Theme.colors.textLight}>
              Ticket #{complaint.id}
            </Typography>
            <Badge type="status" value={complaint.status} label={String(complaint.status || "").replace("_", " ")} />
          </View>

          <Typography variant="h2" style={{ marginBottom: Theme.spacing.xs }}>{complaint.title}</Typography>
          <Typography variant="body" color={Theme.colors.textLight} style={{ marginBottom: Theme.spacing.sm }}>{complaint.description}</Typography>

          {complaint.image_url ? (
            <Image source={{ uri: complaint.image_url }} style={styles.attachedImage} />
          ) : null}

          <View style={styles.infoGrid}>
            <View style={styles.infoRow}>
              <Ionicons name="location-outline" size={18} color={Theme.colors.textLight} />
              <Typography variant="body" style={styles.infoText}>
                {complaint.hostel_name}, Room {complaint.room_number}
              </Typography>
            </View>
            <View style={styles.infoRow}>
              <Ionicons name="pricetag-outline" size={18} color={Theme.colors.textLight} />
              <Typography variant="body" style={styles.infoText}>{complaint.category}</Typography>
            </View>
            <View style={styles.infoRow}>
              <Ionicons name="alert-circle-outline" size={18} color={Theme.colors.textLight} />
              <Typography variant="body" style={styles.infoText}>
                Priority:{" "}
                <Typography variant="body" weight="700" color={(Theme.colors as any)[complaint.severity]}>
                  {complaint.severity.toUpperCase()}
                </Typography>
              </Typography>
            </View>
          </View>
        </Card>

        {/* Worker Details Card */}
        <Card style={styles.card}>
          <Typography variant="h3" style={{ marginBottom: Theme.spacing.sm }}>Assigned Technician</Typography>
          {complaint.worker ? (
            <View style={styles.workerRow}>
              <View style={styles.avatar}>
                <Typography variant="h3" color="#FFF">
                  {complaint.worker.full_name.charAt(0).toUpperCase()}
                </Typography>
              </View>
              <View style={styles.workerInfo}>
                <Typography variant="body" weight="700">{complaint.worker.full_name}</Typography>
                <Typography variant="caption" color={Theme.colors.textLight} style={{ marginTop: 2 }}>
                  <Ionicons name="call" size={12} /> {complaint.worker.phone_number || "No contact info"}
                </Typography>
              </View>
            </View>
          ) : (
            <View style={styles.unassignedBox}>
              <Ionicons name="time-outline" size={24} color={Theme.colors.pending} />
              <Typography variant="body" color={Theme.colors.textLight} style={styles.unassignedText}>
                Awaiting Admin dispatch. A technician will be assigned shortly.
              </Typography>
            </View>
          )}
        </Card>

        {/* Timeline Activities */}
        <Card style={styles.card}>
          <StatusTimeline comments={comments} />
        </Card>

        {/* Feedback Section (Visible only when resolved) */}
        {complaint.status === "resolved" && (
          <Card style={styles.card}>
            <Typography variant="h3" style={{ marginBottom: Theme.spacing.sm }}>Service Feedback</Typography>
            {feedback ? (
              <View style={styles.feedbackContainer}>
                <Typography variant="body" style={{ fontStyle: "italic", marginBottom: Theme.spacing.sm }}>"{feedback.student_comment}"</Typography>
                <View style={styles.sentimentBadgeContainer}>
                  {feedback.student_sentiment === "Positive" && <Badge type="success" label={`😊 Positive (Score: ${feedback.student_sentiment_score?.toFixed(0) || "N/A"}%)`} />}
                  {feedback.student_sentiment === "Neutral" && <Badge type="warning" label={`😐 Neutral (Score: ${feedback.student_sentiment_score?.toFixed(0) || "N/A"}%)`} />}
                  {feedback.student_sentiment === "Negative" && <Badge type="error" label={`😞 Negative (Score: ${feedback.student_sentiment_score?.toFixed(0) || "N/A"}%)`} />}
                  {feedback.student_sentiment === "Unknown" && <Badge type="info" label="Unknown Sentiment" />}
                </View>
              </View>
            ) : (
              <View>
                <Input
                  placeholder="How was the service? (e.g., Excellent work. The electrician fixed everything quickly.)"
                  value={newFeedback}
                  onChangeText={setNewFeedback}
                  multiline
                  numberOfLines={2}
                  style={styles.commentInput}
                />
                <Button
                  title="Submit Feedback"
                  onPress={handlePostFeedback}
                  loading={isPostingFeedback}
                  disabled={!newFeedback.trim()}
                  variant="primary"
                />
              </View>
            )}
          </Card>
        )}

        {/* Post Comment Section */}
        <Card style={styles.card}>
          <Typography variant="h3" style={{ marginBottom: Theme.spacing.sm }}>Post a Message</Typography>
          <Input
            placeholder="Type a message or instruction for the technician..."
            value={newComment}
            onChangeText={setNewComment}
            multiline
            numberOfLines={2}
            style={styles.commentInput}
          />
          <Button
            title="Send Message"
            onPress={handlePostComment}
            loading={isPosting}
            disabled={!newComment.trim()}
            variant="secondary"
          />
        </Card>
        </ResponsiveContainer>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.background,
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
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
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Theme.spacing.sm,
  },
  attachedImage: {
    width: "100%",
    height: 180,
    borderRadius: Theme.roundness.md,
    marginBottom: Theme.spacing.sm,
    resizeMode: "cover",
  },
  infoGrid: {
    borderTopWidth: 1,
    borderTopColor: Theme.colors.border,
    paddingTop: Theme.spacing.sm,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Theme.spacing.xs,
  },
  infoText: {
    marginLeft: Theme.spacing.xs,
  },
  workerRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: Theme.roundness.full,
    backgroundColor: Theme.colors.primary,
    justifyContent: "center",
    alignItems: "center",
  },
  workerInfo: {
    marginLeft: Theme.spacing.sm,
  },
  unassignedBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Theme.colors.pending + "15",
    borderRadius: Theme.roundness.md,
    padding: Theme.spacing.sm,
    borderWidth: 1,
    borderColor: Theme.colors.pending + "30",
  },
  unassignedText: {
    marginLeft: Theme.spacing.xs,
    flex: 1,
  },
  commentInput: {
    height: 60,
    textAlignVertical: "top",
    paddingTop: Theme.spacing.xs,
    marginBottom: Theme.spacing.sm,
  },
  feedbackContainer: {
    backgroundColor: Theme.colors.background,
    padding: Theme.spacing.md,
    borderRadius: Theme.roundness.md,
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  sentimentBadgeContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
});
