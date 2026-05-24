package com.truebite.app

import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import android.util.Log
import java.util.regex.Pattern

class TrueBiteNotificationListenerService : NotificationListenerService() {
    companion object {
        private const val TAG = "TrueBiteNotifService"
    }

    // Regex compilation for high performance scanning
    private val instantKeywords = Pattern.compile(
        "\\b(arriving|arrived|mins|minutes|reaching|driver|delivery partner|valet|rider)\\b",
        Pattern.CASE_INSENSITIVE
    )

    private val parcelKeywords = Pattern.compile(
        "\\b(out for delivery|dispatched|delivered today|by 9\\s*pm|parcel|package|shipment|courier|delivery boy)\\b",
        Pattern.CASE_INSENSITIVE
    )

    private val generalDeliveryKeywords = Pattern.compile(
        "\\b(delivery|deliver|order|food|grocery|amazon|flipkart|swiggy|zomato|blinkit|zepto|dunzo|bigbasket|fedex|dhl|blue\\s*dart)\\b",
        Pattern.CASE_INSENSITIVE
    )

    override fun onListenerConnected() {
        super.onListenerConnected()
        Log.i(TAG, "Notification Listener Service Connected")
    }

    override fun onNotificationPosted(sbn: StatusBarNotification) {
        super.onNotificationPosted(sbn)

        val packageName = sbn.packageName
        if (packageName == applicationContext.packageName) {
            // Ignore notifications from our own app
            return
        }

        val extras = sbn.notification.extras
        val title = extras.getString("android.title", "")
        val text = extras.getCharSequence("android.text", "").toString()
        val combinedText = "$title $text".lowercase()

        // Extract application friendly display name
        val appName = try {
            val pm = packageManager
            val ai = pm.getApplicationInfo(packageName, 0)
            pm.getApplicationLabel(ai).toString()
        } catch (e: Exception) {
            packageName.split(".").lastOrNull() ?: "Unknown App"
        }

        Log.d(TAG, "New notification from $appName: Title: $title, Text: $text")

        // 1. Scan for delivery context
        val containsDeliveryContext = generalDeliveryKeywords.matcher(combinedText).find() ||
                packageName.contains("swiggy") ||
                packageName.contains("zomato") ||
                packageName.contains("blinkit") ||
                packageName.contains("zepto") ||
                packageName.contains("amazon") ||
                packageName.contains("flipkart") ||
                packageName.contains("dunzo")

        if (!containsDeliveryContext) {
            return
        }

        // 2. Decide Branch (Instant vs Parcel)
        if (instantKeywords.matcher(combinedText).find()) {
            Log.i(TAG, ">>> MATCHED INSTANT WINDOW TOKEN for app: $appName")
            DeliveryWindowManager.startInstantWindow(appName)
            
            // Broadcast event if React Native is running
            EventHelper.sendEvent(applicationContext, "DeliveryWindowTriggered", mapOf(
                "windowType" to "instant",
                "appName" to appName,
                "text" to text
            ))
        } else if (parcelKeywords.matcher(combinedText).find()) {
            Log.i(TAG, ">>> MATCHED PARCEL WINDOW TOKEN for app: $appName")
            DeliveryWindowManager.startParcelWindow(appName)

            // Broadcast event if React Native is running
            EventHelper.sendEvent(applicationContext, "DeliveryWindowTriggered", mapOf(
                "windowType" to "parcel",
                "appName" to appName,
                "text" to text
            ))
        }
    }
}
