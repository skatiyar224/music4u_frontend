import React, { useEffect, useState, useContext, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Search, Headphones, Tv, Music2, Youtube, ListMusic, X, Sparkles } from "lucide-react";
import { listSongs, listYoutubeSongs } from "@/features/music/lib/api";
import { normalizeAudioItem, normalizeVideoItem } from "@/features/music/services/recommendationApi";
import { PlayerContext } from "../player/context/PlayerContext";
import { useVideoPlayer } from "../context/VideoPlayerContext";
import { usePlatformMode } from "../context/PlatformModeContext";
import { usePlaylist } from "../playlists/context/PlaylistContext";

export default function CommandPalette({ open, onClose }) {
  const navigate = useNavigate();
  const { playAudioQueue } = useContext(PlayerContext);
  const { openVideo } = useVideoPlayer();
  const { setMode } = usePlatformMode();
  const { playlists } = usePlaylist();

  const [q, setQ] = useState("");
  const [songs, setSongs] = useState([]);
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    setQ("");
    setTimeout(() => inputRef.current?.focus(), 20);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onEsc = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    let alive = true;
    const t = setTimeout(async () => {
      setLoading(true);
      try {
        const [s, v] = await Promise.all([listSongs(q.trim()), listYoutubeSongs(q.trim())]);
        if (!alive) return;
        setSongs((s || []).map(normalizeAudioItem).filter((x) => x?.id && x?.file).slice(0, 6));
        setVideos((v || []).map(normalizeVideoItem).filter((x) => x?.id && x?.videoId).slice(0, 6));
      } finally {
        if (alive) setLoading(false);
      }
    }, 180);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [q, open]);

  if (!open) return null;

  const matchedPlaylists = (playlists || [])
    .filter((p) => !q.trim() || (p.name || "").toLowerCase().includes(q.trim().toLowerCase()))
    .slice(0, 4);

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center bg-black/75 px-4 pt-16 sm:pt-24 backdrop-blur-sm">
      <div className="absolute inset-0" onClick={onClose} />
      <div className="relative z-10 w-full max-w-2xl overflow-hidden rounded-2xl border border-white/15 bg-[#0e1015] text-white shadow-2xl">
        {/* Search Input */}
        <div className="flex items-center gap-3 border-b border-white/10 px-4 py-3.5">
          <Search className="h-4 w-4 text-white/50 shrink-0" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Quick jump to any audio song, podcast, storytelling, video, or playlist…"
            className="flex-1 bg-transparent text-sm text-white placeholder:text-white/40 outline-none"
          />
          <kbd className="hidden sm:inline-block rounded border border-white/15 bg-white/5 px-1.5 py-0.5 text-[10px] text-white/60">
            ESC
          </kbd>
          <button onClick={onClose} className="rounded-lg p-1 hover:bg-white/10">
            <X className="h-4 w-4 text-white/60" />
          </button>
        </div>

        {/* Quick Mode Actions */}
        <div className="flex flex-wrap items-center gap-2 border-b border-white/10 bg-white/[0.02] px-4 py-2 text-xs">
          <button
            onClick={() => { setMode("audio"); navigate("/"); onClose(); }}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 hover:bg-white/15"
          >
            <Headphones className="h-3.5 w-3.5" /> Switch to Audio Mode
          </button>
          <button
            onClick={() => { setMode("video"); navigate("/"); onClose(); }}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 hover:bg-white/15"
          >
            <Tv className="h-3.5 w-3.5" /> Switch to Video Mode
          </button>
          <button
            onClick={() => { navigate("/liked"); onClose(); }}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 hover:bg-white/15"
          >
            <Sparkles className="h-3.5 w-3.5" /> Liked Collection
          </button>
        </div>

        {/* Results */}
        <div className="max-h-[60vh] overflow-y-auto p-3 space-y-4">
          {loading && <p className="px-2 text-xs text-white/50">Searching catalog…</p>}

          {songs.length > 0 && (
            <div>
              <p className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-white/45">
                Audio Songs
              </p>
              <div className="space-y-1">
                {songs.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => {
                      setMode("audio");
                      playAudioQueue(songs, s.id, { type: "search", key: "cmd" });
                      onClose();
                    }}
                    className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left hover:bg-white/10 transition"
                  >
                    <img src={s.image} alt="" className="h-9 w-9 rounded object-cover bg-white/10" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{s.name}</p>
                      <p className="truncate text-xs text-white/55">{s.desc}</p>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[10px]">
                      <Music2 className="h-3 w-3" /> Audio
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {videos.length > 0 && (
            <div>
              <p className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-white/45">
                Videos, Podcasts & Storytelling
              </p>
              <div className="space-y-1">
                {videos.map((v) => (
                  <button
                    key={v.id}
                    onClick={() => {
                      setMode("video");
                      openVideo(v, videos);
                      onClose();
                    }}
                    className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left hover:bg-white/10 transition"
                  >
                    <img src={v.image} alt="" className="h-9 w-14 rounded object-cover bg-white/10" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{v.name}</p>
                      <p className="truncate text-xs text-white/55">{v.channel_name || v.desc}</p>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-red-500/20 px-2 py-0.5 text-[10px] text-red-200 capitalize">
                      <Youtube className="h-3 w-3" /> {(v.video_type || "video").replace("_", " ")}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {matchedPlaylists.length > 0 && (
            <div>
              <p className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-white/45">
                Your Playlists
              </p>
              <div className="space-y-1">
                {matchedPlaylists.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => {
                      navigate(`/playlist/${p.id}`);
                      onClose();
                    }}
                    className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left hover:bg-white/10 transition"
                  >
                    <div className="grid h-9 w-9 place-items-center rounded bg-white/10">
                      <ListMusic className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{p.name}</p>
                      <p className="truncate text-xs text-white/55">{p.platform === "video" ? "Video Playlist" : "Audio Playlist"}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
