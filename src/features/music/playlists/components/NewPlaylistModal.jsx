import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { usePlaylist } from "../context/PlaylistContext";
import { usePlatformMode } from "@/features/music/context/PlatformModeContext";

const NewPlaylistModal = ({ open, onClose }) => {
  const { createPlaylist } = usePlaylist();
  const { mode } = usePlatformMode();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  const [platform, setPlatform] = useState(mode || "audio");
  const [busy, setBusy] = useState(false);

  if (!open) return null;

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim() || busy) return;
    setBusy(true);
    try {
      const id = await createPlaylist(name.trim(), desc.trim(), 1, platform);
      toast.success("Playlist created");
      setName("");
      setDesc("");
      onClose?.();
      if (id) navigate(`/playlist/${id}`);
    } catch (err) {
      toast.error(err?.message || "Failed to create playlist");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-60">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <div className="absolute left-1/2 top-1/2 w-[90vw] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-white/10 bg-[#121212] text-white p-5">
        <h3 className="text-xl font-semibold">Create Playlist</h3>
        <form onSubmit={onSubmit} className="mt-4 space-y-4">
          <div>
            <label className="block text-sm mb-1">Playlist Type</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setPlatform("audio")}
                className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                  platform === "audio"
                    ? "border-white bg-white text-black"
                    : "border-white/15 bg-white/5 text-white/75 hover:bg-white/10"
                }`}
              >
                Audio Songs
              </button>
              <button
                type="button"
                onClick={() => setPlatform("video")}
                className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                  platform === "video"
                    ? "border-white bg-white text-black"
                    : "border-white/15 bg-white/5 text-white/75 hover:bg-white/10"
                }`}
              >
                YouTube Videos
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm mb-1">Name</label>
            <input
              autoFocus
              className="w-full px-3 py-2 rounded bg-black/40 border border-white/10 outline-none"
              placeholder="My Playlist"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm mb-1">Description (optional)</label>
            <textarea
              className="w-full px-3 py-2 rounded bg-black/40 border border-white/10 outline-none"
              rows={3}
              placeholder="Describe your vibe…"
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded bg-white/10 hover:bg-white/15">
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy || !name.trim()}
              className="px-4 py-2 rounded bg-white text-black font-semibold hover:bg-white/90 disabled:opacity-50"
            >
              {busy ? "Creating…" : "Create"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default NewPlaylistModal;
