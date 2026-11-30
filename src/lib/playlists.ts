export type SavedPlaylist = { id: string; name: string; tracks: string[] }

const storageKey = "soundwave.playlists"

// Recover saved playlists and skip entries with invalid fields.
export function loadPlaylists(): SavedPlaylist[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(storageKey) ?? "[]")
    return Array.isArray(saved) ? saved.filter((item): item is SavedPlaylist =>
      item != null && typeof item.id === "string" && typeof item.name === "string" &&
      Array.isArray(item.tracks) && item.tracks.every((track: unknown) => typeof track === "string")
    ) : []
  } catch {
    return []
  }
}

export function savePlaylists(playlists: SavedPlaylist[]) {
  localStorage.setItem(storageKey, JSON.stringify(playlists))
}
