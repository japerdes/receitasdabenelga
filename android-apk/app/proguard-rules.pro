# Keep WebView JavaScript bridge methods intact under R8
-keepattributes JavascriptInterface
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
-keep class com.receitasdabenelga.app.MainActivity$BenelgaNativeBridge { *; }

# Keep AndroidX Credential Manager & Google Identity classes
-if class androidx.credentials.CredentialManager
-keep class androidx.credentials.playservices.** { *; }
-keep class com.google.android.libraries.identity.googleid.** { *; }

# Keep Google Play Services Auth fallback classes
-keep class com.google.android.gms.auth.api.signin.** { *; }
-keep class com.google.android.gms.common.api.ApiException { *; }

# Keep WebViewClient/WebChromeClient signatures safe
-keepclassmembers class * extends android.webkit.WebViewClient { *; }
-keepclassmembers class * extends android.webkit.WebChromeClient { *; }
