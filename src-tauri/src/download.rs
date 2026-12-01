use std::{fs, io, path::PathBuf};
#[cfg(not(target_os = "android"))]
use std::{process::Command, sync::Mutex};

use serde::Deserialize;
use tauri::{AppHandle, Manager, Url};

#[cfg(not(target_os = "android"))]
static DOWNLOAD_LOCK: Mutex<()> = Mutex::new(());

#[cfg(target_os = "android")]
pub fn android_plugin() -> tauri::plugin::TauriPlugin<tauri::Wry> {
    tauri::plugin::Builder::new("soundwave-download")
        .setup(|app, api| {
            app.manage(api.register_android_plugin("com.divine.soundwave", "AudioDownloadPlugin")?);
            Ok(())
        })
        .build()
}

#[derive(Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum AudioFormat {
    Mp3,
    Wav,
    Ogg,
    Opus,
}

#[tauri::command]
pub async fn download_audio(
    app: AppHandle,
    url: String,
    format: AudioFormat,
    bitrate_kbps: Option<u16>,
) -> Result<PathBuf, String> {
    let url = youtube_video_url(&url)?;
    // Validate encoding options before passing them to yt-dlp.
    let (format, bitrate) = match (format, bitrate_kbps) {
        (AudioFormat::Mp3, None) => ("mp3", Some(128)),
        (AudioFormat::Ogg, None) => ("ogg", Some(128)),
        (AudioFormat::Ogg, Some(rate @ (96 | 128 | 256))) => ("ogg", Some(rate)),
        (AudioFormat::Ogg, Some(_)) => return Err("Unsupported OGG bitrate.".into()),
        (AudioFormat::Opus, None) => ("opus", Some(128)),
        (AudioFormat::Opus, Some(rate @ (96 | 128 | 256))) => ("opus", Some(rate)),
        (AudioFormat::Opus, Some(_)) => return Err("Unsupported Opus bitrate.".into()),
        (
            AudioFormat::Mp3,
            Some(
                rate @ (32 | 40 | 48 | 56 | 64 | 80 | 96 | 112 | 128 | 160 | 192 | 224 | 256 | 320),
            ),
        ) => ("mp3", Some(rate)),
        (AudioFormat::Mp3, Some(_)) => return Err("Unsupported MP3 bitrate.".into()),
        (AudioFormat::Wav, None) => ("wav", None),
        (AudioFormat::Wav, Some(_)) => {
            return Err(
                "WAV bitrate is determined by the PCM audio settings. Omit bitrateKbps.".into(),
            );
        }
    };
    let args = download_args(format, bitrate);
    let stdout = run_downloader(app.clone(), url, args, true).await?;
    let path: PathBuf = serde_json::from_slice(&stdout)
        .map_err(|error| format!("yt-dlp did not report a valid output path: {error}"))?;
    if !path.is_file() || path.extension().and_then(|value| value.to_str()) != Some(format) {
        return Err(format!("yt-dlp did not produce a {format} file."));
    }
    allow_audio(&app, path)
}

#[tauri::command]
// Fetch metadata without saving a media file.
pub async fn preview_audio(app: AppHandle, url: String) -> Result<serde_json::Value, String> {
    let url = youtube_video_url(&url)?;
    let args = [
        "--ignore-config",
        "--no-playlist",
        "--skip-download",
        "--dump-single-json",
    ]
    .map(str::to_owned)
    .to_vec();
    let data = run_downloader(app, url, args, false).await?;
    let info: serde_json::Value = serde_json::from_slice(&data)
        .map_err(|error| format!("Could not read video details: {error}"))?;
    Ok(serde_json::json!({
        "title": info["title"], "uploader": info["uploader"],
        "thumbnail": info["thumbnail"], "duration": info["duration"],
    }))
}

fn audio_directory(app: &AppHandle) -> Result<PathBuf, String> {
    #[cfg(target_os = "android")]
    let directory = app.path().app_data_dir().map(|path| path.join("files"));
    #[cfg(not(target_os = "android"))]
    let directory = app.path().download_dir();
    directory
        .map(|path| path.join("Soundwave"))
        .map_err(|error| format!("Could not find the audio folder: {error}"))
}

fn allow_audio(app: &AppHandle, path: PathBuf) -> Result<PathBuf, String> {
    let canonical = validate_audio_path(app, &path)?;
    // Expose the validated track to the WebView audio player.
    app.asset_protocol_scope()
        .allow_file(&canonical)
        .map_err(|error| error.to_string())?;
    Ok(path)
}

pub(crate) fn validate_audio_path(
    app: &AppHandle,
    path: &std::path::Path,
) -> Result<PathBuf, String> {
    // Resolve symlinks before checking that the track belongs to Soundwave.
    let canonical = path.canonicalize().map_err(|error| error.to_string())?;
    let directory = audio_directory(app)?
        .canonicalize()
        .map_err(|error| error.to_string())?;
    if canonical.parent() != Some(directory.as_path()) {
        return Err("The audio file is outside the Soundwave folder.".into());
    }
    if !canonical.is_file()
        || !matches!(
            canonical
                .extension()
                .and_then(|extension| extension.to_str()),
            Some("mp3" | "wav" | "ogg" | "opus")
        )
    {
        return Err("The file is not a supported Soundwave audio track.".into());
    }
    Ok(canonical)
}

#[tauri::command]
pub async fn list_audio(app: AppHandle) -> Result<Vec<PathBuf>, String> {
    let entries = match fs::read_dir(audio_directory(&app)?) {
        Ok(entries) => entries,
        Err(error) if error.kind() == io::ErrorKind::NotFound => return Ok(Vec::new()),
        Err(error) => return Err(error.to_string()),
    };
    let mut paths = entries
        .filter_map(Result::ok)
        .filter(|entry| entry.file_type().is_ok_and(|kind| kind.is_file()))
        .map(|entry| entry.path())
        .filter(|path| {
            matches!(
                path.extension().and_then(|extension| extension.to_str()),
                Some("mp3" | "wav" | "ogg" | "opus")
            )
        })
        .filter_map(|path| allow_audio(&app, path).ok())
        .collect::<Vec<_>>();
    paths.sort();
    Ok(paths)
}

// Share encoding arguments across the desktop and Android downloaders.
fn download_args(format: &str, bitrate: Option<u16>) -> Vec<String> {
    let suffix = match bitrate {
        Some(rate) if format == "opus" => format!("opus-{rate}kbps"),
        Some(rate) => format!("{rate}kbps"),
        None => format.to_owned(),
    };
    let template = format!("%(title).100s [%(id)s] [{suffix}].%(ext)s");
    let mut args = [
        "--ignore-config",
        "--no-playlist",
        "--no-overwrites",
        "--no-simulate",
        "--format",
        match format {
            "ogg" => "bestaudio[acodec!^=?vorbis]/best[acodec!^=?vorbis]",
            // Select a different source codec so yt-dlp honors the requested bitrate.
            "opus" => "bestaudio[acodec!^=?opus]/best[acodec!^=?opus]",
            _ => "bestaudio[acodec!=mp3]/best[acodec!=mp3]",
        },
        "--extract-audio",
        "--audio-format",
        if format == "ogg" { "vorbis" } else { format },
        "--print",
        "after_move:%(filepath)j",
        "--output",
        &template,
    ]
    .map(str::to_owned)
    .to_vec();
    if let Some(rate) = bitrate {
        args.extend([
            "--audio-quality".into(),
            format!("{rate}K"),
            "--postprocessor-args".into(),
            match format {
                "ogg" => "ExtractAudio+ffmpeg_o:-ar 44100 -ac 2",
                "opus" => "ExtractAudio+ffmpeg_o:-ar 48000 -vbr off",
                _ => "ExtractAudio+ffmpeg_o:-ar 44100",
            }
            .into(),
        ]);
    }
    args
}

#[cfg(target_os = "android")]
async fn run_downloader(
    app: AppHandle,
    url: String,
    args: Vec<String>,
    publish: bool,
) -> Result<Vec<u8>, String> {
    use base64::{Engine as _, engine::general_purpose::STANDARD};

    #[derive(Deserialize)]
    struct Response {
        success: bool,
        payload: String,
    }

    let response: Response = app
        .state::<tauri::plugin::PluginHandle<tauri::Wry>>()
        .run_mobile_plugin_async(
            "download",
            serde_json::json!({ "url": url, "options": args, "publish": publish }),
        )
        .await
        .map_err(|error| format!("Android download failed: {error}"))?;
    let payload = STANDARD
        .decode(response.payload)
        .map_err(|error| format!("Could not decode the Android downloader response: {error}"))?;
    if response.success {
        Ok(payload)
    } else {
        Err(format!(
            "Android download failed: {}",
            String::from_utf8_lossy(&payload)
        ))
    }
}

#[cfg(not(target_os = "android"))]
async fn run_downloader(
    app: AppHandle,
    url: String,
    args: Vec<String>,
    _publish: bool,
) -> Result<Vec<u8>, String> {
    let directory = audio_directory(&app)?;

    tauri::async_runtime::spawn_blocking(move || {
        // yt-dlp uses predictable intermediate and partial filenames for repeated requests.
        let _guard = DOWNLOAD_LOCK
            .lock()
            .map_err(|error| format!("Could not start download: {error}"))?;
        fs::create_dir_all(&directory)
            .map_err(|error| format!("Could not create the Soundwave download folder: {error}"))?;

        let executable = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../src/lib/yt-dlp.exe");
        let executable = if cfg!(all(windows, debug_assertions)) && executable.is_file() {
            executable
        } else {
            PathBuf::from("yt-dlp")
        };
        let output = Command::new(executable)
            .args(args)
            .arg("--paths")
            .arg(&directory)
            .args(["--", &url])
            .output()
            .map_err(|error| {
                if error.kind() == io::ErrorKind::NotFound {
                    "yt-dlp was not found. Install it and add it to PATH.".to_owned()
                } else {
                    format!("Could not run yt-dlp: {error}")
                }
            })?;
        if !output.status.success() {
            let stderr = String::from_utf8_lossy(&output.stderr);
            return Err(format!(
                "yt-dlp failed ({}): {}",
                output.status,
                stderr.trim()
            ));
        }

        Ok(output.stdout)
    })
    .await
    .map_err(|error| format!("Download task failed: {error}"))?
}

// Normalize supported YouTube links to a single video ID.
fn youtube_video_url(input: &str) -> Result<String, String> {
    let invalid_url = || "Enter a valid YouTube video URL.".to_owned();
    let url = Url::parse(input.trim()).map_err(|_| invalid_url())?;
    if !matches!(url.scheme(), "http" | "https")
        || !url.username().is_empty()
        || url.password().is_some()
        || url.port().is_some()
    {
        return Err(invalid_url());
    }

    let mut segments = url.path().trim_matches('/').split('/');
    let first = segments.next().unwrap_or_default();
    let id = match (url.host_str(), first) {
        (Some("youtu.be"), _) => Some(first.to_owned()),
        (Some("youtube.com" | "www.youtube.com" | "m.youtube.com" | "music.youtube.com"), _) => {
            match first {
                "watch" => url
                    .query_pairs()
                    .find(|(key, _)| key == "v")
                    .map(|(_, id)| id.into_owned()),
                "shorts" | "live" | "embed" => segments.next().map(str::to_owned),
                _ => None,
            }
        }
        _ => None,
    }
    .filter(|id| {
        id.len() == 11
            && id
                .bytes()
                .all(|byte| byte.is_ascii_alphanumeric() || matches!(byte, b'-' | b'_'))
    })
    .ok_or_else(invalid_url)?;

    if segments.next().is_some() {
        return Err(invalid_url());
    }
    Ok(format!("https://www.youtube.com/watch?v={id}"))
}

#[cfg(test)]
mod tests {
    use super::youtube_video_url;

    #[test]
    fn canonicalizes_single_video_links() {
        let expected = "https://www.youtube.com/watch?v=abcdefghijk";
        for url in [
            "https://www.youtube.com/watch?v=abcdefghijk&list=PL123",
            "https://music.youtube.com/watch?v=abcdefghijk",
            "https://youtu.be/abcdefghijk?t=12",
            "https://www.youtube.com/shorts/abcdefghijk",
        ] {
            assert_eq!(youtube_video_url(url).unwrap(), expected);
        }
    }

    #[test]
    fn rejects_non_video_links_and_invalid_ids() {
        for url in [
            "https://www.youtube.com.evil.example/watch?v=abcdefghijk",
            "https://www.youtube.com/playlist?list=PL123",
            "https://youtu.be/abcdefghijk/extra",
            "https://www.youtube.com/watch?v=abc%26defghij",
        ] {
            assert!(youtube_video_url(url).is_err(), "{url}");
        }
    }
}
