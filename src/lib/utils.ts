export { cn } from "cn"

export function trackName(path: string) {
  return (path.split(/[/\\]/).pop() ?? path)
    .replace(/\s\[[\w-]{11}\](?:\s\[(?:\d+kbps|wav)\])?\.(mp3|wav|ogg)$/i, "")
    .replace(/\.(mp3|wav|ogg)$/i, "")
}
