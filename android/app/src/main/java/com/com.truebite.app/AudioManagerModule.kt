package com.truebite.app

import android.app.NotificationManager
import android.content.Context
import android.content.Intent
import android.media.AudioManager
import android.net.Uri
import android.os.Build
import android.provider.Settings
import android.util.Log
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

class AudioManagerModule(reactContext: ReactApplicationContext) : ReactContextBaseJavaModule(reactContext) {

    private val TAG = "AudioManagerModule"

    init {
        // Register React context with EventHelper to allow background notifications
        EventHelper.setReactContext(reactContext)
    }

    override fun getName(): String {
        return "AudioManagerModule"
    }

    @ReactMethod
    fun checkNotificationPolicyPermission(promise: Promise) {
        try {
            val notificationManager = reactApplicationContext.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                promise.resolve(notificationManager.isNotificationPolicyAccessGranted)
            } else {
                promise.resolve(true)
            }
        } catch (e: Exception) {
            promise.reject("ERROR", e.message)
        }
    }

    @ReactMethod
    fun requestNotificationPolicyPermission() {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                val intent = Intent(Settings.ACTION_NOTIFICATION_POLICY_ACCESS_SETTINGS).apply {
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                reactApplicationContext.startActivity(intent)
            }
        } catch (e: Exception) {
            Log.e(TAG, "Failed to request notification policy settings", e)
        }
    }

    @ReactMethod
    fun checkWriteSettingsPermission(promise: Promise) {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                promise.resolve(Settings.System.canWrite(reactApplicationContext))
            } else {
                promise.resolve(true)
            }
        } catch (e: Exception) {
            promise.reject("ERROR", e.message)
        }
    }

    @ReactMethod
    fun requestWriteSettingsPermission() {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                val intent = Intent(Settings.ACTION_MANAGE_WRITE_SETTINGS).apply {
                    data = Uri.parse("package:" + reactApplicationContext.packageName)
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                reactApplicationContext.startActivity(intent)
            }
        } catch (e: Exception) {
            Log.e(TAG, "Failed to request write settings", e)
        }
    }

    @ReactMethod
    fun isNotificationListenerEnabled(promise: Promise) {
        try {
            val cn = reactApplicationContext.packageName + "/" + TrueBiteNotificationListenerService::class.java.name
            val flat = Settings.Secure.getString(reactApplicationContext.contentResolver, "enabled_notification_listeners")
            val enabled = flat != null && flat.contains(cn)
            promise.resolve(enabled)
        } catch (e: Exception) {
            promise.reject("ERROR", e.message)
        }
    }

    @ReactMethod
    fun requestNotificationListenerPermission() {
        try {
            val intent = Intent("android.settings.ACTION_NOTIFICATION_LISTENER_SETTINGS").apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            reactApplicationContext.startActivity(intent)
        } catch (e: Exception) {
            Log.e(TAG, "Failed to request notification listener settings", e)
        }
    }

    @ReactMethod
    fun forceMaxVolume(promise: Promise) {
        try {
            val audioManager = reactApplicationContext.getSystemService(Context.AUDIO_SERVICE) as AudioManager
            val originalMode = audioManager.ringerMode
            val originalVol = audioManager.getStreamVolume(AudioManager.STREAM_RING)

            // Force normal ring mode
            audioManager.ringerMode = AudioManager.RINGER_MODE_NORMAL
            
            // Set ring stream to max volume
            val maxVol = audioManager.getStreamMaxVolume(AudioManager.STREAM_RING)
            audioManager.setStreamVolume(AudioManager.STREAM_RING, maxVol, AudioManager.FLAG_PLAY_SOUND)

            val result = Arguments.createMap().apply {
                putInt("originalRingerMode", originalMode)
                putInt("originalVolume", originalVol)
                putInt("forcedVolume", maxVol)
            }
            promise.resolve(result)
        } catch (e: Exception) {
            promise.reject("VOLUME_ERROR", e.message)
        }
    }

    @ReactMethod
    fun restoreVolume(originalRingerMode: Int, originalVolume: Int, promise: Promise) {
        try {
            val audioManager = reactApplicationContext.getSystemService(Context.AUDIO_SERVICE) as AudioManager
            audioManager.ringerMode = originalRingerMode
            audioManager.setStreamVolume(AudioManager.STREAM_RING, originalVolume, 0)
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("RESTORE_ERROR", e.message)
        }
    }
}
