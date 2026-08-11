import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, ScrollView, Alert } from "react-native";
import { Header } from "../../components/ui/Header";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { Theme } from "../../constants/theme";
import { apiService } from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import { User } from "../../types";

interface NotificationTestingDashboardProps {
  onBack?: () => void;
}

export default function NotificationTestingDashboard({ onBack }: NotificationTestingDashboardProps) {
  const { user } = useAuth();
  const [logs, setLogs] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [users, setUsers] = useState<{ students: User[]; workers: User[]; admins: User[] }>({ students: [], workers: [], admins: [] });

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const students = await apiService.get<User[]>("/admin/students");
      const workers = await apiService.get<User[]>("/admin/workers");
      let admins: User[] = [];
      try {
        admins = await apiService.get<User[]>("/admin/admins");
      } catch (e) {
        // Ignored if /admin/admins not available
      }
      setUsers({ students, workers, admins });
    } catch (err) {
      addLog(`Failed to fetch users: ${err}`);
    }
  };

  const addLog = (message: string) => {
    setLogs((prev) => [`[${new Date().toLocaleTimeString()}] ${message}`, ...prev]);
  };

  const sendTestNotification = async (recipientId: number, type: string, title: string, message: string) => {
    if (!recipientId) {
      addLog(`Error: No valid recipient found for ${type} test.`);
      return;
    }
    setLoading(true);
    addLog(`Sending ${type} to user ID ${recipientId}...`);
    try {
      await apiService.post("/notifications/send", {
        recipient_user_id: recipientId,
        title,
        message,
        type: "test"
      });
      addLog(`Success: ${type} sent to user ID ${recipientId}.`);
      Alert.alert("Success", `Notification sent to user ID ${recipientId}`);
    } catch (err: any) {
      addLog(`Failed: ${type} error - ${err.message || err}`);
      Alert.alert("Error", "Failed to send notification.");
    } finally {
      setLoading(false);
    }
  };

  const testStudentToAdmin = () => {
    // We send this to the current admin user
    sendTestNotification(user?.id || 0, "Student -> Admin", "New Complaint Filed", "A student has filed a new plumbing complaint in Room 101.");
  };

  const testAdminToStaff = () => {
    const staff = users.workers[0];
    if (!staff) {
      addLog("No worker found to send notification to. Please add one first.");
      return;
    }
    sendTestNotification(staff.id, "Admin -> Staff", "New Task Assigned", "You have been assigned a high priority electrical task.");
  };

  const testStaffToStudent = () => {
    const student = users.students[0];
    if (!student) {
      addLog("No student found to send notification to. Please add one first.");
      return;
    }
    sendTestNotification(student.id, "Staff -> Student", "Complaint Resolved", "Your plumbing complaint has been marked as resolved.");
  };

  const testSOS = () => {
    // SOS usually goes to admin
    sendTestNotification(user?.id || 0, "SOS Alert", "EMERGENCY: Medical Issue", "Student John Doe has triggered a Medical SOS in Room 202.");
  };

  return (
    <View style={styles.container}>
      <Header title="Notification Testing" showBackButton onBack={onBack} />
      
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.description}>
          Use these buttons to trigger end-to-end test notifications. 
          Make sure your push tokens are registered in the backend and you have 
          the correct recipient users available in the system.
        </Text>

        <Card style={styles.actionsCard}>
          <Text style={styles.sectionTitle}>Trigger Tests</Text>
          <View style={styles.buttonGroup}>
            <Button 
              title="Test: Student -> Admin (Complaint Filed)" 
              onPress={testStudentToAdmin} 
              disabled={loading} 
              variant="outline" 
            />
            <View style={styles.spacer} />
            <Button 
              title="Test: Admin -> Staff (Task Assigned)" 
              onPress={testAdminToStaff} 
              disabled={loading} 
              variant="outline" 
            />
            <View style={styles.spacer} />
            <Button 
              title="Test: Staff -> Student (Resolved)" 
              onPress={testStaffToStudent} 
              disabled={loading} 
              variant="outline" 
            />
            <View style={styles.spacer} />
            <Button 
              title="Test: SOS Emergency Alert" 
              onPress={testSOS} 
              disabled={loading} 
              variant="danger" 
            />
          </View>
        </Card>

        <Card style={styles.logsCard}>
          <View style={styles.logsHeader}>
            <Text style={styles.sectionTitle}>Test Logs</Text>
            <Button title="Clear" onPress={() => setLogs([])} variant="ghost" style={styles.clearBtn} />
          </View>
          <View style={styles.logsContainer}>
            {logs.length === 0 ? (
              <Text style={styles.emptyLogs}>No tests run yet.</Text>
            ) : (
              logs.map((log, index) => (
                <Text key={index} style={styles.logText}>{log}</Text>
              ))
            )}
          </View>
        </Card>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.background,
  },
  content: {
    padding: Theme.spacing.lg,
  },
  description: {
    fontSize: 14,
    color: Theme.colors.textLight,
    marginBottom: Theme.spacing.lg,
    lineHeight: 20,
  },
  actionsCard: {
    padding: Theme.spacing.md,
    marginBottom: Theme.spacing.lg,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: Theme.colors.text,
    marginBottom: Theme.spacing.md,
  },
  buttonGroup: {
    marginTop: Theme.spacing.xs,
  },
  spacer: {
    height: 12,
  },
  logsCard: {
    padding: Theme.spacing.md,
    minHeight: 200,
  },
  logsHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Theme.spacing.sm,
  },
  clearBtn: {
    width: 80,
    height: 30,
  },
  logsContainer: {
    backgroundColor: "#F8FAFC",
    padding: Theme.spacing.sm,
    borderRadius: Theme.roundness.sm,
    minHeight: 150,
  },
  emptyLogs: {
    color: Theme.colors.textLight,
    fontStyle: "italic",
    textAlign: "center",
    marginTop: Theme.spacing.lg,
  },
  logText: {
    fontFamily: "monospace",
    fontSize: 12,
    color: Theme.colors.text,
    marginBottom: 4,
  },
});
