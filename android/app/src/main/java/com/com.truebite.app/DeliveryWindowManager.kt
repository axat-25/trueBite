package com.truebite.app

import android.content.Context
import android.util.Log
import java.util.Calendar

object DeliveryWindowManager {
    private const val TAG = "DeliveryWindowManager"

    private var instantWindowExpiry: Long = 0
    private var instantTriggerApp: String? = null

    private var parcelWindowActive: Boolean = false
    private var parcelTriggerApp: String? = null

    @Synchronized
    fun startInstantWindow(appName: String) {
        instantWindowExpiry = System.currentTimeMillis() + (30 * 60 * 1000) // 30 minutes
        instantTriggerApp = appName
        Log.d(TAG, "Instant Window started by $appName. Expires at: $instantWindowExpiry")
    }

    @Synchronized
    fun startParcelWindow(appName: String) {
        parcelWindowActive = true
        parcelTriggerApp = appName
        Log.d(TAG, "Parcel Window started by $appName. Active until 9 PM today.")
    }

    @Synchronized
    fun isInstantWindowActive(): Boolean {
        val active = System.currentTimeMillis() < instantWindowExpiry
        if (!active && instantTriggerApp != null) {
            // Clean up if expired
            instantTriggerApp = null
            instantWindowExpiry = 0
        }
        return active
    }

    @Synchronized
    fun isParcelWindowActive(): Boolean {
        if (!parcelWindowActive) return false

        // Check if current time is past 9 PM today
        val now = Calendar.getInstance()
        val expiryTime = Calendar.getInstance().apply {
            set(Calendar.HOUR_OF_DAY, 21)
            set(Calendar.MINUTE, 0)
            set(Calendar.SECOND, 0)
            set(Calendar.MILLISECOND, 0)
        }

        if (now.after(expiryTime)) {
            // Past 9 PM, automatically expire the parcel window
            parcelWindowActive = false
            parcelTriggerApp = null
            Log.d(TAG, "Parcel Window expired automatically after 9 PM.")
        }

        return parcelWindowActive
    }

    @Synchronized
    fun getActiveTriggerApp(): String? {
        return when {
            isInstantWindowActive() -> instantTriggerApp
            isParcelWindowActive() -> parcelTriggerApp
            else -> null
        }
    }

    @Synchronized
    fun getActiveWindowType(): String? {
        return when {
            isInstantWindowActive() -> "instant"
            isParcelWindowActive() -> "parcel"
            else -> null
        }
    }

    @Synchronized
    fun terminateInstantWindow() {
        instantWindowExpiry = 0
        instantTriggerApp = null
        Log.d(TAG, "Instant Window terminated manually.")
    }

    @Synchronized
    fun terminateParcelWindow() {
        parcelWindowActive = false
        parcelTriggerApp = null
        Log.d(TAG, "Parcel Window terminated manually.")
    }
}
