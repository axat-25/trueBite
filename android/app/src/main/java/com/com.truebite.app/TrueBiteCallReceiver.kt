package com.truebite.app

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.database.Cursor
import android.media.AudioManager
import android.net.Uri
import android.provider.ContactsContract
import android.telephony.TelephonyManager
import android.util.Log

class TrueBiteCallReceiver : BroadcastReceiver() {
    companion object {
        private const val TAG = "TrueBiteCallReceiver"
        
        // Static state variables to track call flow
        private var lastState = TelephonyManager.EXTRA_STATE_IDLE
        private var isIncoming = false
        private var incomingNumber: String? = null
        private var ringingStartTime: Long = 0
        
        // Audio state to restore
        private var originalRingerMode: Int = -1
        private var originalVolume: Int = -1
        
        // Active window properties captured at ringing start
        private var activeWindowType: String? = null
        private var activeTriggerApp: String? = null
    }

    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action != TelephonyManager.ACTION_PHONE_STATE_CHANGED) return

        val stateStr = intent.getStringExtra(TelephonyManager.EXTRA_STATE) ?: return
        val number = intent.getStringExtra(TelephonyManager.EXTRA_INCOMING_NUMBER)
        
        Log.d(TAG, "Phone state changed: $stateStr, Number: $number")

        // Track state transitions
        if (stateStr == TelephonyManager.EXTRA_STATE_RINGING) {
            isIncoming = true
            ringingStartTime = System.currentTimeMillis()
            incomingNumber = number ?: "Unknown Number"

            // 1. Check if caller is in contacts
            val inContacts = incomingNumber?.let { isNumberInContacts(context, it) } ?: false
            Log.d(TAG, "Caller unknown: ${!inContacts}")

            if (!inContacts) {
                // 2. Check if a delivery window is active
                val hasInstant = DeliveryWindowManager.isInstantWindowActive()
                val hasParcel = DeliveryWindowManager.isParcelWindowActive()

                if (hasInstant || hasParcel) {
                    activeWindowType = DeliveryWindowManager.getActiveWindowType()
                    activeTriggerApp = DeliveryWindowManager.getActiveTriggerApp() ?: "Delivery App"
                    
                    Log.i(TAG, "!!! INTERCEPTED PROBABLE DELIVERY CALL !!! Type: $activeWindowType, App: $activeTriggerApp")

                    // 3. If Instant Window: Override silent profile & maximize ringtone volume
                    if (activeWindowType == "instant") {
                        try {
                            val audioManager = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager
                            originalRingerMode = audioManager.ringerMode
                            originalVolume = audioManager.getStreamVolume(AudioManager.STREAM_RING)

                            Log.d(TAG, "Original Ringer Mode: $originalRingerMode, Volume: $originalVolume")

                            // Force normal mode to bypass silent/vibrate
                            audioManager.ringerMode = AudioManager.RINGER_MODE_NORMAL
                            
                            // Maximize volume
                            val maxVol = audioManager.getStreamMaxVolume(AudioManager.STREAM_RING)
                            audioManager.setStreamVolume(AudioManager.STREAM_RING, maxVol, AudioManager.FLAG_PLAY_SOUND)
                            Log.i(TAG, "Ringtone volume forced to maximum: $maxVol")
                        } catch (e: Exception) {
                            Log.e(TAG, "Error overriding audio settings", e)
                        }
                    }

                    // 4. Launch full-screen high-contrast overlay
                    launchOverlayActivity(context, incomingNumber ?: "Unknown", activeWindowType ?: "instant", activeTriggerApp ?: "Delivery")
                }
            }
        } 
        
        else if (stateStr == TelephonyManager.EXTRA_STATE_OFFHOOK) {
            // Call answered
            if (lastState == TelephonyManager.EXTRA_STATE_RINGING) {
                isIncoming = true
                Log.d(TAG, "Call answered.")
            }
        } 
        
        else if (stateStr == TelephonyManager.EXTRA_STATE_IDLE) {
            // Call ended (Missed, Rejected, or Completed)
            if (isIncoming) {
                val callDuration = System.currentTimeMillis() - ringingStartTime
                
                // Determine status
                val status = when {
                    lastState == TelephonyManager.EXTRA_STATE_OFFHOOK -> "Accepted"
                    callDuration < 5000 -> "Rejected" // Very short ring before ending usually implies user declined it
                    else -> "Missed"
                }

                Log.i(TAG, "Call finished. Outcome: $status, Duration: ${callDuration}ms")

                // Write to SQLite directly if a delivery window was active
                if (activeWindowType != null && incomingNumber != null) {
                    DatabaseHelper.logCall(
                        context,
                        incomingNumber!!,
                        activeTriggerApp ?: "Delivery",
                        status,
                        activeWindowType!!
                    )

                    // Terminate the active window if it was Instant
                    if (activeWindowType == "instant") {
                        DeliveryWindowManager.terminateInstantWindow()
                    }

                    // Notify React Native dashboard
                    EventHelper.sendEvent(context, "CallLogSaved", mapOf(
                        "phoneNumber" to incomingNumber,
                        "triggerApp" to activeTriggerApp,
                        "status" to status,
                        "windowType" to activeWindowType
                    ))
                }

                // Restore original audio settings if overridden
                if (activeWindowType == "instant" && originalRingerMode != -1) {
                    try {
                        val audioManager = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager
                        audioManager.ringerMode = originalRingerMode
                        audioManager.setStreamVolume(AudioManager.STREAM_RING, originalVolume, 0)
                        Log.i(TAG, "Restored original audio settings: Mode $originalRingerMode, Volume $originalVolume")
                    } catch (e: Exception) {
                        Log.e(TAG, "Error restoring audio settings", e)
                    }
                }

                // Close overlay if open
                val closeIntent = Intent(context, TrueBiteOverlayActivity::class.java).apply {
                    action = "CLOSE_OVERLAY"
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                context.startActivity(closeIntent)

                // Reset variables
                isIncoming = false
                incomingNumber = null
                activeWindowType = null
                activeTriggerApp = null
                originalRingerMode = -1
                originalVolume = -1
            }
        }
        
        lastState = stateStr
    }

    private fun isNumberInContacts(context: Context, phoneNumber: String): Boolean {
        try {
            val uri = Uri.withAppendedPath(
                ContactsContract.PhoneLookup.CONTENT_FILTER_URI,
                Uri.encode(phoneNumber)
            )
            val projection = arrayOf(ContactsContract.PhoneLookup.DISPLAY_NAME)
            val cursor: Cursor? = context.contentResolver.query(uri, projection, null, null, null)
            cursor?.use {
                if (it.moveToFirst()) {
                    Log.d(TAG, "Number matched contact: ${it.getString(0)}")
                    return true
                }
            }
        } catch (e: Exception) {
            Log.e(TAG, "Error querying contacts Provider", e)
        }
        return false
    }

    private fun launchOverlayActivity(context: Context, number: String, windowType: String, appName: String) {
        val overlayIntent = Intent(context, TrueBiteOverlayActivity::class.java).apply {
            putExtra("phone_number", number)
            putExtra("window_type", windowType)
            putExtra("trigger_app", appName)
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP)
        }
        context.startActivity(overlayIntent)
    }
}
