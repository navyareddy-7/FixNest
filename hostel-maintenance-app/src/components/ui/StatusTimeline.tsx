import React from "react";
import { View, StyleSheet, FlatList } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Theme } from "../../constants/theme";
import { Comment } from "../../types";
import { Typography } from "./Typography";

interface StatusTimelineProps {
  comments: Comment[];
}

export const StatusTimeline: React.FC<StatusTimelineProps> = ({ comments }) => {
  const formatTime = (isoString: string) => {
    try {
      const date = new Date(isoString);
      return date.toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return isoString;
    }
  };

  const renderItem = ({ item, index }: { item: Comment; index: number }) => {
    const isSystem = item.is_system_action;
    const isLast = index === comments.length - 1;

    return (
      <View style={styles.timelineItem}>
        {/* Track Line */}
        <View style={styles.trackColumn}>
          <View
            style={[
              styles.bullet,
              {
                backgroundColor: isSystem ? Theme.colors.secondary : Theme.colors.accent,
                borderColor: "#FFFFFF",
              },
            ]}
          >
            <Ionicons
              name={isSystem ? "cog-outline" : "chatbubble-ellipses-outline"}
              size={12}
              color="#FFFFFF"
            />
          </View>
          {!isLast && <View style={styles.line} />}
        </View>

        {/* Content Box */}
        <View style={styles.contentColumn}>
          <View style={styles.commentHeader}>
            <Typography variant="body" weight="700" style={styles.commentAuthor}>
              {isSystem ? "System Update" : item.user?.full_name || "User Comment"}
            </Typography>
            <Typography variant="caption" color={Theme.colors.textLight}>{formatTime(item.created_at)}</Typography>
          </View>
          <Typography
            variant="body"
            style={[
              {
                color: isSystem ? Theme.colors.textLight : Theme.colors.text,
                fontStyle: isSystem ? "italic" : "normal",
              },
            ]}
          >
            {item.text}
          </Typography>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <Typography variant="h3" style={{ marginBottom: Theme.spacing.md }}>Activity Timeline & Logs</Typography>
      
      {comments.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Typography variant="body" color={Theme.colors.textLight} style={{ fontStyle: "italic" }}>No activity recorded yet.</Typography>
        </View>
      ) : (
        <FlatList
          data={comments}
          renderItem={renderItem}
          keyExtractor={(item) => item.id.toString()}
          scrollEnabled={false}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: "100%",
  },
  timelineItem: {
    flexDirection: "row",
    marginBottom: Theme.spacing.xs,
  },
  trackColumn: {
    width: 32,
    alignItems: "center",
  },
  bullet: {
    width: 26,
    height: 26,
    borderRadius: 13,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    zIndex: 1,
  },
  line: {
    width: 2,
    flex: 1,
    backgroundColor: Theme.colors.border,
    position: "absolute",
    top: 26,
    bottom: -8,
  },
  contentColumn: {
    flex: 1,
    backgroundColor: Theme.colors.background,
    padding: Theme.spacing.md,
    borderRadius: Theme.roundness.md,
    marginBottom: Theme.spacing.sm,
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  commentHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  commentAuthor: {
    color: Theme.colors.text,
  },
  emptyContainer: {
    alignItems: "center",
    padding: Theme.spacing.sm,
  },
});
