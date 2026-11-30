import "./App.css";
import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { DownloadSimpleIcon, MagnifyingGlassIcon, PlaylistIcon } from "@phosphor-icons/react";
import { ToggleGroupItem, ToggleGroup } from "./components/ui/toggle-group";
import { Route, Routes, useMatch, useNavigate } from "react-router";
import Download from "./pages/download";
import Playlists from "./pages/playlists";
import Search from "./pages/search";
import Playlist from "./pages/playlist/playlist";
import { MediaPlayer } from "./components/media-player";
import { loadPlaylists, savePlaylists } from "./lib/playlists";

function App() {
  const [tracks, setTracks] = useState<string[]>([]);
  const [libraryError, setLibraryError] = useState("");
  const [selection, setSelection] = useState<{ path: string; autoplay: boolean; queue?: string[] }>();
  const [playlists, setPlaylists] = useState(loadPlaylists);
  const navigate = useNavigate();
  const isDownload = useMatch("/");
  const isPlaylists = useMatch("/playlists");
  const isSearch = useMatch("/search");
  const activePage = isDownload ? "/" : isPlaylists ? "/playlists" : isSearch ? "/search" : undefined;

  // Merge the startup library with tracks downloaded while it loads.
  useEffect(() => {
    let active = true;
    void invoke<string[]>("list_audio").then((paths) => {
      if (active) {
        setTracks((current) => [...new Set([...current, ...paths])]);
        if (paths[0]) setSelection((current) => current ?? { path: paths[0], autoplay: false });
      }
    }).catch((error: unknown) => {
      if (active) setLibraryError(String(error));
    });
    return () => { active = false; };
  }, []);

  // Save playlist membership whenever it changes.
  useEffect(() => { savePlaylists(playlists); }, [playlists]);

  // A playlist supplies its own playback order.
  function onSelect(path: string, queue?: string[]) {
    setSelection({ path, autoplay: true, queue });
  }

  function createPlaylist(name: string) {
    const id = Array.from(crypto.getRandomValues(new Uint32Array(4)), (value) => value.toString(16).padStart(8, "0")).join("");
    setPlaylists((items) => [...items, { id, name, tracks: [] }]);
    return id;
  }

  function addToPlaylist(id: string, path: string) {
    setPlaylists((items) => items.map((item) => item.id === id && !item.tracks.includes(path)
      ? { ...item, tracks: [...item.tracks, path] }
      : item));
  }

  // Remove only the playlist entry so the download can be added again.
  function removeFromPlaylist(id: string, path: string) {
    setPlaylists((items) => items.map((item) => item.id === id
      ? { ...item, tracks: item.tracks.filter((track) => track !== path) }
      : item));
  }

  function addTrack(path: string) {
    setTracks((current) => [path, ...current.filter((item) => item !== path)]);
    setSelection((current) => current ?? { path, autoplay: false });
  }

  return (
    <main className="flex h-dvh flex-col overflow-hidden text-neutral-200">
      <div className="min-h-0 flex-1 overflow-y-auto">
        <Routes>
          <Route path="/" element={<Download libraryError={libraryError} onAudioDownloaded={addTrack} />}/>
          <Route path="/playlists" element={<Playlists playlists={playlists} onCreate={createPlaylist} />}/>
          <Route path="/search" element={<Search />}/>
          <Route path="playlists/:playlist" element={<Playlist playlists={playlists} library={tracks} onAdd={addToPlaylist} onRemove={removeFromPlaylist} onPlay={onSelect} />} />
        </Routes>
      </div>
      <footer className="flex shrink-0 flex-col gap-2 bg-background px-4 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        {selection && <MediaPlayer selection={selection} tracks={tracks} onSelect={onSelect} />}
        <nav id="navigation" aria-label="Main" className="mx-auto flex w-fit max-w-full items-center justify-center rounded-xl border border-neutral-900 px-2 py-1">
          <ToggleGroup
            aria-label="Page navigation"
            className="w-fit"
            spacing={2}
            value={activePage ? [activePage] : []}
            onValueChange={([nextPage]) => {
              if (nextPage && nextPage !== activePage) void navigate(nextPage);
            }}
          >
            <ToggleGroupItem value="/playlists" aria-label="Playlists" variant="outline" className="outline-none border-none aria-pressed:bg-transparent aria-pressed:inset-shadow-[0_4px_10px_2px] aria-pressed:inset-shadow-black aspect-square p-4 w-fit h-fit">
              <PlaylistIcon weight="light" className="size-[1.5rem]" />
            </ToggleGroupItem>
            <ToggleGroupItem value="/" aria-label="Downloads" variant="outline" className="outline-none border-none aria-pressed:bg-transparent aria-pressed:inset-shadow-[0_4px_10px_2px] aria-pressed:inset-shadow-black aspect-square p-4 w-fit h-fit">
              <DownloadSimpleIcon weight="light" className="size-[1.5rem]" />
            </ToggleGroupItem>
            <ToggleGroupItem value="/search" aria-label="Search" variant="outline" className="outline-none border-none aria-pressed:bg-transparent aria-pressed:inset-shadow-[0_4px_10px_2px] aria-pressed:inset-shadow-black aspect-square p-4 w-fit h-fit">
              <MagnifyingGlassIcon weight="light" className="size-[1.5rem]" />
            </ToggleGroupItem>
          </ToggleGroup>
        </nav>
      </footer>
    </main>
  );
}

export default App;
