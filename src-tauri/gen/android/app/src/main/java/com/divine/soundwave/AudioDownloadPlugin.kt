package com.divine.soundwave

import android.app.Activity
import app.tauri.annotation.Command
import app.tauri.annotation.TauriPlugin
import app.tauri.plugin.Invoke
import app.tauri.plugin.Plugin
import com.yausername.ffmpeg.FFmpeg
import com.yausername.youtubedl_android.YoutubeDL
import com.yausername.youtubedl_android.YoutubeDLRequest
import java.io.File
import java.util.concurrent.Executors

@TauriPlugin
class AudioDownloadPlugin(activity: Activity) : Plugin(activity) {
    private val context = activity.applicationContext

    @Command
    fun download(invoke: Invoke) {
        downloads.execute {
            try {
                val args = invoke.getArgs()
                val options = args.getJSONArray("options")
                val directory = File(context.filesDir, "Soundwave")
                check(directory.mkdirs() || directory.isDirectory) {
                    "Could not create the Soundwave download folder."
                }

                initializeDownloader()
                val request = YoutubeDLRequest(args.getString("url"))
                    .addOption("--paths", directory.absolutePath)
                    .addCommands(List(options.length()) { options.getString(it) })

                val response = YoutubeDL.execute(request, redirectErrorStream = false)
                check(response.exitCode == 0) {
                    response.err.trim().ifEmpty { "yt-dlp exited with status ${response.exitCode}." }
                }
                invoke.resolveObject(response.out)
            } catch (error: Exception) {
                invoke.reject(error.message?.takeIf { it.isNotBlank() } ?: "Audio download failed.")
            }
        }
    }

    private fun initializeDownloader() {
        if (initialized) return
        val libraryData = File(context.noBackupFilesDir, YoutubeDL.baseName)
        val archive = File(File(libraryData, YoutubeDL.ytdlpDirName), YoutubeDL.ytdlpBin)
        val installedApk = File(context.applicationInfo.sourceDir)
        if (archive.isFile && archive.lastModified() < installedApk.lastModified()) {
            // The wrapper copies the APK resource only when the extracted archive is absent.
            check(archive.delete()) { "Could not refresh the bundled yt-dlp archive." }
        }
        YoutubeDL.init(context)
        FFmpeg.init(context)

        // The wrapper puts the extracted FFmpeg directory on the child process's library path.
        val runtime = File(context.applicationInfo.nativeLibraryDir, "libc++_shared.so")
        runtime.copyTo(File(libraryData, "packages/ffmpeg/usr/lib/${runtime.name}"), overwrite = true)
        initialized = true
    }

    private companion object {
        // Repeated requests can reuse the same yt-dlp partial file.
        val downloads = Executors.newSingleThreadExecutor()
        var initialized = false
    }
}
