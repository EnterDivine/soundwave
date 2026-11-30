use std::path::PathBuf;

use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Manager, Wry, plugin::PluginHandle};

use crate::download::validate_audio_path;

struct PlaybackHandle(PluginHandle<Wry>);

pub fn android_plugin() -> tauri::plugin::TauriPlugin<Wry> {
    tauri::plugin::Builder::new("soundwave-playback")
        .setup(|app, api| {
            let handle = api.register_android_plugin("com.divine.soundwave", "PlaybackPlugin")?;
            app.manage(PlaybackHandle(handle));
            Ok(())
        })
        .build()
}

#[derive(Deserialize, Serialize)]
pub struct Track {
    path: PathBuf,
    title: String,
}

#[derive(Deserialize, Serialize)]
#[serde(tag = "operation", rename_all = "lowercase")]
pub enum Request {
    Status,
    Start {
        tracks: Vec<Track>,
        index: usize,
        #[serde(default)]
        library: bool,
    },
    Sync {
        tracks: Vec<Track>,
    },
    Play,
    Pause,
    Next,
    Previous,
    Seek {
        milliseconds: u64,
    },
    Volume {
        level: f32,
    },
    Repeat {
        enabled: bool,
    },
}

#[tauri::command]
pub async fn android_playback(
    app: AppHandle,
    mut request: Request,
) -> Result<serde_json::Value, String> {
    if let Request::Start { tracks, index, .. } = &request {
        if *index >= tracks.len() {
            return Err("Select a downloaded audio track first.".into());
        }
    }
    // Validate local audio paths before handing them to Android.
    if let Request::Start { tracks, .. } | Request::Sync { tracks } = &mut request {
        for track in tracks {
            track.path = validate_audio_path(&app, &track.path)?;
        }
    }
    if let Request::Volume { level } = &mut request {
        *level = level.clamp(0.0, 1.0);
    }
    app.state::<PlaybackHandle>()
        .0
        .run_mobile_plugin_async("playback", request)
        .await
        .map_err(|error| error.to_string())
}
