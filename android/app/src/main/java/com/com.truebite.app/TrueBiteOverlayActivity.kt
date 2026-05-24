package com.truebite.app

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.os.Bundle
import android.view.Gravity
import android.view.View
import android.view.WindowManager
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView

class TrueBiteOverlayActivity : Activity() {

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        // Configure window flags to display over lock screen and wake device up
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
            setShowWhenLocked(true)
            setTurnScreenOn(true)
        } else {
            @Suppress("DEPRECATION")
            window.addFlags(
                WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or
                WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON or
                WindowManager.LayoutParams.FLAG_DISMISS_KEYGUARD
            )
        }
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)

        // Make window status bar and navigation transparent
        window.decorView.systemUiVisibility = (
            View.SYSTEM_UI_FLAG_LAYOUT_STABLE or
            View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN or
            View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
        )
        window.statusBarColor = Color.TRANSPARENT
        window.navigationBarColor = Color.TRANSPARENT

        // Extract intent extras
        val phoneNumber = intent.getStringExtra("phone_number") ?: "Unknown Number"
        val windowType = intent.getStringExtra("window_type") ?: "instant"
        val triggerApp = intent.getStringExtra("trigger_app") ?: "Swiggy"

        // Build premium high-contrast layout programmatically
        val rootLayout = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setBackgroundColor(Color.parseColor("#0B0F19")) // Sleek deep slate dark mode background
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.MATCH_PARENT
            )
            setPadding(60, 60, 60, 60)
        }

        // Inner Card container with Glassmorphism-style borders
        val cardLayout = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setPadding(80, 80, 80, 80)
            
            val drawable = GradientDrawable().apply {
                setColor(Color.parseColor("#161E31")) // Slightly lighter card color
                cornerRadius = 48f
                setStroke(4, Color.parseColor(if (windowType == "instant") "#FF4F38" else "#2196F3")) // Red/Orange for Instant, Blue for Parcel
            }
            background = drawable

            val params = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            )
            layoutParams = params
        }

        // Header Alert Icon/Label
        val headerIcon = TextView(this).apply {
            text = "⚠️"
            textSize = 54f
            gravity = Gravity.CENTER
        }

        val headerText = TextView(this).apply {
            text = if (windowType == "instant") "PROBABLE DELIVERY CALL" else "PROBABLE PARCEL DELIVERY"
            textSize = 22f
            typeface = Typeface.create("sans-serif-black", Typeface.BOLD)
            setTextColor(Color.parseColor(if (windowType == "instant") "#FF4F38" else "#2196F3"))
            gravity = Gravity.CENTER
            setPadding(0, 20, 0, 10)
        }

        val subtitleText = TextView(this).apply {
            text = "Triggered by delivery alert from $triggerApp"
            textSize = 14f
            typeface = Typeface.create("sans-serif-medium", Typeface.NORMAL)
            setTextColor(Color.parseColor("#8E9AA8"))
            gravity = Gravity.CENTER
            setPadding(0, 0, 0, 60)
        }

        // Big, beautifully styled Caller Number
        val numberText = TextView(this).apply {
            text = phoneNumber
            textSize = 36f
            typeface = Typeface.create("sans-serif-condensed", Typeface.BOLD)
            setTextColor(Color.WHITE)
            gravity = Gravity.CENTER
            setPadding(0, 0, 0, 80)
        }

        // Close Overlay Button
        val closeButton = Button(this).apply {
            text = "DISMISS"
            textSize = 16f
            typeface = Typeface.create("sans-serif", Typeface.BOLD)
            setTextColor(Color.WHITE)
            
            val btnDrawable = GradientDrawable().apply {
                setColor(Color.parseColor("#263554"))
                cornerRadius = 24f
            }
            background = btnDrawable

            setPadding(60, 30, 60, 30)
            setOnClickListener {
                finish()
            }
        }

        // Add views sequentially to the card
        cardLayout.addView(headerIcon)
        cardLayout.addView(headerText)
        cardLayout.addView(subtitleText)
        cardLayout.addView(numberText)
        cardLayout.addView(closeButton)

        // Add card to root
        rootLayout.addView(cardLayout)
        setContentView(rootLayout)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        if (intent.action == "CLOSE_OVERLAY") {
            finish()
        }
    }
}
