import "./App.css";
import { DownloadSimpleIcon, MagnifyingGlassIcon, PlaylistIcon } from "@phosphor-icons/react";
import { ToggleGroupItem, ToggleGroup } from "./components/ui/toggle-group";
import { Route, Routes, useMatch, useNavigate } from "react-router";
import Download from "./pages/download";
import Playlists from "./pages/playlists";
import Search from "./pages/search";
import Playlist from "./pages/playlist/playlist";

function App() {
  const navigate = useNavigate();
  const isDownload = useMatch("/");
  const isPlaylists = useMatch("/playlists");
  const isSearch = useMatch("/search");
  const activePage = isDownload ? "/" : isPlaylists ? "/playlists" : isSearch ? "/search" : undefined;

  return (
      <main className="relative w-screen h-screen text-neutral-200 overflow-hidden">
        <Routes>
          <Route path="/" element={<Download />}/>
          <Route path="/playlists" element={<Playlists />}/>
          <Route path="/search" element={<Search />}/>
          <Route path="playlists/:playlist" element={<Playlist />} />
        </Routes>
        <div id="navigation" className="absolute bg-(--background) sticky flex flex-row items-center justify-center bottom-[1rem] left-[50%] -translate-x-[50%] border-1 border-neutral-950 rounded-xl w-fit max-w-full h-[5rem] inset-shadow-sm shadow-md shadow-black/50 inset-shadow-neutral-900 py-4 px-2">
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
        </div>
      </main>
  );
}

export default App;
