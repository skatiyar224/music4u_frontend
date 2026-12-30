import React, { useContext, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ListMusic, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { PlayerContext } from "../player/context/PlayerContext";
import { usePlaylist } from "../playlists/context/PlaylistContext";
import { useAuth } from "@/features/auth/context/AuthContext";

export default function AddToPlaylistModal() {
  const { playlistModalTarget, closeAddToPlaylist } = useContext(PlayerContext);
  const { playlists, addSongToPlaylist, addYoutubeToPlaylist, createPlaylist } = usePlaylist();
  const { isLoggedIn } = useAuth();
  const navigate = useNavigate();

  const [newName, setNewName] = useState("");
  const [busy, setBusy] = useState(false);

  if (!playlistModalTarget) return null;
  const { item, platform } = playlistModalTarget;
  const isVideo = platform === "video";

  const matchingPlaylists = (playlists || []).filter(
    (p) => p.platform === platform || p.platform === "mixed" || (!p.platform && !isVideo)
  );

  const handleAdd = async (playlistId) => {
    if (!isLoggedIn) {
      closeAddToPlaylist();
      navigate("/login");
      return;
    }
    setBusy(true);
    try {
      if (isVideo) await addYoutubeToPlaylist(playlistId, item.id);
      else await addSongToPlaylist(playlistId, item.id);
      toast.success(`Added "${item.name}" to playlist`);
      closeAddToPlaylist();
    } catch (e) {
      toast.error(e?.message || "Failed to add");
    } finally {
      setBusy(false);
    }
  };

  const handleQuickCreate = async (e) => {
    e.preventDefault();
    if (!newName.trim() || busy) return;
    if (!isLoggedIn) {
      closeAddToPlaylist();
      navigate("/login");
      return;
    }
    setBusy(true);
    try {
      const pid = await createPlaylist(newName.trim(), "", 1, platform);
      if (pid) {
        if (isVideo) await addYoutubeToPlaylist(pid, item.id);
        else await addSongToPlaylist(pid, item.id);
      }
      toast.success(`Created "${newName.trim()}" and added track`);
      setNewName("");
      closeAddToPlaylist();
    } catch (err) {
      toast.error(err?.message || "Could not create playlist");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/70 px-4 backdrop-blur-sm">
      <div className="absolute inset-0" onClick={closeAddToPlaylist} />
      <div className="relative z-10 w-full max-w-md rounded-2xl border border-white/15 bg-[#111319] p-5 text-white shadow-2xl">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/10">
          <div className="min-w-0">
            <h3 className="text-base font-bold">Add to {isVideo ? "Video" : "Audio"} Playlist</h3>
            <p className="truncate text-xs text-white/60">{item?.name}</p>
          </div>
          <button onClick={closeAddToPlaylist} className="rounded-full bg-white/10 p-1.5 hover:bg-white/20">
            <X className="h-4 w-4" />
          </button>
        </div>

        {!isLoggedIn ? (
          <div className="py-6 text-center">
            <p className="text-sm text-white/70">Login to save tracks to your playlists.</p>
            <button
              onClick={() => { closeAddToPlaylist(); navigate("/login"); }}
              className="mt-4 rounded-xl bg-white px-5 py-2 text-sm font-semibold text-black"
            >
              Login
            </button>
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            {/* Existing matching playlists */}
            <div className="max-h-56 space-y-1.5 overflow-y-auto pr-1">
              {matchingPlaylists.length === 0 ? (
                <p className="text-xs text-white/55">No {isVideo ? "video" : "audio"} playlists yet. Create one below.</p>
              ) : (
                matchingPlaylists.map((p) => (
                  <button
                    key={p.id}
                    disabled={busy}
                    onClick={() => handleAdd(p.id)}
                    className="flex w-full items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-left hover:bg-white/10 transition"
                  >
                    <span className="grid h-8 w-8 place-items-center rounded-lg bg-white/10">
                      <ListMusic className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{p.name}</p>
                      <p className="text-[11px] text-white/55">{p.songCount} items</p>
                    </div>
                    <Plus className="h-4 w-4 text-white/70" />
                  </button>
                ))
              )}
            </div>

            {/* Inline Quick Create */}
            <form onSubmit={handleQuickCreate} className="flex gap-2 border-t border-white/10 pt-3">
              <input
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder={`New ${isVideo ? "video" : "audio"} playlist name…`}
                className="flex-1 rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white outline-none focus:ring-2 ring-white/30"
              />
              <button
                type="submit"
                disabled={busy || !newName.trim()}
                className="rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-black hover:bg-white/90 disabled:opacity-50"
              >
                Create & Add
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
