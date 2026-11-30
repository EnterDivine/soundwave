mod download;
#[cfg(target_os = "android")]
mod playback;

// Learn more about Tauri commands at https://tauri.app/develop/calling-rust/
#[tauri::command]
fn greet(name: &str) -> String {
    format!("Hello, {}! You've been greeted from Rust!", name)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let builder = tauri::Builder::default().plugin(tauri_plugin_opener::init());
    // Android provides the native downloader and background playback service.
    #[cfg(target_os = "android")]
    let builder = builder
        .plugin(download::android_plugin())
        .plugin(playback::android_plugin());

    builder
        .invoke_handler(tauri::generate_handler![
            greet,
            download::download_audio,
            download::preview_audio,
            download::list_audio,
            #[cfg(target_os = "android")]
            playback::android_playback
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
