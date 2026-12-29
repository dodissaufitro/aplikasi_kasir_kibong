package id.kibongpos.app

import android.annotation.SuppressLint
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.view.View
import android.webkit.CookieManager
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.FileProvider
import androidx.core.content.pm.PackageInfoCompat
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.swiperefreshlayout.widget.SwipeRefreshLayout
import org.json.JSONObject
import java.io.File
import java.io.FileOutputStream
import java.net.HttpURLConnection
import java.net.URL

class MainActivity : AppCompatActivity() {

    private lateinit var rootContainer: FrameLayout
    private lateinit var webView: WebView
    private lateinit var swipeRefresh: SwipeRefreshLayout
    private lateinit var topProgressBar: ProgressBar
    private lateinit var loadingOverlay: LinearLayout
    private var initialLoaded = false
    private var pendingApkFile: File? = null

    // Production / hosted server URL
    private val baseUrl = "http://8.215.72.104:8081"
    private val appUrl = "$baseUrl/"
    private val versionCheckUrl = "$baseUrl/app-update/version.json"

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        // Ensure content respects status bar & navigation bar insets on Android 15 (API 35) and older
        WindowCompat.setDecorFitsSystemWindows(window, false)
        setContentView(R.layout.activity_main)

        @Suppress("DEPRECATION")
        window.statusBarColor = getColor(R.color.indigo_dark)
        @Suppress("DEPRECATION")
        window.navigationBarColor = getColor(R.color.nav_white)

        WindowInsetsControllerCompat(window, window.decorView).apply {
            isAppearanceLightStatusBars = false
            isAppearanceLightNavigationBars = true
        }

        rootContainer = findViewById(R.id.rootContainer)
        swipeRefresh = findViewById(R.id.swipeRefresh)
        webView = findViewById(R.id.webView)
        topProgressBar = findViewById(R.id.topProgressBar)
        loadingOverlay = findViewById(R.id.loadingOverlay)

        ViewCompat.setOnApplyWindowInsetsListener(rootContainer) { view, windowInsets ->
            val insets = windowInsets.getInsets(
                WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout()
            )
            view.setPadding(insets.left, insets.top, insets.right, insets.bottom)
            WindowInsetsCompat.CONSUMED
        }

        CookieManager.getInstance().setAcceptCookie(true)
        CookieManager.getInstance().setAcceptThirdPartyCookies(webView, true)

        webView.setLayerType(View.LAYER_TYPE_HARDWARE, null)
        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            @Suppress("DEPRECATION")
            databaseEnabled = true
            loadsImagesAutomatically = true
            blockNetworkImage = false
            cacheMode = WebSettings.LOAD_DEFAULT
            loadWithOverviewMode = true
            useWideViewPort = true
            mixedContentMode = WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                offscreenPreRaster = true
            }
        }

        webView.webChromeClient = object : WebChromeClient() {
            override fun onProgressChanged(view: WebView?, newProgress: Int) {
                if (newProgress < 100) {
                    topProgressBar.visibility = View.VISIBLE
                    topProgressBar.progress = newProgress
                } else {
                    topProgressBar.visibility = View.GONE
                }

                if (!initialLoaded && newProgress >= 45) {
                    hideLoadingOverlay()
                }
            }
        }

        webView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView?, request: WebResourceRequest?): Boolean {
                val url = request?.url?.toString() ?: return false
                if (url.startsWith("whatsapp:") || url.startsWith("tel:") || url.startsWith("intent:")) {
                    startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)))
                    return true
                }
                return false
            }

            override fun onPageCommitVisible(view: WebView?, url: String?) {
                hideLoadingOverlay()
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                hideLoadingOverlay()
                swipeRefresh.isRefreshing = false
            }
        }

        webView.setOnScrollChangeListener { _, _, scrollY, _, _ ->
            swipeRefresh.isEnabled = scrollY == 0
        }

        swipeRefresh.setColorSchemeColors(getColor(R.color.indigo_primary))
        swipeRefresh.setOnRefreshListener {
            webView.reload()
        }

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (webView.canGoBack()) {
                    webView.goBack()
                } else {
                    finish()
                }
            }
        })

        webView.loadUrl(appUrl)
        checkForAppUpdate()
    }

    override fun onResume() {
        super.onResume()
        val pending = pendingApkFile
        if (pending != null && pending.exists()) {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O || packageManager.canRequestPackageInstalls()) {
                pendingApkFile = null
                installApk(pending)
            }
        }
    }

    private fun hideLoadingOverlay() {
        if (initialLoaded) return
        initialLoaded = true
        loadingOverlay.animate()
            .alpha(0f)
            .setDuration(150)
            .withEndAction { loadingOverlay.visibility = View.GONE }
            .start()
    }

    private fun checkForAppUpdate() {
        Thread {
            try {
                val conn = (URL("$versionCheckUrl?t=${System.currentTimeMillis()}").openConnection() as HttpURLConnection).apply {
                    connectTimeout = 4000
                    readTimeout = 4000
                    useCaches = false
                }
                if (conn.responseCode != HttpURLConnection.HTTP_OK) return@Thread

                val body = conn.inputStream.bufferedReader().use { it.readText() }
                conn.disconnect()

                val json = JSONObject(body)
                val remoteVersionCode = json.optLong("versionCode", 0L)
                val remoteVersionName = json.optString("versionName", "")
                val apkUrl = json.optString("apkUrl", "")
                val notes = json.optString("notes", "Pembaruan aplikasi tersedia.")

                val pkgInfo = packageManager.getPackageInfo(packageName, 0)
                val currentVersionCode = PackageInfoCompat.getLongVersionCode(pkgInfo)

                if (remoteVersionCode > currentVersionCode && apkUrl.isNotBlank() && !isFinishing && !isDestroyed) {
                    runOnUiThread {
                        AlertDialog.Builder(this)
                            .setTitle("Update Tersedia (v$remoteVersionName)")
                            .setMessage(notes)
                            .setPositiveButton("Update Sekarang") { _, _ ->
                                downloadAndInstallApk(apkUrl)
                            }
                            .setNegativeButton("Nanti", null)
                            .show()
                    }
                }
            } catch (_: Exception) {
                // Silent fail if server is unreachable or version.json not yet uploaded
            }
        }.start()
    }

    private fun downloadAndInstallApk(apkUrl: String) {
        val progressBar = ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal).apply {
            isIndeterminate = false
            max = 100
            setPadding(48, 32, 48, 16)
        }
        val progressDialog = AlertDialog.Builder(this)
            .setTitle("Mengunduh Pembaruan...")
            .setView(progressBar)
            .setCancelable(false)
            .create()
        progressDialog.show()

        Thread {
            try {
                val updateDir = File(cacheDir, "update").apply { mkdirs() }
                val apkFile = File(updateDir, "kibong-pos.apk")

                val conn = (URL(apkUrl).openConnection() as HttpURLConnection).apply {
                    connectTimeout = 10000
                    readTimeout = 20000
                }
                val totalSize = conn.contentLength

                conn.inputStream.use { input ->
                    FileOutputStream(apkFile).use { output ->
                        val buffer = ByteArray(8192)
                        var downloaded = 0L
                        var read: Int
                        while (input.read(buffer).also { read = it } != -1) {
                            output.write(buffer, 0, read)
                            downloaded += read
                            if (totalSize > 0) {
                                val pct = ((downloaded * 100) / totalSize).toInt()
                                runOnUiThread { progressBar.progress = pct }
                            }
                        }
                    }
                }
                conn.disconnect()

                runOnUiThread {
                    progressDialog.dismiss()
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && !packageManager.canRequestPackageInstalls()) {
                        pendingApkFile = apkFile
                        Toast.makeText(this, "Izinkan install aplikasi dari sumber ini lalu kembali.", Toast.LENGTH_LONG).show()
                        val intent = Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:$packageName"))
                        startActivity(intent)
                    } else {
                        installApk(apkFile)
                    }
                }
            } catch (e: Exception) {
                runOnUiThread {
                    progressDialog.dismiss()
                    Toast.makeText(this, "Gagal mengunduh update: ${e.message}", Toast.LENGTH_LONG).show()
                }
            }
        }.start()
    }

    private fun installApk(apkFile: File) {
        val uri = FileProvider.getUriForFile(this, "$packageName.fileprovider", apkFile)
        val intent = Intent(Intent.ACTION_VIEW).apply {
            setDataAndType(uri, "application/vnd.android.package-archive")
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        startActivity(intent)
    }
}
