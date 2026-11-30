package com.divine.soundwave

import android.app.PendingIntent
import android.content.Intent
import androidx.media3.common.AudioAttributes
import androidx.media3.common.C
import androidx.media3.common.Player
import androidx.media3.common.util.UnstableApi
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.session.CommandButton
import androidx.media3.session.MediaSession
import androidx.media3.session.MediaSessionService

class PlaybackService : MediaSessionService() {
    private var session: MediaSession? = null

    @androidx.annotation.OptIn(UnstableApi::class)
    override fun onCreate() {
        super.onCreate()
        // The service owns the player so playback can continue outside the activity.
        val player = ExoPlayer.Builder(this)
            .setAudioAttributes(
                AudioAttributes.Builder().setUsage(C.USAGE_MEDIA).setContentType(C.AUDIO_CONTENT_TYPE_MUSIC).build(),
                true,
            )
            .setHandleAudioBecomingNoisy(true)
            .setWakeMode(C.WAKE_MODE_LOCAL)
            .build()
        // Tapping the Android media card opens Soundwave.
        val openApp = PendingIntent.getActivity(
            this,
            0,
            Intent(this, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
        )
        val mediaSession = MediaSession.Builder(this, player)
            .setSessionActivity(openApp)
            .setMediaButtonPreferences(listOf(repeatButton(player.repeatMode)))
            .build()
        session = mediaSession
        // Update the system button when repeat changes from either player surface.
        player.addListener(object : Player.Listener {
            override fun onRepeatModeChanged(repeatMode: Int) {
                mediaSession.setMediaButtonPreferences(listOf(repeatButton(repeatMode)))
            }
        })
    }

    @androidx.annotation.OptIn(UnstableApi::class)
    private fun repeatButton(repeatMode: Int): CommandButton {
        val repeating = repeatMode == Player.REPEAT_MODE_ONE
        return CommandButton.Builder(if (repeating) CommandButton.ICON_REPEAT_ONE else CommandButton.ICON_REPEAT_OFF)
            .setDisplayName(getString(if (repeating) R.string.repeat_song_off else R.string.repeat_song_on))
            .setPlayerCommand(
                Player.COMMAND_SET_REPEAT_MODE,
                if (repeating) Player.REPEAT_MODE_OFF else Player.REPEAT_MODE_ONE,
            )
            .setSlots(CommandButton.SLOT_OVERFLOW)
            .build()
    }

    override fun onGetSession(controllerInfo: MediaSession.ControllerInfo): MediaSession? = session

    override fun onDestroy() {
        session?.let {
            it.player.release()
            it.release()
        }
        session = null
        super.onDestroy()
    }
}
