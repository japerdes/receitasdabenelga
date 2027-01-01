package com.receitasdabenelga.app

import android.annotation.SuppressLint
import android.app.Activity
import android.content.Intent
import android.graphics.Color
import android.net.Uri
import android.os.Bundle
import android.view.Gravity
import android.view.View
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
import android.widget.TextView
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import com.google.android.gms.auth.api.signin.GoogleSignIn
import com.google.android.gms.auth.api.signin.GoogleSignInClient
import com.google.android.gms.auth.api.signin.GoogleSignInOptions
import com.google.android.gms.common.api.ApiException
import org.json.JSONObject

class MainActivity : ComponentActivity() {

    private lateinit var webView: WebView
    private lateinit var offlineView: LinearLayout
    private lateinit var googleSignInClient: GoogleSignInClient
    private var filePathCallback: ValueCallback<Array<Uri>>? = null

    private val appStartUrl = "https://receitasdabenelga.com/#app"

    private val fileChooserLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) { result ->
        val callback = filePathCallback ?: return@registerForActivityResult
        filePathCallback = null
        if (result.resultCode != Activity.RESULT_OK || result.data == null) {
            callback.onReceiveValue(null)
            return@registerForActivityResult
        }
        val data = result.data!!
        val clip = data.clipData
        val uris = if (clip != null && clip.itemCount > 0) {
            Array(clip.itemCount) { i -> clip.getItemAt(i).uri }
        } else if (data.data != null) {
            arrayOf(data.data!!)
        } else {
            null
        }
        callback.onReceiveValue(uris)
    }

    private val googleSignInLauncher = registerForActivityResult(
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
            webView.evaluateJavascript(js, null)
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val webClientId = getString(R.string.google_web_client_id)
        val gso = GoogleSignInOptions.Builder(GoogleSignInOptions.DEFAULT_SIGN_IN)
            .requestIdToken(webClientId)
            .requestEmail()
            .requestProfile()
            .build()
        googleSignInClient = GoogleSignIn.getClient(this, gso)

        val root = FrameLayout(this).apply {
            setBackgroundColor(Color.parseColor("#FAF3EA"))
        }

        webView = WebView(this).apply {
            setBackgroundColor(Color.parseColor("#FAF3EA"))
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.databaseEnabled = true
            settings.useWideViewPort = true
            settings.loadWithOverviewMode = true
            settings.mediaPlaybackRequiresUserGesture = false
            settings.allowFileAccess = true
            settings.cacheMode = WebSettings.LOAD_DEFAULT
            CookieManager.getInstance().setAcceptCookie(true)
            CookieManager.getInstance().setAcceptThirdPartyCookies(this, true)
            addJavascriptInterface(BenelgaNativeBridge(), "BenelgaNative")

            webChromeClient = object : WebChromeClient() {
                override fun onShowFileChooser(
                    view: WebView?,
                    callback: ValueCallback<Array<Uri>>?,
                    params: FileChooserParams?
                ): Boolean {
                    filePathCallback?.onReceiveValue(null)
                    filePathCallback = callback
                    return try {
                        val intent = Intent(Intent.ACTION_GET_CONTENT).apply {
                            addCategory(Intent.CATEGORY_OPENABLE)
                            type = "image/*"
                            putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true)
                        }
                        fileChooserLauncher.launch(Intent.createChooser(intent, "Escolher foto da receita"))
                        true
                    } catch (_: Exception) {
                        filePathCallback = null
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
                        offlineView.visibility = View.VISIBLE
                    }
                }

                override fun onPageFinished(view: WebView?, url: String?) {
                    offlineView.visibility = View.GONE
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
        root.addView(
            offlineView,
            FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
            )
        )
        setContentView(root)

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (webView.canGoBack()) {
                    webView.goBack()
                } else {
                    finish()
                }
            }
        })

        webView.loadUrl(appStartUrl)
    }

    private fun buildOfflineOverlay(): LinearLayout {
        return LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            visibility = View.GONE
            setPadding(64, 64, 64, 64)
            setBackgroundColor(Color.parseColor("#FAF3EA"))

            addView(TextView(this@MainActivity).apply {
                text = "Sem ligação à Internet"
                textSize = 22f
                setTextColor(Color.parseColor("#161514"))
                gravity = Gravity.CENTER
            })

            addView(TextView(this@MainActivity).apply {
                text = "Verifique a sua ligação Wi-Fi ou dados móveis e toque abaixo para tentar novamente."
                textSize = 15f
                setTextColor(Color.parseColor("#5F5953"))
                gravity = Gravity.CENTER
                setPadding(0, 24, 0, 48)
            })

            addView(Button(this@MainActivity).apply {
                text = "Tentar novamente"
                setBackgroundColor(Color.parseColor("#F06449"))
                setTextColor(Color.WHITE)
                setOnClickListener {
                    offlineView.visibility = View.GONE
                    webView.reload()
                }
            })
        }
    }

    inner class BenelgaNativeBridge {
        @JavascriptInterface
        fun isNativeApk(): Boolean = true

        @JavascriptInterface
        fun signInWithGoogle() {
            runOnUiThread {
                googleSignInLauncher.launch(googleSignInClient.signInIntent)
            }
        }

        @JavascriptInterface
        fun signOutGoogle() {
            runOnUiThread {
                googleSignInClient.signOut()
            }
        }
    }
}
