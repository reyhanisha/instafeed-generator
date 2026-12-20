# Add project specific ProGuard rules here.
# You can control the set of applied configuration files using the
# proguardFiles setting in build.gradle.
#
# For more details, see
#   http://developer.android.com/guide/developing/tools/proguard.html

# Keep Capacitor bridge classes & plugin methods intact under release R8/ProGuard minification
-keep class com.getcapacitor.** { *; }
-keep class com.igmemory.studio.** { *; }
-keepclassmembers class * {
    @com.getcapacitor.PluginMethod <methods>;
}

# Uncomment this to preserve the line number information for
# debugging stack traces.
#-keepattributes SourceFile,LineNumberTable

# If you keep the line number information, uncomment this to
# hide the original source file name.
#-renamesourcefileattribute SourceFile
