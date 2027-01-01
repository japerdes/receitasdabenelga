package com.receitasdabenelga.app

import android.annotation.SuppressLint
import android.app.Activity
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.net.ConnectivityManager
import android.net.Network
import android.net.NetworkCapabilities
import android.net.Uri
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.print.PrintAttributes
import android.print.PrintManager
import android.provider.MediaStore
import android.speech.tts.TextToSpeech
import android.view.Gravity
import android.view.View
import android.view.WindowManager
import android.webkit.CookieManager
import android.webkit.JavascriptInterface
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Button
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.TextView
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.activity.SystemBarStyle
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.content.FileProvider
import androidx.core.graphics.Insets
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import androidx.credentials.ClearCredentialStateRequest
import androidx.credentials.CredentialManager
import androidx.credentials.CustomCredential
import androidx.credentials.GetCredentialRequest
import androidx.credentials.exceptions.GetCredentialCancellationException
import androidx.credentials.exceptions.GetCredentialException
import androidx.lifecycle.lifecycleScope
import com.google.android.gms.auth.api.signin.GoogleSignIn
import com.google.android.gms.auth.api.signin.GoogleSignInClient
import com.google.android.gms.auth.api.signin.GoogleSignInOptions
import com.google.android.gms.common.api.ApiException
import com.google.android.libraries.identity.googleid.GetGoogleIdOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential
import kotlinx.coroutines.launch
import org.json.JSONObject
import java.io.File
import java.util.Locale

class MainActivity : ComponentActivity(), TextToSpeech.OnInitListener {

    private lateinit var webView: WebView
    private lateinit var offlineView: LinearLayout
    private lateinit var progressBar: ProgressBar
    private lateinit var credentialManager: CredentialManager

    @Suppress("DEPRECATION")
    private lateinit var googleSignInClient: GoogleSignInClient

    private var filePathCallback: ValueCallback<Array<Uri>>? = null
    private var cameraPhotoUri: Uri? = null

    private var tts: TextToSpeech? = null
    private var ttsReady = false
    private var pendingSpeechText: String? = null

    private var splashReady = false
    private var webLoadError = false
    private val mainHandler = Handler(Looper.getMainLooper())
    private var connectivityManager: ConnectivityManager? = null
    private var networkCallback: ConnectivityManager.NetworkCallback? = null

    private val appStartUrl = "https://receitasdabenelga.com/#app"

    private val fileChooserLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) { result ->
        val callback = filePathCallback ?: return@registerForActivityResult
        filePathCallback = null
        val capturedUri = cameraPhotoUri
        cameraPhotoUri = null

        if (result.resultCode != Activity.RESULT_OK) {
            callback.onReceiveValue(null)
            return@registerForActivityResult
        }

        val data = result.data
        val clip = data?.clipData
        val uris = when {
            clip != null && clip.itemCount > 0 -> Array(clip.itemCount) { i -> clip.getItemAt(i).uri }
            data?.data != null -> arrayOf(data.data!!)
            capturedUri != null -> arrayOf(capturedUri)
            else -> null
        }
        callback.onReceiveValue(uris)
    }

    @Suppress("DEPRECATION")
    private val legacyGoogleSignInLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) { result ->
        try {
            val task = GoogleSignIn.getSignedInAccountFromIntent(result.data)
            val account = task.getResult(ApiException::class.java)
            val idToken = account?.idToken
            if (!idToken.isNullOrBlank()) {
                deliverGoogleResult(idToken, null)
            } else {
                deliverGoogleResult(null, "Não foi possível obter o token Google.")
            }
        } catch (e: ApiException) {
            if (e.statusCode == 12501) {
                deliverGoogleResult(null, "Início de sessão cancelado.")
            } else {
                deliverGoogleResult(null, "Erro Google (${e.statusCode}). Verifique a ligação.")
            }
        } catch (e: Exception) {
            deliverGoogleResult(null, e.message ?: "Erro ao iniciar sessão Google.")
        }
    }

    private fun deliverGoogleResult(token: String?, errorMsg: String?) {
        val tokJson = if (token != null) JSONObject.quote(token) else "null"
        val errJson = if (errorMsg != null) JSONObject.quote(errorMsg) else "null"
        val js = "window.__benelgaOnNativeGoogleIdToken && window.__benelgaOnNativeGoogleIdToken($tokJson, $errJson);"
        runOnUiThread {
            if (::webView.isInitialized) {
                webView.evaluateJavascript(js, null)
            }
        }
    }

    private fun isNetworkAvailable(): Boolean {
        val cm = connectivityManager ?: return true
        val network = cm.activeNetwork ?: return false
        val caps = cm.getNetworkCapabilities(network) ?: return false
        return caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
    }

    private fun createCameraIntent(): Intent? {
        return try {
            val captureDir = File(cacheDir, "camera_captures").apply { mkdirs() }
            val photoFile = File(captureDir, "receita_${System.currentTimeMillis()}.jpg")
            val uri = FileProvider.getUriForFile(
                this,
                "${packageName}.fileprovider",
                photoFile
            )
            cameraPhotoUri = uri
            Intent(MediaStore.ACTION_IMAGE_CAPTURE).apply {
                putExtra(MediaStore.EXTRA_OUTPUT, uri)
                addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION)
            }.takeIf { intent ->
                packageManager.queryIntentActivities(intent, PackageManager.MATCH_DEFAULT_ONLY).isNotEmpty()
            }
        } catch (_: Exception) {
            cameraPhotoUri = null
            null
        }
    }

    private fun startCredentialManagerSignIn() {
        val webClientId = getString(R.string.google_web_client_id)
        val googleIdOption = GetGoogleIdOption.Builder()
            .setServerClientId(webClientId)
            .setFilterByAuthorizedAccounts(false)
            .setAutoSelectEnabled(false)
            .build()

        val request = GetCredentialRequest.Builder()
            .addCredentialOption(googleIdOption)
            .build()

        lifecycleScope.launch {
            try {
                val result = credentialManager.getCredential(
                    context = this@MainActivity,
                    request = request
                )
                val credential = result.credential
                if (credential is CustomCredential &&
                    credential.type == GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL
                ) {
                    val googleToken = GoogleIdTokenCredential.createFrom(credential.data).idToken
                    if (googleToken.isNotBlank()) {
                        deliverGoogleResult(googleToken, null)
                        return@launch
                    }
                }
                launchLegacyGoogleSignIn()
            } catch (_: GetCredentialCancellationException) {
                deliverGoogleResult(null, "Início de sessão cancelado.")
            } catch (_: GetCredentialException) {
                // Automatic fallback for older/OEM Android phones without Credential Manager
                launchLegacyGoogleSignIn()
            } catch (_: Exception) {
                launchLegacyGoogleSignIn()
            }
        }
    }

    @Suppress("DEPRECATION")
    private fun launchLegacyGoogleSignIn() {
        runOnUiThread {
            try {
                legacyGoogleSignInLauncher.launch(googleSignInClient.signInIntent)
            } catch (e: Exception) {
                deliverGoogleResult(null, e.message ?: "Erro ao iniciar sessão Google.")
            }
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        val splashScreen = installSplashScreen()
        super.onCreate(savedInstanceState)

        // Keep splash visible briefly until initial render progress or 850ms timeout
        splashScreen.setKeepOnScreenCondition { !splashReady }
        mainHandler.postDelayed({ splashReady = true }, 850L)

        // Edge-to-Edge across Android 7–16 with dark icons on warm cream background
        val creamTransparent = Color.TRANSPARENT
        enableEdgeToEdge(
            statusBarStyle = SystemBarStyle.light(creamTransparent, creamTransparent),
            navigationBarStyle = SystemBarStyle.light(creamTransparent, creamTransparent)
        )

        connectivityManager = getSystemService(Context.CONNECTIVITY_SERVICE) as? ConnectivityManager
        credentialManager = CredentialManager.create(this)

        val webClientId = getString(R.string.google_web_client_id)
        @Suppress("DEPRECATION")
        val gso = GoogleSignInOptions.Builder(GoogleSignInOptions.DEFAULT_SIGN_IN)
            .requestIdToken(webClientId)
            .requestEmail()
            .requestProfile()
            .build()
        @Suppress("DEPRECATION")
        googleSignInClient = GoogleSignIn.getClient(this, gso)

        val root = FrameLayout(this).apply {
            setBackgroundColor(Color.parseColor("#FAF3EA"))
        }

        // Official Android WebView WindowInsets Zeroing: apply insets natively once, zero them for WebView
        ViewCompat.setOnApplyWindowInsetsListener(root) { v, windowInsets ->
            val barsAndCutout = windowInsets.getInsets(
                WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout()
            )
            val ime = windowInsets.getInsets(WindowInsetsCompat.Type.ime())
            v.setPadding(
                barsAndCutout.left,
                barsAndCutout.top,
                barsAndCutout.right,
                maxOf(barsAndCutout.bottom, ime.bottom)
            )
            WindowInsetsCompat.Builder(windowInsets)
                .setInsets(
                    WindowInsetsCompat.Type.systemBars() or
                        WindowInsetsCompat.Type.displayCutout() or
                        WindowInsetsCompat.Type.ime(),
                    Insets.NONE
                )
                .build()
        }

        progressBar = ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal).apply {
            max = 100
            progress = 0
            visibility = View.GONE
            progressTintList = android.content.res.ColorStateList.valueOf(Color.parseColor("#F06449"))
            progressBackgroundTintList = android.content.res.ColorStateList.valueOf(Color.TRANSPARENT)
        }

        webView = WebView(this).apply {
            setBackgroundColor(Color.parseColor("#FAF3EA"))
            overScrollMode = View.OVER_SCROLL_IF_CONTENT_SCROLLS
            isVerticalScrollBarEnabled = false
            isHorizontalScrollBarEnabled = false

            settings.apply {
                javaScriptEnabled = true
                domStorageEnabled = true
                useWideViewPort = true
                loadWithOverviewMode = true
                mediaPlaybackRequiresUserGesture = false
                allowFileAccess = true
                setSupportZoom(false)
                builtInZoomControls = false
                displayZoomControls = false
                textZoom = 100
                mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
                cacheMode = if (isNetworkAvailable()) {
                    WebSettings.LOAD_DEFAULT
                } else {
                    WebSettings.LOAD_CACHE_ELSE_NETWORK
                }
            }

            CookieManager.getInstance().setAcceptCookie(true)
            CookieManager.getInstance().setAcceptThirdPartyCookies(this, true)
            addJavascriptInterface(BenelgaNativeBridge(), "BenelgaNative")

            webChromeClient = object : WebChromeClient() {
                override fun onProgressChanged(view: WebView?, newProgress: Int) {
                    if (newProgress >= 35) {
                        splashReady = true
                    }
                    if (newProgress in 1..99) {
                        progressBar.visibility = View.VISIBLE
                        progressBar.progress = newProgress
                    } else {
                        progressBar.visibility = View.GONE
                    }
                }

                override fun onShowFileChooser(
                    view: WebView?,
                    callback: ValueCallback<Array<Uri>>?,
                    params: FileChooserParams?
                ): Boolean {
                    filePathCallback?.onReceiveValue(null)
                    filePathCallback = callback
                    cameraPhotoUri = null
                    return try {
                        val contentIntent = Intent(Intent.ACTION_GET_CONTENT).apply {
                            addCategory(Intent.CATEGORY_OPENABLE)
                            type = "image/*"
                            putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true)
                        }
                        val chooser = Intent.createChooser(contentIntent, "Escolher foto da receita")
                        createCameraIntent()?.let { camIntent ->
                            chooser.putExtra(Intent.EXTRA_INITIAL_INTENTS, arrayOf(camIntent))
                        }
                        fileChooserLauncher.launch(chooser)
                        true
                    } catch (_: Exception) {
                        filePathCallback = null
                        cameraPhotoUri = null
                        false
                    }
                }
            }

            webViewClient = object : WebViewClient() {
                override fun shouldOverrideUrlLoading(
                    view: WebView?,
                    request: WebResourceRequest?
                ): Boolean {
                    val uri = request?.url ?: return false
                    val host = uri.host?.lowercase() ?: ""
                    val scheme = uri.scheme?.lowercase() ?: ""
                    if (host == "receitasdabenelga.com" || host == "www.receitasdabenelga.com") {
                        return false
                    }
                    if (scheme in listOf("mailto", "tel", "whatsapp") ||
                        host.contains("wa.me") ||
                        host.contains("facebook.com") ||
                        host.contains("youtube.com") ||
                        host.contains("youtu.be") ||
                        host.contains("instagram.com")
                    ) {
                        try {
                            startActivity(Intent(Intent.ACTION_VIEW, uri))
                        } catch (_: Exception) {
                        }
                        return true
                    }
                    return false
                }

                override fun onReceivedError(
                    view: WebView?,
                    request: WebResourceRequest?,
                    error: WebResourceError?
                ) {
                    if (request?.isForMainFrame == true) {
                        webLoadError = true
                        splashReady = true
                        progressBar.visibility = View.GONE
                        offlineView.visibility = View.VISIBLE
                    }
                }

                override fun onPageFinished(view: WebView?, url: String?) {
                    splashReady = true
                    progressBar.visibility = View.GONE
                    if (!webLoadError) {
                        offlineView.visibility = View.GONE
                    }
                    webLoadError = false
                }
            }
        }

        offlineView = buildOfflineOverlay()

        root.addView(
            webView,
            FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
            )
        )
        val density = resources.displayMetrics.density
        root.addView(
            progressBar,
            FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                (3 * density).toInt()
            ).apply {
                gravity = Gravity.TOP
            }
        )
        root.addView(
            offlineView,
            FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
            )
        )
        setContentView(root)

        registerNetworkReconnectCallback()

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (offlineView.visibility == View.VISIBLE) {
                    finish()
                } else if (webView.canGoBack()) {
                    webView.goBack()
                } else {
                    finish()
                }
            }
        })

        webView.loadUrl(appStartUrl)
    }

    private fun registerNetworkReconnectCallback() {
        val cm = connectivityManager ?: return
        val callback = object : ConnectivityManager.NetworkCallback() {
            override fun onAvailable(network: Network) {
                runOnUiThread {
                    if (!::webView.isInitialized) return@runOnUiThread
                    webView.settings.cacheMode = WebSettings.LOAD_DEFAULT
                    if (offlineView.visibility == View.VISIBLE) {
                        webLoadError = false
                        offlineView.visibility = View.GONE
                        webView.reload()
                    }
                }
            }

            override fun onLost(network: Network) {
                runOnUiThread {
                    if (::webView.isInitialized && !isNetworkAvailable()) {
                        webView.settings.cacheMode = WebSettings.LOAD_CACHE_ELSE_NETWORK
                    }
                }
            }
        }
        try {
            cm.registerDefaultNetworkCallback(callback)
            networkCallback = callback
        } catch (_: Exception) {
        }
    }

    private fun buildOfflineOverlay(): LinearLayout {
        val density = resources.displayMetrics.density
        val padH = (28 * density).toInt()
        return LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            visibility = View.GONE
            setPadding(padH, padH, padH, padH)
            setBackgroundColor(Color.parseColor("#FAF3EA"))

            addView(TextView(this@MainActivity).apply {
                text = "Sem ligação à Internet"
                textSize = 22f
                setTextColor(Color.parseColor("#161514"))
                gravity = Gravity.CENTER
            })

            addView(TextView(this@MainActivity).apply {
                text = "Verifique o Wi-Fi ou dados móveis. Assim que a ligação voltar, a app recarrega automaticamente."
                textSize = 15f
                setTextColor(Color.parseColor("#5F5953"))
                gravity = Gravity.CENTER
                setPadding(0, (12 * density).toInt(), 0, (24 * density).toInt())
            })

            addView(Button(this@MainActivity).apply {
                text = "Tentar novamente"
                setBackgroundColor(Color.parseColor("#F06449"))
                setTextColor(Color.WHITE)
                setOnClickListener {
                    webLoadError = false
                    offlineView.visibility = View.GONE
                    webView.settings.cacheMode = if (isNetworkAvailable()) {
                        WebSettings.LOAD_DEFAULT
                    } else {
                        WebSettings.LOAD_CACHE_ELSE_NETWORK
                    }
                    webView.reload()
                }
            })
        }
    }

    override fun onInit(status: Int) {
        if (status == TextToSpeech.SUCCESS) {
            val engine = tts ?: return
            val ptPt = Locale("pt", "PT")
            val result = engine.setLanguage(ptPt)
            if (result == TextToSpeech.LANG_MISSING_DATA || result == TextToSpeech.LANG_NOT_SUPPORTED) {
                engine.setLanguage(Locale("pt", "BR"))
            }
            engine.setSpeechRate(0.96f)
            ttsReady = true
            pendingSpeechText?.let { text ->
                pendingSpeechText = null
                engine.speak(text, TextToSpeech.QUEUE_FLUSH, null, "benelga_step")
            }
        }
    }

    private fun speakTextInternal(text: String) {
        val clean = text.trim()
        if (clean.isEmpty()) return
        if (tts == null) {
            pendingSpeechText = clean
            tts = TextToSpeech(applicationContext, this)
            return
        }
        if (ttsReady) {
            tts?.speak(clean, TextToSpeech.QUEUE_FLUSH, null, "benelga_step")
        } else {
            pendingSpeechText = clean
        }
    }

    override fun onResume() {
        super.onResume()
        if (::webView.isInitialized) {
            webView.onResume()
        }
    }

    override fun onPause() {
        try {
            CookieManager.getInstance().flush()
        } catch (_: Exception) {
        }
        if (::webView.isInitialized) {
            webView.onPause()
        }
        super.onPause()
    }

    override fun onDestroy() {
        mainHandler.removeCallbacksAndMessages(null)
        networkCallback?.let { cb ->
            try {
                connectivityManager?.unregisterNetworkCallback(cb)
            } catch (_: Exception) {
            }
        }
        networkCallback = null
        try {
            tts?.stop()
            tts?.shutdown()
        } catch (_: Exception) {
        }
        tts = null
        window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        filePathCallback?.onReceiveValue(null)
        filePathCallback = null
        if (::webView.isInitialized) {
            webView.stopLoading()
            webView.destroy()
        }
        super.onDestroy()
    }

    inner class BenelgaNativeBridge {
        @JavascriptInterface
        fun isNativeApk(): Boolean = true

        @JavascriptInterface
        fun signInWithGoogle() {
            runOnUiThread {
                startCredentialManagerSignIn()
            }
        }

        @JavascriptInterface
        fun signOutGoogle() {
            lifecycleScope.launch {
                try {
                    credentialManager.clearCredentialState(ClearCredentialStateRequest())
                } catch (_: Exception) {
                }
            }
            runOnUiThread {
                @Suppress("DEPRECATION")
                googleSignInClient.signOut()
            }
        }

        @JavascriptInterface
        fun speakPortuguese(text: String) {
            runOnUiThread {
                speakTextInternal(text)
            }
        }

        @JavascriptInterface
        fun stopSpeaking() {
            runOnUiThread {
                pendingSpeechText = null
                try {
                    tts?.stop()
                } catch (_: Exception) {
                }
            }
        }

        @JavascriptInterface
        fun setKeepScreenOn(keep: Boolean) {
            runOnUiThread {
                if (keep) {
                    window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
                } else {
                    window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
                }
                if (::webView.isInitialized) {
                    webView.keepScreenOn = keep
                }
            }
        }

        @JavascriptInterface
        fun shareText(title: String, text: String) {
            runOnUiThread {
                try {
                    val shareIntent = Intent(Intent.ACTION_SEND).apply {
                        type = "text/plain"
                        putExtra(Intent.EXTRA_SUBJECT, title)
                        putExtra(Intent.EXTRA_TEXT, text)
                    }
                    startActivity(Intent.createChooser(shareIntent, title))
                } catch (_: Exception) {
                }
            }
        }

        @JavascriptInterface
        fun printCurrentPage(jobName: String) {
            runOnUiThread {
                try {
                    val printManager = getSystemService(Context.PRINT_SERVICE) as? PrintManager ?: return@runOnUiThread
                    val safeName = jobName.ifBlank { "Receitas da Benelga" }
                    val adapter = webView.createPrintDocumentAdapter(safeName)
                    printManager.print(safeName, adapter, PrintAttributes.Builder().build())
                } catch (_: Exception) {
                }
            }
        }
    }
}
