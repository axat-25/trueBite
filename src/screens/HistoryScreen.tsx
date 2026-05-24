import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import DatabaseService from '../services/DatabaseService';
import DualModeService from '../services/DualModeService';

interface CallLogItem {
  id: number;
  phone_number: string;
  timestamp: string;
  trigger_app_name: string;
  call_status: 'Accepted' | 'Rejected' | 'Missed';
  window_type: 'instant' | 'parcel';
}

export default function HistoryScreen() {
  const [logs, setLogs] = useState<CallLogItem[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchLogs = async () => {
    setLoading(true);
    const data = await DatabaseService.getAllLogs();
    setLogs(data as CallLogItem[]);
    setLoading(false);
  };

  useEffect(() => {
    fetchLogs();

    // Re-fetch automatically when a call is logged in the background
    const callLogSub = DualModeService.onCallLogSaved(() => {
      console.log('Background Call Log Event Captured!');
      fetchLogs();
    });

    return () => {
      callLogSub.remove();
    };
  }, []);

  const handleClearHistory = () => {
    Alert.alert(
      'Clear Call History',
      'Are you sure you want to permanently erase all intercepted delivery call logs?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Erase All', 
          style: 'destructive',
          onPress: async () => {
            await DatabaseService.clearAllLogs();
            fetchLogs();
          }
        }
      ]
    );
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'Accepted':
        return { text: '✓', color: '#4CAF50', bg: 'rgba(76, 175, 80, 0.1)' };
      case 'Rejected':
        return { text: '✕', color: '#FFC107', bg: 'rgba(255, 193, 7, 0.1)' };
      default:
        return { text: '✆', color: '#F44336', bg: 'rgba(244, 67, 54, 0.1)' };
    }
  };

  const formatTimestamp = (timestampStr: string) => {
    try {
      const date = new Date(timestampStr);
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  };

  // Group logs into sections (Today / Yesterday / Older)
  const groupLogs = () => {
    const today: CallLogItem[] = [];
    const yesterday: CallLogItem[] = [];
    const older: CallLogItem[] = [];

    const now = new Date();
    const todayStr = now.toDateString();
    
    const yesterdayDate = new Date();
    yesterdayDate.setDate(now.getDate() - 1);
    const yesterdayStr = yesterdayDate.toDateString();

    logs.forEach(log => {
      const logDate = new Date(log.timestamp);
      const logDateStr = logDate.toDateString();

      if (logDateStr === todayStr) {
        today.push(log);
      } else if (logDateStr === yesterdayStr) {
        yesterday.push(log);
      } else {
        older.push(log);
      }
    });

    return { today, yesterday, older };
  };

  const { today, yesterday, older } = groupLogs();

  const renderLogItem = ({ item }: { item: CallLogItem }) => {
    const status = getStatusIcon(item.call_status);
    const isInstant = item.window_type === 'instant';

    return (
      <View style={styles.logCard}>
        {/* Color coded status icon container */}
        <View style={[styles.statusIconContainer, { backgroundColor: status.bg }]}>
          <Text style={[styles.statusIcon, { color: status.color }]}>{status.text}</Text>
        </View>

        {/* Call Info details */}
        <View style={styles.callDetails}>
          <Text style={styles.phoneNumber}>{item.phone_number}</Text>
          <View style={styles.badgeRow}>
            <Text style={styles.triggerApp}>via {item.trigger_app_name}</Text>
            <View style={[styles.windowBadge, { backgroundColor: isInstant ? 'rgba(255, 79, 56, 0.1)' : 'rgba(33, 150, 243, 0.1)' }]}>
              <Text style={[styles.windowBadgeText, { color: isInstant ? '#FF4F38' : '#2196F3' }]}>
                {isInstant ? '⚡ Instant' : '📦 Parcel'}
              </Text>
            </View>
          </View>
        </View>

        {/* Time and Outcome */}
        <View style={styles.timeDetails}>
          <Text style={styles.timeText}>{formatTimestamp(item.timestamp)}</Text>
          <Text style={[styles.statusText, { color: status.color }]}>{item.call_status}</Text>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Call History</Text>
        {logs.length > 0 && (
          <TouchableOpacity onPress={handleClearHistory} style={styles.clearButton}>
            <Text style={styles.clearButtonText}>Clear All</Text>
          </TouchableOpacity>
        )}
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#FF4F38" />
        </View>
      ) : logs.length === 0 ? (
        // Empty State Layout
        <View style={styles.emptyState}>
          <Text style={styles.emptyIcon}>📭</Text>
          <Text style={styles.emptyTitle}>No Delivery Calls Yet</Text>
          <Text style={styles.emptyText}>
            When a passive notification trigger is activated and an unknown call arrives, it will display here with matching app analytics.
          </Text>
          <TouchableOpacity onPress={fetchLogs} style={styles.emptyButton}>
            <Text style={styles.emptyButtonText}>Refresh History</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView style={styles.scrollContainer}>
          {/* Today's Section */}
          {today.length > 0 && (
            <View style={styles.sectionContainer}>
              <Text style={styles.sectionTitle}>Today</Text>
              {today.map(item => (
                <View key={item.id}>{renderLogItem({ item })}</View>
              ))}
            </View>
          )}

          {/* Yesterday's Section */}
          {yesterday.length > 0 && (
            <View style={styles.sectionContainer}>
              <Text style={styles.sectionTitle}>Yesterday</Text>
              {yesterday.map(item => (
                <View key={item.id}>{renderLogItem({ item })}</View>
              ))}
            </View>
          )}

          {/* Older Section */}
          {older.length > 0 && (
            <View style={styles.sectionContainer}>
              <Text style={styles.sectionTitle}>Older Logs</Text>
              {older.map(item => (
                <View key={item.id}>{renderLogItem({ item })}</View>
              ))}
            </View>
          )}
        </ScrollView>
      )}
    </View>
  );
}

// Inline Imports to wrap ScrollView cleanly
import { ScrollView } from 'react-native-gesture-handler';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0B0F19',
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  clearButton: {
    borderColor: '#242F48',
    borderWidth: 1.5,
    paddingVertical: 6,
    paddingHorizontal: 16,
    borderRadius: 14,
  },
  clearButtonText: {
    color: '#FF4F38',
    fontSize: 12,
    fontWeight: 'bold',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContainer: {
    flex: 1,
  },
  sectionContainer: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#8E9AA8',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 10,
    marginLeft: 5,
  },
  logCard: {
    backgroundColor: '#161E31',
    borderRadius: 20,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#242F48',
  },
  statusIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusIcon: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  callDetails: {
    flex: 1,
    marginLeft: 15,
  },
  phoneNumber: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 5,
  },
  triggerApp: {
    fontSize: 12,
    color: '#8E9AA8',
  },
  windowBadge: {
    borderRadius: 8,
    paddingVertical: 2,
    paddingHorizontal: 8,
    marginLeft: 10,
  },
  windowBadgeText: {
    fontSize: 10,
    fontWeight: 'bold',
  },
  timeDetails: {
    alignItems: 'flex-end',
  },
  timeText: {
    fontSize: 12,
    color: '#8E9AA8',
  },
  statusText: {
    fontSize: 12,
    fontWeight: 'bold',
    marginTop: 5,
  },
  emptyState: {
    flex: 0.8,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 20,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 10,
  },
  emptyText: {
    fontSize: 14,
    color: '#8E9AA8',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 30,
  },
  emptyButton: {
    backgroundColor: '#FF4F38',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 16,
  },
  emptyButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 14,
  },
});
