# Add project specific ProGuard rules here.
# You can control the set of applied configuration files using the
# proguardFiles setting in build.gradle.
#
# For more details, see
#   http://developer.android.com/guide/developing/tools/proguard.html

# If your project uses WebView with JS, uncomment the following
# and specify the fully qualified class name to the JavaScript interface
# class:
#-keepclassmembers class fqcn.of.javascript.interface.for.webview {
#   public *;
#}

# Tauri loads this plugin and its commands via JNI and reflection.
-keep class com.divine.soundwave.AudioDownloadPlugin {
    public <init>(android.app.Activity);
    @app.tauri.annotation.Command public void *(app.tauri.plugin.Invoke);
    @app.tauri.annotation.PermissionCallback public void *(app.tauri.plugin.Invoke);
}
-keep class com.divine.soundwave.PlaybackPlugin {
    public <init>(android.app.Activity);
    @app.tauri.annotation.Command public void *(app.tauri.plugin.Invoke);
}

# Commons Compress checks that ZIP extra field implementations are concrete and
# constructs them reflectively when the downloader unpacks its bundled runtime.
-keep,allowobfuscation class org.apache.commons.compress.archivers.zip.** implements org.apache.commons.compress.archivers.zip.ZipExtraField {
    public <init>();
}

# Uncomment this to preserve the line number information for
# debugging stack traces.
#-keepattributes SourceFile,LineNumberTable

# If you keep the line number information, uncomment this to
# hide the original source file name.
#-renamesourcefileattribute SourceFile
