import { Button } from "@/components/ui/button"
import { ButtonGroup } from "@/components/ui/button-group"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ArrowsCounterClockwiseIcon, CheckCircleIcon } from "@phosphor-icons/react"

const sample_formats = [{label: "MP3", value: "mp3"}, {label: "WAV", value: "wav"}, {label: "OGG", value: "ogg"}, {label: "Opus", value: "opus"},]
const sample_bitrate = [{label: "96kb/s", value: "96"}, {label: "128kb/s", value: "128"}, {label: "256kb/s", value: "256"},]
type Preview = { title: string | null; uploader: string | null; thumbnail: string | null; duration: number | null }

const Download = ({ onAudioDownloaded, libraryError }: { onAudioDownloaded: (path: string) => void; libraryError: string }) => {
  const [url, setUrl] = useState("")
  const [format, setFormat] = useState("mp3")
  const [bitrate, setBitrate] = useState("128")
  const [preview, setPreview] = useState<Preview>()
  const [busy, setBusy] = useState<"preview" | "convert">()
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")

  // Fetch link details for the preview card without downloading the track.
  async function checkLink() {
    if (busy || !url.trim()) return
    setBusy("preview")
    setError("")
    setMessage("")
    setPreview(undefined)
    try {
      setPreview(await invoke<Preview>("preview_audio", { url: url.trim() }))
    } catch (cause) {
      setError(String(cause))
    } finally {
      setBusy(undefined)
    }
  }

  // Convert the selected format and register the finished file with the library.
  async function convert(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy || !url.trim()) return
    setBusy("convert")
    setError("")
    setMessage("")
    try {
      const path = await invoke<string>("download_audio", {
        url: url.trim(), format, bitrateKbps: format === "wav" ? null : Number(bitrate),
      })
      onAudioDownloaded(path)
      setMessage("Audio downloaded")
    } catch (cause) {
      setError(String(cause))
    } finally {
      setBusy(undefined)
    }
  }

  // Estimate compressed size from duration and bitrate.
  const estimatedSize = preview?.duration && format !== "wav"
    ? ((preview.duration * Number(bitrate)) / 8000).toFixed(1)
    : "—"

  return (
    <form onSubmit={convert} className="flex flex-col gap-2 items-center justify-center w-full p-[10%] min-h-full">
      <label className="w-full items-end font-black text-2xl border-b-1 border-neutral-900 mb-2">
        Download music
      </label>
      <ButtonGroup className="w-full mb-4">
        <Input value={url} aria-label="YouTube link" disabled={!!busy} onChange={(event) => {
          setUrl(event.target.value)
          setPreview(undefined)
          setMessage("")
          setError("")
        }} placeholder="https://www.youtube.com/watch?v=..." className="focus-visible:ring-0 focus-visible:outline-0" />
        <Button type="button" variant="outline" className="rounded-l-none" disabled={!!busy || !url.trim()} onClick={checkLink} aria-label="Check YouTube link">
          <CheckCircleIcon />
        </Button>
      </ButtonGroup>

      <div className="border-2 rounded-lg border-neutral-900 p-2 flex flex-col items-center justify-center gap-2 w-full h-fit bg-neutral-950">
        <div className="flex items-center justify-center w-full aspect-square border-1 border-neutral-800 rounded-lg bg-neutral-900">
          {preview?.thumbnail
            ? <img src={preview.thumbnail} alt="" className="size-full rounded-lg object-cover" />
            : busy === "preview" ? "Checking link…" : "placeholder music thumbnail"}
        </div>
        <div className="flex flex-row w-full h-fit items-center justify-between">
          <div className="flex flex-col w-fit max-w-[80%]">
            <p className="font-black text-lg">
              {preview?.title ?? "Placeholder Music Title"}
            </p>
            <p className="text-md font-light text-neutral-300">
              {preview?.uploader ?? "John Doe"}
            </p>
          </div>
          <div className="flex flex-col items-center justify-center w-[20%] aspect-square border-1 border-neutral-900 rounded-lg">
            <p className="text-lg font-black">
              {preview ? estimatedSize : "20"}
            </p>
            <p className="text-xs font-light">
              {preview && estimatedSize !== "—" ? "Est. MB" : "MB"}
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-row gap-2 w-full h-fit">
        <Select items={sample_formats} value={format} onValueChange={(value) => value && setFormat(value)} disabled={!!busy}>
          <SelectTrigger aria-label="Format" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectLabel className="bg-transparent hover:bg-neutral-800">
                Format
              </SelectLabel>
              {sample_formats.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
        <Select items={sample_bitrate} value={bitrate} onValueChange={(value) => value && setBitrate(value)} disabled={!!busy || format === "wav"}>
          <SelectTrigger aria-label="Bitrate" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectLabel className="bg-transparent hover:bg-neutral-800">
                Bitrate
              </SelectLabel>
              {sample_bitrate.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      </div>
      <Button type="submit" disabled={!!busy || !url.trim()} className="flex flex-row gap-4 w-full">
        {busy === "convert" ? "Converting…" : "Convert"}
        <ArrowsCounterClockwiseIcon />
      </Button>
      {error && <p role="alert" className="w-full break-words text-sm text-destructive">{error}</p>}
      {libraryError && <p role="alert" className="w-full break-words text-sm text-destructive">{libraryError}</p>}
      {message && <p role="status" className="w-full text-sm">{message}</p>}
    </form>
  )
}

export default Download
import { useState, type FormEvent } from "react"
import { invoke } from "@tauri-apps/api/core"
