-keepclassmembers class app.repboard.Bridge { @android.webkit.JavascriptInterface <methods>; }
-keep class app.repboard.CastOptions { *; }
-dontwarn org.slf4j.**
# Garmin's ANT+ services exchange these classes by name.
-keep class com.dsi.ant.** { *; }
-dontwarn com.garmin.fit.**
-dontwarn com.dsi.ant.**
