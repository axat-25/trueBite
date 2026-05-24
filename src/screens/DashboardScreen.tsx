import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  Switch,
  ActivityIndicator,
  Alert,
  Animated,
} from 'react-native';
import DualModeService from '../services/DualModeService';
import DatabaseService from '../services/DatabaseService';

interface PermissionState {
  dnd: boolean;
  writeSettings: boolean;
  notification: boolean;
  allGranted: boolean;
}

interface ActiveWindowState {
  active: boolean;
  type: 'instant' | 'parcel' | null;
  appName: string;
  expiresAt?: number;
}

export default function DashboardScreen({ navigation }: any) {
  const [permissions, setPermissions] = useState<PermissionState>({
    dnd: false,
    writeSettings: false,
    notification: false,
    allGranted: false,
  });

  const [activeWindow, setActiveWindow] = useState<ActiveWindowState>({
    active: false,
    type: null,
    appName: '',
  });

  const [loading, setLoading] = useState(true);
  const [pulseAnim] = useState(new Animated.Value(1));

  // Pulse animation for the active delivery window alert
  useEffect(() => {
    if (activeWindow.active) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.1,
            duration: 800,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1.0,
            duration: 800,
            useNativeDriver: true,
          }),
        ])
      ).start();
    } else {
      pulseAnim.setValue(1);
    }
  }, [activeWindow.active]);

  const checkPermissions = async () => {
    setLoading(true);
    const status = await DualModeService.getPermissionsStatus();
    setPermissions(status);
    setLoading(false);
  };

  useEffect(() => {
    checkPermissions();

    // Setup active listeners for background triggers
    const triggerSub = DualModeService.onDeliveryWindowTriggered((event: any) => {
      console.log('Delivery Window Event in JS:', event);
      const isInstant = event.windowType === 'instant';
      setActiveWindow({
        active: true,
        type: event.windowType,
        appName: event.appName,
        expiresAt: isInstant ? Date.now() + 30 * 60 * 1000 : undefined,
      });
      Alert.alert(
        'Delivery Alert!',
        `TrueBite has successfully opened a ${
          isInstant ? '30-minute Hyper-Active' : 'All-Day Parcel'
        } window for incoming calls from ${event.appName}!`,
        [{ text: 'OK' }]
      );
    });

    return () => {
      triggerSub.remove();
    };
  }, []);

  const handleTestVolume = async () => {
    try {
      const result = await DualModeService.testMaxVolume();
      Alert.alert(
        'AudioManager Success',
        `Original volume: ${result.originalVolume}\nRinger forced to Normal\nMaximum ring volume set to: ${result.forcedVolume}\n\nRestoring original settings in 5 seconds...`,
        [{ text: 'OK' }]
      );
      setTimeout(() => {
        DualModeService.restoreVolume(result.originalRingerMode, result.originalVolume);
      }, 5000);
    } catch (e: any) {
      Alert.alert('Volume Override Failed', e.message);
    }
  };

  const handleMockNotification = async (type: 'instant' | 'parcel') => {
    const isInstant = type === 'instant';
    const app = isInstant ? 'Swiggy' : 'Amazon';
    const text = isInstant 
      ? 'Your Swiggy order is arriving in 8 minutes! Be ready to pick it up.'
      : 'Your Amazon package is out for delivery today and will reach by 9 PM.';

    setActiveWindow({
      active: true,
      type: type,
      appName: app,
      expiresAt: isInstant ? Date.now() + 30 * 60 * 1000 : undefined,
    });

    Alert.alert(
      'Notification Mocked',
      `Mocked notification from ${app}:\n"${text}"\n\nActive delivery window created!`,
      [{ text: 'OK' }]
    );
  };

  const clearActiveWindow = () => {
    setActiveWindow({ active: false, type: null, appName: '' });
    Alert.alert('Window Cleaned', 'Active delivery windows have been terminated.');
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      {/* App Header */}
      <View style={styles.header}>
        <Text style={styles.title}>TrueBite</Text>
        <Text style={styles.subtitle}>Smart Passive Delivery call Screener</Text>
      </View>

      {/* Active Window Overlay Banner */}
      {activeWindow.active && (
        <Animated.View style={[styles.activeBanner, { transform: [{ scale: pulseAnim }] }, {
          borderColor: activeWindow.type === 'instant' ? '#FF4F38' : '#2196F3'
        }]}>
          <Text style={[styles.activeBannerTitle, {
            color: activeWindow.type === 'instant' ? '#FF4F38' : '#2196F3'
          }]}>
            {activeWindow.type === 'instant' ? '⚡ INSTANT WINDOW ACTIVE' : '📦 PARCEL WINDOW ACTIVE'}
          </Text>
          <Text style={styles.activeBannerText}>
            Monitoring incoming unknown calls for {activeWindow.appName}
          </Text>
          {activeWindow.expiresAt && (
            <Text style={styles.activeBannerTime}>
              Expires in ~30 mins
            </Text>
          )}
          <TouchableOpacity style={styles.bannerClose} onPress={clearActiveWindow}>
            <Text style={styles.bannerCloseText}>Terminate Window</Text>
          </TouchableOpacity>
        </Animated.View>
      )}

      {/* Permissions Section */}
      <View style={styles.sectionCard}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>System Permissions Status</Text>
          <TouchableOpacity onPress={checkPermissions} style={styles.refreshButton}>
            <Text style={styles.refreshText}>Check Status</Text>
          </TouchableOpacity>
        </View>

        {loading ? (
          <ActivityIndicator size="small" color="#FF4F38" style={{ margin: 20 }} />
        ) : (
          <View>
            {/* Permission item 1 */}
            <View style={styles.permissionRow}>
              <View style={styles.permissionInfo}>
                <Text style={styles.permissionName}>Notification Listener</Text>
                <Text style={styles.permissionDesc}>Passive delivery keyword detection</Text>
              </View>
              <Switch
                value={permissions.notification}
                onValueChange={() => DualModeService.requestNotificationPermission()}
                trackColor={{ false: '#263554', true: '#FF4F38' }}
                thumbColor="#FFFFFF"
              />
            </View>

            {/* Permission item 2 */}
            <View style={styles.permissionRow}>
              <View style={styles.permissionInfo}>
                <Text style={styles.permissionName}>Do Not Disturb Bypass</Text>
                <Text style={styles.permissionDesc}>Ringtone override during silent mode</Text>
              </View>
              <Switch
                value={permissions.dnd}
                onValueChange={() => DualModeService.requestDndPermission()}
                trackColor={{ false: '#263554', true: '#FF4F38' }}
                thumbColor="#FFFFFF"
              />
            </View>

            {/* Permission item 3 */}
            <View style={styles.permissionRow}>
              <View style={styles.permissionInfo}>
                <Text style={styles.permissionName}>Modify System Settings</Text>
                <Text style={styles.permissionDesc}>Set Ringtone volume to maximum</Text>
              </View>
              <Switch
                value={permissions.writeSettings}
                onValueChange={() => DualModeService.requestWriteSettingsPermission()}
                trackColor={{ false: '#263554', true: '#FF4F38' }}
                thumbColor="#FFFFFF"
              />
            </View>

            {permissions.allGranted ? (
              <View style={styles.statusBannerSuccess}>
                <Text style={styles.statusBannerText}>✅ Ready to intercept delivery calls</Text>
              </View>
            ) : (
              <View style={styles.statusBannerWarning}>
                <Text style={styles.statusBannerText}>⚠️ Please grant all settings toggles</Text>
              </View>
            )}
          </View>
        )}
      </View>

      {/* Developer Control Room */}
      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Sandbox Testing Control Room</Text>
        <Text style={styles.sectionSubtitle}>Safely mock alerts and volume overrides to inspect flow</Text>

        <TouchableOpacity style={styles.testButton} onPress={handleTestVolume}>
          <Text style={styles.testButtonText}>🔊 Force Max Volume Override Test</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.testButton, { backgroundColor: '#2196F3' }]} 
          onPress={() => navigation.navigate('AlertPreview', { 
            phoneNumber: '+91 98765 43210',
            triggerApp: 'Blinkit',
            windowType: 'instant'
          })}
        >
          <Text style={styles.testButtonText}>📱 Full Screen Overlay Preview</Text>
        </TouchableOpacity>

        <View style={styles.mockButtonsRow}>
          <TouchableOpacity 
            style={[styles.mockButton, { backgroundColor: '#E65100' }]} 
            onPress={() => handleMockNotification('instant')}
          >
            <Text style={styles.mockButtonText}>⚡ Mock Swiggy (Instant)</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.mockButton, { backgroundColor: '#0D47A1' }]} 
            onPress={() => handleMockNotification('parcel')}
          >
            <Text style={styles.mockButtonText}>📦 Mock Amazon (Parcel)</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0B0F19',
  },
  contentContainer: {
    padding: 20,
    paddingBottom: 40,
  },
  header: {
    marginTop: 20,
    marginBottom: 25,
    alignItems: 'center',
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#FFFFFF',
    letterSpacing: 1.5,
  },
  subtitle: {
    fontSize: 14,
    color: '#8E9AA8',
    marginTop: 5,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  activeBanner: {
    borderWidth: 2,
    backgroundColor: '#161E31',
    borderRadius: 24,
    padding: 20,
    marginBottom: 25,
    alignItems: 'center',
  },
  activeBannerTitle: {
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: 1,
    marginBottom: 5,
  },
  activeBannerText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  activeBannerTime: {
    color: '#8E9AA8',
    fontSize: 12,
    marginTop: 5,
  },
  bannerClose: {
    marginTop: 15,
    backgroundColor: '#263554',
    paddingVertical: 8,
    paddingHorizontal: 20,
    borderRadius: 16,
  },
  bannerCloseText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 12,
  },
  sectionCard: {
    backgroundColor: '#161E31',
    borderRadius: 24,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#242F48',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  sectionSubtitle: {
    fontSize: 12,
    color: '#8E9AA8',
    marginBottom: 20,
  },
  refreshButton: {
    backgroundColor: '#263554',
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: 12,
  },
  refreshText: {
    color: '#FF4F38',
    fontSize: 12,
    fontWeight: 'bold',
  },
  permissionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#242F48',
  },
  permissionInfo: {
    flex: 1,
    paddingRight: 10,
  },
  permissionName: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  permissionDesc: {
    fontSize: 12,
    color: '#8E9AA8',
    marginTop: 2,
  },
  statusBannerSuccess: {
    backgroundColor: 'rgba(76, 175, 80, 0.1)',
    borderRadius: 16,
    padding: 15,
    marginTop: 15,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(76, 175, 80, 0.3)',
  },
  statusBannerWarning: {
    backgroundColor: 'rgba(255, 79, 56, 0.1)',
    borderRadius: 16,
    padding: 15,
    marginTop: 15,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 79, 56, 0.3)',
  },
  statusBannerText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 14,
  },
  testButton: {
    backgroundColor: '#FF4F38',
    paddingVertical: 16,
    borderRadius: 18,
    alignItems: 'center',
    marginBottom: 15,
  },
  testButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  mockButtonsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 5,
  },
  mockButton: {
    flex: 0.48,
    paddingVertical: 14,
    borderRadius: 16,
    alignItems: 'center',
  },
  mockButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 'bold',
  },
});
