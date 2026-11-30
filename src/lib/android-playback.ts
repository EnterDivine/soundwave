import { useCallback, useEffect, useMemo, useState } from "react"
import { invoke } from "@tauri-apps/api/core"
import { trackName } from "./utils"

const isAndroid = /Android/i.test(navigator.userAgent)
type Track = { path: string; title: string }
type PlaybackState = {
  path?: string
  title?: string
  playing: boolean
  position: number
  duration: number
  volume: number
  hasNext: boolean
  hasPrevious: boolean
  error?: string
}

type Request =
  | { operation: "status" | "play" | "pause" | "next" | "previous" }
  | { operation: "start"; tracks: Track[]; index: number }
  | { operation: "sync"; tracks: Track[] }
  | { operation: "seek"; milliseconds: number }
  | { operation: "volume"; level: number }

function command(request: Request) {
  return invoke<PlaybackState>("android_playback", { request })
}

export function useAndroidPlayback(paths: string[]) {
  const [state, setState] = useState<PlaybackState>()
  const [error, setError] = useState("")
  const tracks = useMemo(() => paths.map((path) => ({ path, title: trackName(path) })), [paths])
  const hasQueue = !!state?.path

  const perform = useCallback(async (request: Request) => {
    try {
      const updated = await command(request)
      setState(updated)
      setError("")
    } catch (cause) {
      setError(String(cause))
    }
  }, [])

  useEffect(() => {
    if (!isAndroid) return
    let active = true
    let pending = false
    async function refresh() {
      if (document.hidden || pending) return
      pending = true
      try {
        const updated = await command({ operation: "status" })
        if (active) setState(updated)
      } catch (cause) {
        if (active) setError(String(cause))
      } finally {
        pending = false
      }
    }
    void refresh()
    const interval = window.setInterval(refresh, 500)
    document.addEventListener("visibilitychange", refresh)
    return () => {
      active = false
      window.clearInterval(interval)
      document.removeEventListener("visibilitychange", refresh)
    }
  }, [])

  useEffect(() => {
    if (isAndroid && hasQueue) void perform({ operation: "sync", tracks })
  }, [hasQueue, perform, tracks])

  function start(path: string) {
    const index = tracks.findIndex((track) => track.path === path)
    if (index >= 0) void perform({ operation: "start", tracks, index })
  }

  return isAndroid ? { state, error, perform, start } : null
}
