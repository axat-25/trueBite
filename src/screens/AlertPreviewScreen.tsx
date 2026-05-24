import React, { useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Animated,
  StatusBar,
} from 'react-native';

export default function AlertPreviewScreen({ route, navigation }: any) {
  const { phoneNumber, triggerApp, windowType } = route.params || {
    phoneNumber: '+91 99887 76655',
    triggerApp: 'Zomato',
    windowType: 'instant',
  };

  const isInstant = windowType === 'instant';
  const [pulseAnim] = useState(new Animated.Value(1));

  // High visibility warning pulsing animation
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.25,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1.0,
          duration: 600,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#0B0F19" />
      
      {/* Outer Glow Pulsing Animation */}
      <Animated.View style={[styles.pulsingGlow, { transform: [{ scale: pulseAnim }] }, {
        borderColor: isInstant ? 'rgba(255, 79, 56, 0.4)' : 'rgba(33, 150, 243, 0.4)'
      }]} />

      {/* Main Glassmorphic Card Container */}
      <View style={[styles.alertCard, {
        borderColor: isInstant ? '#FF4F38' : '#2196F3'
      }]}>
        <Text style={styles.alertIcon}>⚠️</Text>
        
        <Text style={[styles.alertTitle, {
          color: isInstant ? '#FF4F38' : '#2196F3'
        }]}>
          {isInstant ? 'PROBABLE DELIVERY CALL' : 'PROBABLE PARCEL DELIVERY'}
        </Text>

        <Text style={styles.alertSubtitle}>
          Active {isInstant ? '30-Min' : 'All-Day'} window triggered by {triggerApp} alert
        </Text>

        {/* Incoming caller number display */}
        <Text style={styles.phoneNumber}>{phoneNumber}</Text>
        
        <Text style={styles.warningMessage}>
          {isInstant 
            ? '🔊 RINGER SET TO 100% VOLUME OVERRIDE ACTIVE'
            : '🔔 PHONE RINGING NORMALLY (ANTI-SPAM IN EFFECT)'}
        </Text>

        {/* Action Controls */}
        <View style={styles.buttonRow}>
          <TouchableOpacity 
            style={[styles.actionButton, { backgroundColor: '#4CAF50' }]} 
            onPress={() => {
              Alert.alert('Call Connected', 'You have accepted this delivery call.');
              navigation.goBack();
            }}
          >
            <Text style={styles.actionButtonText}>✓ ANSWER</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.actionButton, { backgroundColor: '#F44336' }]} 
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.actionButtonText}>✕ DECLINE</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

import { Alert } from 'react-native';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0B0F19',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 30,
  },
  pulsingGlow: {
    position: 'absolute',
    width: 250,
    height: 250,
    borderRadius: 125,
    borderWidth: 4,
    backgroundColor: 'transparent',
  },
  alertCard: {
    backgroundColor: '#161E31',
    borderRadius: 36,
    borderWidth: 2.5,
    padding: 32,
    alignItems: 'center',
    width: '100%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 10,
  },
  alertIcon: {
    fontSize: 72,
    marginBottom: 20,
  },
  alertTitle: {
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: 1.5,
    textAlign: 'center',
  },
  alertSubtitle: {
    fontSize: 12,
    color: '#8E9AA8',
    marginTop: 8,
    textAlign: 'center',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  phoneNumber: {
    fontSize: 32,
    color: '#FFFFFF',
    fontWeight: 'bold',
    marginVertical: 40,
    letterSpacing: 1,
    fontFamily: 'monospace',
  },
  warningMessage: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: 'bold',
    textAlign: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 12,
    marginBottom: 35,
    letterSpacing: 0.5,
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
  },
  actionButton: {
    flex: 0.47,
    paddingVertical: 16,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 14,
    letterSpacing: 1,
  },
});
