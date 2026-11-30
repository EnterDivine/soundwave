export { cn } from "cn"

export function formatDuration(seconds: number) {
  const whole = Math.floor(seconds)
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`
}

// Strip download identifiers and encoding suffixes from display names.
export function trackName(path: string) {
  return (path.split(/[/\\]/).pop() ?? path)
    .replace(/\s\[[\w-]{11}\](?:\s\[(?:(?:opus-)?\d+kbps|wav)\])?\.(mp3|wav|ogg|opus)$/i, "")
    .replace(/\.(mp3|wav|ogg|opus)$/i, "")
}
