package com.divine.soundwave

import android.app.Activity
import android.content.ComponentName
import android.net.Uri
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import androidx.media3.common.C
import androidx.media3.common.MediaItem
import androidx.media3.common.MediaMetadata
import androidx.media3.common.Player
import androidx.media3.session.MediaController
import androidx.media3.session.SessionToken
import app.tauri.annotation.Command
import app.tauri.annotation.TauriPlugin
import app.tauri.plugin.Invoke
import app.tauri.plugin.JSObject
import app.tauri.plugin.Plugin
import com.google.common.util.concurrent.ListenableFuture
import org.json.JSONArray
import java.io.File

@TauriPlugin
class PlaybackPlugin(activity: Activity) : Plugin(activity) {
    private val context = activity.applicationContext
    private val main = Handler(Looper.getMainLooper())
    private var connection: ListenableFuture<MediaController>? = null

    @Command
    fun playback(invoke: Invoke) {
        // Run MediaController operations on its application thread.
        main.post {
            val future = connection ?: MediaController.Builder(
                context,
                SessionToken(context, ComponentName(context, PlaybackService::class.java)),
            ).buildAsync().also { connection = it }

            future.addListener({
                try {
                    val controller = future.get()
                    val args = invoke.getArgs()
                    when (args.getString("operation")) {
                        "status" -> Unit
                        "start" -> {
                            val items = mediaItems(args.getJSONArray("tracks"), args.optBoolean("library"))
                            controller.setMediaItems(items, args.getInt("index"), 0)
                            controller.prepare()
                            controller.play()
                        }
                        // Append new library tracks without adding them to an active playlist queue.
                        "sync" -> {
                            if (controller.currentMediaItem?.mediaMetadata?.extras?.getBoolean("libraryQueue") == true) {
                                val existing = (0 until controller.mediaItemCount)
                                    .map { controller.getMediaItemAt(it).mediaId }.toSet()
                                val added = mediaItems(args.getJSONArray("tracks"), true).filterNot { it.mediaId in existing }
                                if (added.isNotEmpty()) controller.addMediaItems(added)
                            }
                        }
                        "play" -> {
                            if (controller.playbackState == Player.STATE_IDLE) controller.prepare()
                            if (controller.playbackState == Player.STATE_ENDED) controller.seekToDefaultPosition()
                            controller.play()
                        }
                        "pause" -> controller.pause()
                        "next" -> controller.seekToNextMediaItem()
                        "previous" -> controller.seekToPrevious()
                        "seek" -> controller.seekTo(args.getLong("milliseconds"))
                        "volume" -> controller.volume = args.getDouble("level").toFloat()
                        "repeat" -> controller.repeatMode =
                            if (args.getBoolean("enabled")) Player.REPEAT_MODE_ONE else Player.REPEAT_MODE_OFF
                        else -> error("Unknown playback operation.")
                    }
                    // Send session state back so the drawer reflects Android system controls.
                    val state = JSObject().apply {
                        put("path", controller.currentMediaItem?.mediaId)
                        put("title", controller.mediaMetadata.title?.toString())
                        put("playing", controller.playWhenReady && controller.playbackState != Player.STATE_ENDED && controller.playerError == null)
                        put("repeat", controller.repeatMode == Player.REPEAT_MODE_ONE)
                        put("position", controller.currentPosition.coerceAtLeast(0))
                        put("duration", controller.duration.takeIf { it != C.TIME_UNSET } ?: 0L)
                        put("volume", controller.volume.toDouble())
                        put("hasNext", controller.hasNextMediaItem())
                        put("hasPrevious", controller.hasPreviousMediaItem())
                        put("error", controller.playerError?.message)
                    }
                    invoke.resolve(state)
                } catch (error: Exception) {
                    if (connection === future && (future.isCancelled || runCatching { future.get() }.isFailure)) {
                        connection = null
                    }
                    invoke.reject(error.cause?.message ?: error.message ?: "Android playback failed.")
                }
            }, ContextCompat.getMainExecutor(context))
        }
    }

    private fun mediaItems(tracks: JSONArray, library: Boolean): List<MediaItem> = List(tracks.length()) { index ->
        val track = tracks.getJSONObject(index)
        val path = track.getString("path")
        MediaItem.Builder()
            .setMediaId(path)
            .setUri(Uri.fromFile(File(path)))
            .setMediaMetadata(MediaMetadata.Builder()
                .setTitle(track.getString("title"))
                .setArtist(context.getString(R.string.app_name))
                .setExtras(Bundle().apply { putBoolean("libraryQueue", library) })
                .build())
            .build()
    }

    override fun onDestroy(activity: AppCompatActivity) {
        // Release the activity controller while the service owns playback.
        connection?.let(MediaController::releaseFuture)
        connection = null
        super.onDestroy(activity)
    }
}
