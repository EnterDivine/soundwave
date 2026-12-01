package com.divine.soundwave

import android.Manifest
import android.app.Activity
import android.content.ContentValues
import android.media.MediaScannerConnection
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import android.util.Base64
import app.tauri.plugin.JSObject
import app.tauri.PermissionState
import app.tauri.annotation.Command
import app.tauri.annotation.Permission
import app.tauri.annotation.PermissionCallback
import app.tauri.annotation.TauriPlugin
import app.tauri.plugin.Invoke
import app.tauri.plugin.Plugin
import com.yausername.ffmpeg.FFmpeg
import com.yausername.youtubedl_android.YoutubeDL
import com.yausername.youtubedl_android.YoutubeDLRequest
import org.json.JSONTokener
import java.io.File
import java.util.concurrent.Executors

@TauriPlugin(permissions = [
    Permission(alias = "music", strings = [Manifest.permission.WRITE_EXTERNAL_STORAGE]),
])
class AudioDownloadPlugin(activity: Activity) : Plugin(activity) {
    private val context = activity.applicationContext

    @Command
    fun download(invoke: Invoke) {
        if (invoke.getArgs().optBoolean("publish") && Build.VERSION.SDK_INT < 29 &&
            getPermissionState("music") != PermissionState.GRANTED
        ) {
            requestPermissionForAlias("music", invoke, "musicPermission")
            return
        }
        downloads.execute {
            try {
                val args = invoke.getArgs()
                val options = args.getJSONArray("options")
                val publish = args.optBoolean("publish")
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
                // Publish a shared copy and keep the private file for playback.
                if (publish) {
                    val file = File(JSONTokener(response.out).nextValue() as String).canonicalFile
                    check(file.parentFile == directory.canonicalFile && file.isFile) {
                        "yt-dlp did not produce an audio file."
                    }
                    publishAudio(file)
                }
                respond(invoke, true, response.out)
            } catch (error: Exception) {
                respond(invoke, false, error.message?.takeIf { it.isNotBlank() } ?: "Download failed.")
            }
        }
    }

    private fun respond(invoke: Invoke, success: Boolean, message: String) {
        // Tauri reads JNI modified UTF-8 as standard UTF-8. Keep the JSON on the bridge ASCII.
        val payload = Base64.encodeToString(message.toByteArray(Charsets.UTF_8), Base64.NO_WRAP)
        invoke.resolve(JSObject().put("success", success).put("payload", payload))
    }

    @PermissionCallback
    fun musicPermission(invoke: Invoke) {
        if (getPermissionState("music") == PermissionState.GRANTED) download(invoke)
        else invoke.reject("Allow storage access to save audio in Music/Soundwave.")
    }

    @Suppress("DEPRECATION")
    private fun publishAudio(file: File) {
        val folder = "${Environment.DIRECTORY_MUSIC}/Soundwave"
        val mimeType = when (file.extension) {
            "mp3" -> "audio/mpeg"
            "wav" -> "audio/wav"
            "ogg", "opus" -> "audio/ogg"
            else -> error("Unknown audio format.")
        }
        // Older Android versions publish through shared storage and media scanning.
        if (Build.VERSION.SDK_INT < 29) {
            val directory = File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_MUSIC), "Soundwave")
            check(directory.mkdirs() || directory.isDirectory) { "Could not create $folder." }
            val destination = File(directory, file.name)
            if (destination.isFile) return
            val pending = File.createTempFile("soundwave-", ".part", directory)
            try {
                file.copyTo(pending, overwrite = true)
                check(pending.renameTo(destination)) { "Could not save the audio in $folder." }
            } finally {
                pending.delete()
            }
            MediaScannerConnection.scanFile(context, arrayOf(destination.path), arrayOf(mimeType), null)
            return
        }

        // Keep the MediaStore entry pending until the copy is complete.
        val resolver = context.contentResolver
        val values = ContentValues().apply {
            put(MediaStore.Audio.Media.DISPLAY_NAME, file.name)
            put(MediaStore.Audio.Media.MIME_TYPE, mimeType)
            put(MediaStore.Audio.Media.RELATIVE_PATH, "$folder/")
            put(MediaStore.Audio.Media.IS_PENDING, 1)
        }
        val collection = MediaStore.Audio.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY)
        resolver.query(
            collection,
            arrayOf(MediaStore.Audio.Media._ID),
            "${MediaStore.Audio.Media.RELATIVE_PATH} = ? AND ${MediaStore.Audio.Media.DISPLAY_NAME} = ? AND " +
                "${MediaStore.Audio.Media.OWNER_PACKAGE_NAME} = ? AND ${MediaStore.Audio.Media.IS_PENDING} = 0",
            arrayOf("$folder/", file.name, context.packageName),
            null,
        )?.use { if (it.moveToFirst()) return }
        val uri = checkNotNull(resolver.insert(collection, values)) { "Could not create the audio in $folder." }
        try {
            checkNotNull(resolver.openOutputStream(uri)).use { output ->
                file.inputStream().use { input -> input.copyTo(output) }
            }
            val published = ContentValues().apply { put(MediaStore.Audio.Media.IS_PENDING, 0) }
            check(resolver.update(uri, published, null, null) == 1) { "Could not publish the audio in $folder." }
        } catch (error: Exception) {
            runCatching { resolver.delete(uri, null, null) }
            throw error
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
