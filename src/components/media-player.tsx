import { useEffect, useRef, useState } from "react"
import { convertFileSrc } from "@tauri-apps/api/core"
import { ArrowDownIcon, MusicNotesIcon, PauseIcon, PlayIcon, RepeatOnceIcon, SkipBackIcon, SkipForwardIcon, SpeakerHighIcon } from "@phosphor-icons/react"
import { Button } from "@/components/ui/button"
import { Drawer, DrawerClose, DrawerContent, DrawerDescription, DrawerTitle, DrawerTrigger } from "@/components/ui/drawer"
import { Slider } from "@/components/ui/slider"
import { Toggle } from "@/components/ui/toggle"
import { formatDuration, trackName } from "@/lib/utils"
import { useAndroidPlayback } from "@/lib/android-playback"

type MediaPlayerProps = {
  selection: { path: string; autoplay: boolean; queue?: string[] }
  tracks: string[]
  onSelect: (path: string, queue?: string[]) => void
}

export function MediaPlayer({ selection, tracks, onSelect }: MediaPlayerProps) {
  // Android uses native playback. Desktop uses the WebView audio element.
  const android = useAndroidPlayback(tracks)
  const audio = useRef<HTMLAudioElement>(null)
  const [desktopPlaying, setPlaying] = useState(false)
  const [desktopElapsed, setElapsed] = useState(0)
  const [desktopDuration, setDuration] = useState(0)
  const [desktopVolume, setVolume] = useState(1)
  const [desktopError, setError] = useState("")
  const [desktopRepeat, setRepeat] = useState(false)
  const queue = selection.queue ?? tracks
  const index = queue.indexOf(selection.path)
  const previous = index > 0 ? queue[index - 1] : undefined
  const next = queue[index + 1]
  const repeat = android ? (android.state?.repeat ?? false) : desktopRepeat
  const startAndroid = android?.start
  const playing = android ? (android.state?.playing ?? false) : desktopPlaying
  const elapsed = android ? (android.state?.position ?? 0) / 1000 : desktopElapsed
  const duration = android ? (android.state?.duration ?? 0) / 1000 : desktopDuration
  const volume = android ? (android.state?.volume ?? 1) : desktopVolume
  const error = android ? (android.error || android.state?.error) : desktopError
  const title = android?.state?.title ?? trackName(selection.path)
  const hasNext = android?.state?.path ? android.state.hasNext : !!next
  const hasPrevious = android?.state?.path ? android.state.hasPrevious || elapsed > 0 : !!previous || elapsed > 0

  useEffect(() => {
    // Starting a playlist replaces the native queue with that playlist.
    if (startAndroid && selection.autoplay && selection.queue) {
      startAndroid(selection.path, selection.queue, false)
      return
    }
    const element = audio.current
    if (!element || !selection.autoplay) return
    let active = true
    setError("")
    void element.play().catch((cause: DOMException) => {
      if (active && cause.name !== "AbortError" && cause.name !== "NotAllowedError") setError("Could not play this audio file.")
    })
    return () => { active = false }
  }, [selection, startAndroid])

  function togglePlayback() {
    if (android) {
      if (android.state?.path) void android.perform({ operation: playing ? "pause" : "play" })
      else android.start(selection.path, queue, !selection.queue)
      return
    }
    const element = audio.current
    if (!element) return
    if (element.paused) {
      setError("")
      void element.play().catch(() => setError("Could not play this audio file."))
    } else {
      element.pause()
    }
  }

  function playPrevious() {
    if (android) {
      if (android.state?.path) void android.perform({ operation: "previous" })
      else if (previous) android.start(previous, queue, !selection.queue)
      return
    }
    const element = audio.current
    if (element && (element.currentTime > 3 || !previous)) element.currentTime = 0
    else if (previous) onSelect(previous, selection.queue)
  }

  function playNext() {
    if (android?.state?.path) void android.perform({ operation: "next" })
    else if (next) {
      if (android) android.start(next, queue, !selection.queue)
      else onSelect(next, selection.queue)
    }
  }

  const playLabel = playing ? "Pause" : "Play"
  const PlayButtonIcon = playing ? PauseIcon : PlayIcon

  return (
    <Drawer showSwipeHandle>
      {!android && <audio ref={audio} src={convertFileSrc(selection.path)} loop={repeat}
        onLoadStart={() => { setElapsed(0); setDuration(0) }}
        onDurationChange={(event) => setDuration(Number.isFinite(event.currentTarget.duration) ? event.currentTarget.duration : 0)}
        onTimeUpdate={(event) => setElapsed(event.currentTarget.currentTime)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onError={() => { setPlaying(false); setError("Could not load this audio file.") }}
        onEnded={() => { setPlaying(false); if (next) onSelect(next, selection.queue) }}
      />}
      <div className="mx-auto flex w-full max-w-2xl items-center gap-1 rounded-2xl border bg-card p-1.5 shadow-lg">
        <DrawerTrigger render={<Button variant="ghost" className="h-11 min-w-0 flex-1 justify-start gap-3 px-2" />}>
          <span className="grid size-8 shrink-0 place-items-center rounded-lg text-white"><MusicNotesIcon /></span>
          <span className="min-w-0 truncate">{title}</span>
          <span className="sr-only">, open media controls</span>
        </DrawerTrigger>
        <Button size="icon-lg" variant="ghost" onClick={togglePlayback} aria-label={playLabel}><PlayButtonIcon weight="fill" /></Button>
        <Button size="icon-lg" variant="ghost" onClick={playNext} disabled={!hasNext} aria-label="Next track"><SkipForwardIcon weight="fill" /></Button>
      </div>
      {error && <p role="alert" className="mx-auto mt-1 max-w-2xl px-2 text-xs text-destructive">{error}</p>}
      <DrawerContent className="mx-auto max-w-lg !rounded-t-3xl border border-teal-300/15">
        <div className="overflow-y-auto px-6 pt-2 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-10">
          <div className="flex items-center justify-between">
            <DrawerDescription className="text-xs font-medium uppercase tracking-widest">Now playing</DrawerDescription>
            <DrawerClose render={<Button size="icon" variant="ghost" aria-label="Close media controls" />}><ArrowDownIcon /></DrawerClose>
            </div>
          <div aria-hidden="true" className="mx-auto my-4 grid aspect-square w-[min(48vw,29dvh,14rem)] place-items-center rounded-3xl border border-neutral-800 bg-linear-to-br from-neutral-800 to-neutral-950 text-white">
            <MusicNotesIcon size="38%" weight="duotone" />
          </div>
          <DrawerTitle className="mb-5 text-center text-lg font-semibold wrap-break-word">{title}</DrawerTitle>
          {error && <p className="mb-3 text-center text-sm text-destructive">{error}</p>}
          <div data-base-ui-swipe-ignore className="space-y-2">
            <Slider aria-label="Playback position" value={[Math.min(elapsed, duration)]} max={duration || 1} step={0.1} disabled={!duration}
              onValueChange={(values) => {
                const value = typeof values === "number" ? values : values[0]
                if (android) void android.perform({ operation: "seek", milliseconds: Math.round(value * 1000) })
                else if (audio.current) {
                  audio.current.currentTime = value
                  setElapsed(value)
                }
              }} />
            <div className="flex justify-between text-xs text-muted-foreground tabular-nums"><span>{formatDuration(elapsed)}</span><span>{formatDuration(duration)}</span></div>
          </div>
          <div className="my-4 flex items-center justify-center gap-5">
            <Button size="icon-lg" variant="ghost" aria-label="Previous track" onClick={playPrevious} disabled={!hasPrevious}><SkipBackIcon weight="fill" /></Button>
            <Button size="icon-lg" className="size-12 rounded-full text-neutral-950" aria-label={playLabel} onClick={togglePlayback}><PlayButtonIcon className="size-5" weight="fill" /></Button>
            <Button size="icon-lg" variant="ghost" aria-label="Next track" onClick={playNext} disabled={!hasNext}><SkipForwardIcon weight="fill" /></Button>
            <Toggle aria-label="Repeat song" pressed={repeat} onPressedChange={(enabled) => {
              if (android) void android.perform({ operation: "repeat", enabled })
              else setRepeat(enabled)
            }}><RepeatOnceIcon /></Toggle>
          </div>
          <div data-base-ui-swipe-ignore className="flex items-center gap-3 text-muted-foreground">
            <SpeakerHighIcon className="size-4 shrink-0" aria-hidden="true" />
            <Slider aria-label="Volume" value={[volume * 100]}
              onValueChange={(values) => {
                const value = typeof values === "number" ? values : values[0]
                if (android) void android.perform({ operation: "volume", level: value / 100 })
                else if (audio.current) {
                  audio.current.volume = value / 100
                  setVolume(value / 100)
                }
              }} />
          </div>
        </div>
      </DrawerContent>
    </Drawer>
  )
}
