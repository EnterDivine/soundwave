import { useState, type FormEvent } from "react"
import { Button } from "@/components/ui/button"
import { ButtonGroup } from "@/components/ui/button-group"
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle, DrawerTrigger } from "@/components/ui/drawer"
import { Input } from "@/components/ui/input"
import type { SavedPlaylist } from "@/lib/playlists"
import { ListMagnifyingGlassIcon, PlusIcon } from "@phosphor-icons/react"
import { Link, useNavigate } from "react-router"

export default function Playlists({ playlists, onCreate }: {
  playlists: SavedPlaylist[]
  onCreate: (name: string) => string
}) {
  const [query, setQuery] = useState("")
  const [name, setName] = useState("")
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const visible = playlists.filter((playlist) => playlist.name.toLowerCase().includes(query.trim().toLowerCase()))

  // Open the new playlist so songs can be added immediately.
  function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!name.trim()) return
    const id = onCreate(name.trim())
    setName("")
    setOpen(false)
    void navigate(`/playlists/${id}`)
  }

  return (
    <div className="flex flex-col w-full h-full p-[10%]">
      <div className="mb-4 flex items-center justify-between gap-2">
        <h1 className="font-black text-2xl">Playlists</h1>
        <Drawer open={open} onOpenChange={setOpen}>
          <DrawerTrigger render={<Button variant="outline" />}>
            <PlusIcon /> New playlist
          </DrawerTrigger>
          <DrawerContent className="mx-auto max-w-lg">
            <DrawerHeader>
              <DrawerTitle>New playlist</DrawerTitle>
              <DrawerDescription>Name your playlist.</DrawerDescription>
            </DrawerHeader>
            <form onSubmit={create} className="flex gap-2 p-4">
              <Input aria-label="Playlist name" value={name} onChange={(event) => setName(event.target.value)} required maxLength={80} />
              <Button type="submit" disabled={!name.trim()}>Create</Button>
            </form>
          </DrawerContent>
        </Drawer>
      </div>
      <ButtonGroup className="w-full mb-4">
        <Input aria-label="Search playlists" value={query} onChange={(event) => setQuery(event.target.value)} className="focus-visible:ring-0 focus-visible:outline-0" />
        <Button variant="outline" className="rounded-l-none" aria-hidden="true" tabIndex={-1}><ListMagnifyingGlassIcon /></Button>
      </ButtonGroup>

      <div className="grid w-full h-full content-start grid-cols-2 gap-1 overflow-y-auto rounded-lg border-1 border-neutral-900 p-1">
        {visible.map((playlist) => (
          <Link key={playlist.id} to={`/playlists/${playlist.id}`} className="min-w-0 h-fit border-1 border-neutral-900 rounded-lg p-1">
            <div className="grid w-full aspect-square place-items-center bg-neutral-900 rounded-lg">
              <span className="text-[clamp(1rem,10cqw,3rem)]">
                {playlist.name.split(/\s+/).slice(0, 2).map((word) => Array.from(word)[0]).join("").toUpperCase()}
              </span>
            </div>
            <p className="truncate">{playlist.name}</p>
          </Link>
        ))}
        {!visible.length && <p className="col-span-2 p-2 text-sm text-muted-foreground">{query.trim() ? "No matching playlists." : "No playlists yet."}</p>}
      </div>
    </div>
  )
}
