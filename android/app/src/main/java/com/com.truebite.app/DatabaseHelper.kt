package com.truebite.app

import android.content.ContentValues
import android.content.Context
import android.database.sqlite.SQLiteDatabase
import android.util.Log
import java.io.File
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.TimeZone

object DatabaseHelper {
    private const val TAG = "DatabaseHelper"
    private const val DB_NAME = "TrueBite.db"

    fun logCall(
        context: Context,
        phoneNumber: String,
        triggerApp: String,
        status: String,
        windowType: String
    ) {
        try {
            val dbDir = File(context.filesDir.parentFile, "databases")
            if (!dbDir.exists()) {
                dbDir.mkdirs()
            }
            val dbFile = File(dbDir, DB_NAME)
            
            val db = SQLiteDatabase.openOrCreateDatabase(dbFile, null)
            
            // Ensure table exists (safeguard)
            db.execSQL("""
                CREATE TABLE IF NOT EXISTS CallLogs (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    phone_number TEXT NOT NULL,
                    timestamp TEXT NOT NULL,
                    trigger_app_name TEXT NOT NULL,
                    call_status TEXT NOT NULL,
                    window_type TEXT NOT NULL
                );
            """.trimIndent())

            // Format current timestamp in ISO 8601 UTC format (or local format consistent with schema.js)
            val sdf = SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", Locale.US)
            sdf.timeZone = TimeZone.getTimeZone("UTC")
            val isoTimestamp = sdf.format(Date())

            val values = ContentValues().apply {
                put("phone_number", phoneNumber)
                put("timestamp", isoTimestamp)
                put("trigger_app_name", triggerApp)
                put("call_status", status)
                put("window_type", windowType)
            }

            val rowId = db.insert("CallLogs", null, values)
            db.close()
            
            Log.d(TAG, "Successfully logged call to SQLite. Row ID: $rowId, Status: $status, Window: $windowType")
        } catch (e: Exception) {
            Log.e(TAG, "Failed to write call log to SQLite database", e)
        }
    }
}
