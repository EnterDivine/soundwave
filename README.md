# Soundwave

Soundwave downloads audio from YouTube links and organizes it into local playlists for offline playback.

## The Problem

Keeping track of audio across individual video links makes it hard to organize and replay offline, and Android's native file explorer is not the best when it comes to listening to music. Soundwave aims to put downloading, playlist management, and playback in one app.

## How It Works

Paste a YouTube link on the Download screen. The React interface calls Tauri commands to preview video metadata or download and convert the audio with yt-dlp and FFmpeg. The app lists the downloaded files when you add tracks to a playlist and saves playlist names and track paths in local storage. Desktop playback uses the webview audio player. Android uses a native Media3 service for background playback and system media controls.

![Original Soundwave system diagram](./Soundwave.png)

The diagram shows the original plan. The current app uses direct YouTube links for downloads and stores track paths in localStorage. In-app YouTube search is still on the roadmap.

## Tech Stack

| Area | Technologies |
| --- | --- |
| Languages | TypeScript, Rust, Kotlin |
| Frontend | React, React Router, Vite, Tailwind CSS, shadcn/ui, Base UI, Phosphor Icons |
| Native app | Tauri 2, Serde, AndroidX Media3 (ExoPlayer and MediaSession) |
| External tools | yt-dlp, FFmpeg and ffprobe, youtubedl-android, Android SDK and Gradle |
| Data storage | Audio files in the local filesystem, Android exports in Music/Soundwave, and playlist data in webview localStorage |

## Setup

### Android
- Download the latest APK from the Releases tab
- On your Android phone, simply open the .APK as you would with any other APK.

### Windows desktop

1. Install Git, Node.js 24 or 26 with npm, and stable Rust with rustup. Install Microsoft C++ Build Tools with the **Desktop development with C++** workload and the Microsoft Edge WebView2 Runtime. [Tauri Windows prerequisites](https://v2.tauri.app/start/prerequisites/#windows)
2. Install FFmpeg and make both ffmpeg and ffprobe available on PATH. Open a new PowerShell window and check both commands. The Windows development build uses the yt-dlp.exe included in the repository. [FFmpeg downloads](https://ffmpeg.org/download.html)

   ~~~powershell
   ffmpeg -version
   ffprobe -version
   ~~~

3. Clone the repo, install the locked npm dependencies, and start the desktop app. The first launch also builds the Rust backend.

   ~~~powershell
   git clone https://github.com/EnterDivine/soundwave.git
   cd soundwave
   npm ci
   npm run tauri dev
   ~~~


### Building your own APK
1. Install Git, Node.js 24 or 26 with npm, stable Rust with rustup, and Android Studio. Use Android Studio's bundled JDK or JDK 17. In SDK Manager, install Android SDK Platform 37, SDK Build-Tools 36.0.0, Platform-Tools, Command-line Tools, and NDK 29.0.13846066. [Tauri Android prerequisites](https://v2.tauri.app/start/prerequisites/#android)
2. Set JAVA_HOME to the JDK, ANDROID_HOME to the SDK, and NDK_HOME to the SDK's ndk/29.0.13846066 directory. Add the SDK's platform-tools directory to PATH. Start an Android emulator or connect a device with USB debugging enabled. Confirm that adb devices lists it as a device.
3. Run the following from a fresh terminal. If you already cloned the repo, start in its root and skip the first two commands. Use the Rust target that matches your device or emulator.

   ~~~sh
   git clone https://github.com/EnterDivine/soundwave.git
   cd soundwave
   npm ci
   rustup target add aarch64-linux-android x86_64-linux-android
   adb devices
   npm run tauri android dev
   ~~~

   Select the connected device if prompted. The Android project is checked in, and Gradle supplies the Android downloader and FFmpeg.

### Example run

1. On the Download screen, paste a YouTube URL you have permission to download. For example, if your video is titled **Soundwave Test**, paste its watch URL in the form https://www.youtube.com/watch?v=VIDEO_ID, replacing VIDEO_ID with its actual ID.
2. Click **Check YouTube link** to preview the title, uploader, and thumbnail. Select **MP3** and **128 kb/s**, then click **Convert**.
3. A successful run shows **Audio downloaded**. For a video titled **Soundwave Test**, the output filename follows the pattern **Soundwave Test [VIDEO_ID] [128kbps].mp3**. On Windows, the file is in **Downloads/Soundwave**. On Android, a copy appears in **Music/Soundwave**.
4. Open **Playlists**, select **New playlist**, enter **Offline Mix**, and select **Create**. Select **Add songs**, add the downloaded track, and select it to play it.

## Roadmap

- [x] Build the download, playlist, and player screens.
- [x] Preview YouTube links and download audio as MP3, WAV, Ogg Vorbis, or Opus.
- [x] Create playlists, add downloaded tracks, and save playlists between launches.
- [x] Implement desktop playback and Android background playback with system media controls.
- [ ] Add in-app YouTube search.
- [ ] Add MP4 downloads.
- [ ] Explore support for Spotify, Apple Music, and YouTube Music.

## Demo

Video walkthrough: https://www.dropbox.com/scl/fi/j9ebth00owhso34x1wht8/202611292304.mp4?rlkey=mtlxdimnyrmyqvbfecen0phzw&st=mvxepvdd&dl=0 
