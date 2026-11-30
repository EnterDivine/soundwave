import java.util.Properties
import org.gradle.api.file.DirectoryProperty
import org.gradle.api.tasks.InputDirectory
import org.gradle.api.tasks.OutputDirectory
import org.gradle.api.tasks.TaskAction
import org.jetbrains.kotlin.gradle.dsl.JvmTarget

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("rust")
}

val tauriProperties = Properties().apply {
    val propFile = file("tauri.properties")
    if (propFile.exists()) {
        propFile.inputStream().use { load(it) }
    }
}

val downloaderVersion = "0.18.1"

android {
    compileSdk = 37
    ndkVersion = "29.0.13846066"
    namespace = "com.divine.soundwave"
    defaultConfig {
        manifestPlaceholders["usesCleartextTraffic"] = "false"
        applicationId = "com.divine.soundwave"
        minSdk = 24
        targetSdk = 37
        versionCode = tauriProperties.getProperty("tauri.android.versionCode", "1").toInt()
        versionName = tauriProperties.getProperty("tauri.android.versionName", "1.0")
    }
    buildTypes {
        getByName("debug") {
            manifestPlaceholders["usesCleartextTraffic"] = "true"
            isDebuggable = true
            isJniDebuggable = true
            isMinifyEnabled = false
            packaging {
                jniLibs.keepDebugSymbols.add("*/arm64-v8a/*.so")
                jniLibs.keepDebugSymbols.add("*/armeabi-v7a/*.so")
                jniLibs.keepDebugSymbols.add("*/x86/*.so")
                jniLibs.keepDebugSymbols.add("*/x86_64/*.so")
            }
        }
        getByName("release") {
            optimization {
               enable = true
            }
            proguardFiles(
                *fileTree(".") {
                  include("**/*.pro")
                  exclude("build/**")
                }.files.toTypedArray()
            )
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_1_8
        targetCompatibility = JavaVersion.VERSION_1_8
    }
    buildFeatures {
        buildConfig = true
    }
    packaging {
        jniLibs.useLegacyPackaging = true
        jniLibs.keepDebugSymbols.add("**/lib*.zip.so")
    }
}

// The published FFmpeg payload needs the NDK C++ runtime for librubberband.
abstract class StageFfmpegRuntime : DefaultTask() {
    @get:InputDirectory
    abstract val sysrootLibraries: DirectoryProperty

    @get:OutputDirectory
    abstract val output: DirectoryProperty

    @TaskAction
    fun stage() {
        val libraryDir = sysrootLibraries.get().asFile
        val generatedDir = output.get().asFile
        val ndkAbiNames = mapOf(
            "arm64-v8a" to "aarch64-linux-android",
            "armeabi-v7a" to "arm-linux-androideabi",
            "x86" to "i686-linux-android",
            "x86_64" to "x86_64-linux-android",
        )
        ndkAbiNames.forEach { (abi, triple) ->
            libraryDir.resolve("$triple/libc++_shared.so")
                .copyTo(generatedDir.resolve("$abi/libc++_shared.so"), overwrite = true)
        }
    }
}

// Add the staged C++ runtime to the APK's native libraries.
val ffmpegRuntimeDir = layout.buildDirectory.dir("generated/ffmpeg-runtime")
val stageFfmpegRuntime = tasks.register<StageFfmpegRuntime>("stageFfmpegRuntime") {
    sysrootLibraries.set(androidComponents.sdkComponents.ndkDirectory.map { ndk ->
        val prebuiltDir = ndk.dir("toolchains/llvm/prebuilt")
        val host = prebuiltDir.asFile.listFiles()?.singleOrNull { it.isDirectory }
            ?: error("Could not locate the Android NDK host toolchain.")
        prebuiltDir.dir("${host.name}/sysroot/usr/lib")
    })
    output.set(ffmpegRuntimeDir)
}
android.sourceSets.getByName("main").jniLibs.srcDir(ffmpegRuntimeDir.get().asFile)
tasks.named("preBuild").configure {
    dependsOn(stageFfmpegRuntime)
}

kotlin {
    compilerOptions {
        jvmTarget = JvmTarget.JVM_1_8
    }
}

rust {
    rootDirRel = "../../../"
}

dependencies {
    implementation("androidx.media3:media3-exoplayer:1.11.1")
    implementation("androidx.media3:media3-session:1.11.1")
    implementation("io.github.junkfood02.youtubedl-android:library:$downloaderVersion")
    implementation("io.github.junkfood02.youtubedl-android:ffmpeg:$downloaderVersion")
    implementation("androidx.webkit:webkit:1.14.0")
    implementation("androidx.appcompat:appcompat:1.7.1")
    implementation("androidx.activity:activity-ktx:1.10.1")
    implementation("com.google.android.material:material:1.12.0")
    implementation("androidx.lifecycle:lifecycle-process:2.10.0")
    testImplementation("junit:junit:4.13.2")
    androidTestImplementation("androidx.test.ext:junit:1.1.4")
    androidTestImplementation("androidx.test.espresso:espresso-core:3.5.0")
}

apply(from = file("tauri.build.gradle.kts"))
