/**
 * TrueBite — Dual Mode Service
 * 
 * Interfaces directly with the bridged native AudioManagerModule
 * and sets up JS listeners for background OS hooks.
 */

import { NativeModules, NativeEventEmitter } from 'react-native';

const { AudioManagerModule } = NativeModules;
const eventEmitter = new NativeEventEmitter(AudioManagerModule);

class DualModeService {
  /**
   * Check if Do Not Disturb (DND) bypass permission is granted.
   */
  async checkDndPermission() {
    try {
      return await AudioManagerModule.checkNotificationPolicyPermission();
    } catch (e) {
      console.error('[TrueBite DualModeService] DND check error:', e);
      return false;
    }
  }

  /**
   * Request Do Not Disturb (DND) bypass permission from Settings.
   */
  requestDndPermission() {
    AudioManagerModule.requestNotificationPolicyPermission();
  }

  /**
   * Check if system WRITE_SETTINGS permission is granted.
   */
  async checkWriteSettingsPermission() {
    try {
      return await AudioManagerModule.checkWriteSettingsPermission();
    } catch (e) {
      console.error('[TrueBite DualModeService] WriteSettings check error:', e);
      return false;
    }
  }

  /**
   * Request system WRITE_SETTINGS permission from Settings.
   */
  requestWriteSettingsPermission() {
    AudioManagerModule.requestWriteSettingsPermission();
  }

  /**
   * Check if passive Notification Listener permission is granted.
   */
  async checkNotificationPermission() {
    try {
      return await AudioManagerModule.isNotificationListenerEnabled();
    } catch (e) {
      console.error('[TrueBite DualModeService] Notification check error:', e);
      return false;
    }
  }

  /**
   * Request passive Notification Listener permission from Settings.
   */
  requestNotificationPermission() {
    AudioManagerModule.requestNotificationListenerPermission();
  }

  /**
   * Check if all required background operational permissions are granted.
   */
  async getPermissionsStatus() {
    const dnd = await this.checkDndPermission();
    const writeSettings = await this.checkWriteSettingsPermission();
    const notification = await this.checkNotificationPermission();

    return {
      dnd,
      writeSettings,
      notification,
      allGranted: dnd && writeSettings && notification
    };
  }

  /**
   * Force Max Volume (Utility method to test/trigger max volume override manually)
   */
  async testMaxVolume() {
    try {
      const result = await AudioManagerModule.forceMaxVolume();
      console.log('[TrueBite DualModeService] Volume overridden to max:', result);
      return result;
    } catch (e) {
      console.error('[TrueBite DualModeService] Volume override failed:', e);
      throw e;
    }
  }

  /**
   * Restore volume to original state
   */
  async restoreVolume(originalRingerMode, originalVolume) {
    try {
      await AudioManagerModule.restoreVolume(originalRingerMode, originalVolume);
      console.log('[TrueBite DualModeService] Volume settings restored.');
      return true;
    } catch (e) {
      console.error('[TrueBite DualModeService] Volume restore failed:', e);
      return false;
    }
  }

  /**
   * Register listener for Delivery Window Triggered events.
   * @param {Function} callback Handler receives { windowType, appName, text }
   * @returns {Object} Subscription object (call .remove() to unsubscribe)
   */
  onDeliveryWindowTriggered(callback) {
    return eventEmitter.addListener('DeliveryWindowTriggered', callback);
  }

  /**
   * Register listener for when a Call Log is successfully saved to SQLite in background.
   * @param {Function} callback Handler receives { phoneNumber, triggerApp, status, windowType }
   * @returns {Object} Subscription object
   */
  onCallLogSaved(callback) {
    return eventEmitter.addListener('CallLogSaved', callback);
  }
}

export default new DualModeService();
