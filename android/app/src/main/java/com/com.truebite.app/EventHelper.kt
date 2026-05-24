package com.truebite.app

import android.content.Context
import android.util.Log
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.ReactContext
import com.facebook.react.bridge.WritableMap
import com.facebook.react.modules.core.DeviceEventManagerModule

object EventHelper {
    private const val TAG = "EventHelper"
    private var activeReactContext: ReactContext? = null

    fun setReactContext(reactContext: ReactContext?) {
        activeReactContext = reactContext
        Log.d(TAG, "React context registered: ${reactContext != null}")
    }

    fun sendEvent(context: Context, eventName: String, params: Map<String, Any?>) {
        val reactContext = activeReactContext
        if (reactContext == null) {
            Log.d(TAG, "React Native context not active. Cannot send event: $eventName")
            return
        }

        try {
            if (reactContext.hasActiveCatalystInstance()) {
                val writableMap = Arguments.createMap()
                for ((key, value) in params) {
                    when (value) {
                        is String -> writableMap.putString(key, value)
                        is Boolean -> writableMap.putBoolean(key, value)
                        is Int -> writableMap.putInt(key, value)
                        is Double -> writableMap.putDouble(key, value)
                        null -> writableMap.putNull(key)
                        else -> writableMap.putString(key, value.toString())
                    }
                }
                
                reactContext
                    .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
                    .emit(eventName, writableMap)
                Log.d(TAG, "Emitted event '$eventName' to React Native.")
            } else {
                Log.d(TAG, "Catalyst instance not active. Skipping event emission.")
            }
        } catch (e: Exception) {
            Log.e(TAG, "Error emitting event: $eventName", e)
        }
    }
}
