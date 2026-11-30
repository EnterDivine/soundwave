import { Button } from "@/components/ui/button"
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle, DrawerTrigger } from "@/components/ui/drawer"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { formatDuration, trackName } from "@/lib/utils"
import type { SavedPlaylist } from "@/lib/playlists"
import { PlayIcon, PlayPauseIcon, PlusIcon, TrashIcon } from "@phosphor-icons/react"
import { useParams } from "react-router"

function TrackDuration({ path }: { path: string }) {
  const [duration, setDuration] = useState<number>()

  useEffect(() => {
    const audio = new Audio()
    function readDuration() {
      if (Number.isFinite(audio.duration) && audio.duration >= 0) setDuration(audio.duration)
    }
    // Read the duration without playing the track.
    audio.preload = "metadata"
    audio.addEventListener("loadedmetadata", readDuration)
    audio.addEventListener("durationchange", readDuration)
    audio.src = convertFileSrc(path)
    return () => {
      audio.removeEventListener("loadedmetadata", readDuration)
      audio.removeEventListener("durationchange", readDuration)
      audio.removeAttribute("src")
      audio.load()
    }
  }, [path])

  return duration === undefined ? "—" : formatDuration(duration)
}

export default function Playlist({ playlists, library, onAdd, onRemove, onPlay }: {
  playlists: SavedPlaylist[]
  library: string[]
  onAdd: (id: string, path: string) => void
  onRemove: (id: string, path: string) => void
  onPlay: (path: string, queue: string[]) => void
}) {
  const { playlist: id } = useParams()
  const playlist = playlists.find((item) => item.id === id)
  if (!playlist) return <p className="p-[10%]">Playlist not found.</p>
  // Skip missing local files during playback while keeping their playlist entries visible.
  const queue = playlist.tracks.filter((path) => library.includes(path))
  const available = library.filter((path) => !playlist.tracks.includes(path))

  return (
    <div className="flex flex-col w-full h-full p-[10%]">
      <div className="mb-2 flex items-start justify-between gap-2">
        <h1 className="min-w-0 wrap-break-word font-black text-2xl">{playlist.name}</h1>
        <Drawer>
          <DrawerTrigger render={<Button variant="outline" />}><PlusIcon /> Add songs</DrawerTrigger>
          <DrawerContent className="mx-auto max-w-lg">
            <DrawerHeader>
              <DrawerTitle>Add songs</DrawerTitle>
              <DrawerDescription>Choose from downloaded music.</DrawerDescription>
            </DrawerHeader>
            <ul className="min-h-0 overflow-y-auto p-4">
              {available.map((path) => (
                <li key={path} className="flex items-center justify-between gap-2 border-b py-1">
                  <span className="truncate">{trackName(path)}</span>
                  <Button variant="ghost" size="icon" aria-label={`Add ${trackName(path)}`} onClick={() => onAdd(playlist.id, path)}><PlusIcon /></Button>
                </li>
              ))}
              {!available.length && <li className="text-sm text-muted-foreground">{library.length ? "All downloads are in this playlist." : "Download a song to add it here."}</li>}
            </ul>
          </DrawerContent>
        </Drawer>
      </div>
      <Table className="w-full">
        <TableHeader>
          <TableRow>
            <TableHead className="w-px"><PlayPauseIcon aria-label="Playback" /></TableHead>
            <TableHead className="w-full">Name</TableHead>
            <TableHead className="w-px">Duration</TableHead>
            <TableHead className="w-px"><span className="sr-only">Remove</span></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {playlist.tracks.map((path) => (
            <TableRow key={path}>
              <TableCell className="pl-0">
                <Button variant="outline" size="icon" aria-label={`Play ${trackName(path)}`} disabled={!queue.includes(path)} onClick={() => onPlay(path, queue)}><PlayIcon /></Button>
              </TableCell>
              <TableCell className="whitespace-normal">{trackName(path)}</TableCell>
              <TableCell className="text-right tabular-nums">{queue.includes(path) ? <TrackDuration path={path} /> : "—"}</TableCell>
              <TableCell>
                <Button variant="ghost" size="icon" aria-label={`Remove ${trackName(path)} from playlist`}
                  onClick={() => onRemove(playlist.id, path)}><TrashIcon /></Button>
              </TableCell>
            </TableRow>
          ))}
          {!playlist.tracks.length && <TableRow><TableCell colSpan={4} className="text-muted-foreground">No songs yet.</TableCell></TableRow>}
        </TableBody>
      </Table>
    </div>
  )
}
import { useEffect, useState } from "react"
import { convertFileSrc } from "@tauri-apps/api/core"
