import React, { useEffect, useState, useMemo, useContext } from "react";
import { useParams } from "react-router-dom";
import { Plus, Search, Clock, Play, Shuffle, Trash2, Youtube, Music2 } from "lucide-react";
import { toast } from "sonner";
import Navbar from "../components/Navbar";
import { usePlaylist } from "../playlists/context/PlaylistContext";
import { assets } from "../../../assets/assets";
import { listSongs, listYoutubeSongs } from "@/features/music/lib/api";
import { normalizeAudioItem, normalizeVideoItem } from "@/features/music/services/recommendationApi";
import { getCurrentUserId } from "@/features/music/lib/session";
import { PlayerContext } from "../player/context/PlayerContext";
import { useVideoPlayer } from "../context/VideoPlayerContext";

const fmtDur = (sec) => {
  if (sec == null || sec === "" || Number.isNaN(Number(sec))) return "—";
  const s = Math.max(0, Math.floor(Number(sec)));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  return h > 0
    ? `${h}:${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`
    : `${m}:${String(r).padStart(2, "0")}`;
};

const PlaylistPage = () => {
  const { id } = useParams();
  const {
    getById,
    loadPlaylistDetail,
    addSongToPlaylist,
    removeSongFromPlaylist,
    addYoutubeToPlaylist,
    removeYoutubeFromPlaylist,
  } = usePlaylist();
  const { playAudioQueue } = useContext(PlayerContext);
  const { openVideo } = useVideoPlayer();

  const [detail, setDetail] = useState({ playlist: null, songs: [], videos: [] });
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  const [showAdder, setShowAdder] = useState(false);
  const [q, setQ] = useState("");
  const [loadingAdder, setLoadingAdder] = useState(false);
  const [adderItems, setAdderItems] = useState([]);

  const loadDetail = async () => {
    setLoading(true);
    setErr("");
    try {
      const data = await loadPlaylistDetail(id);
      const pl = data?.playlist || data?.data || null;
      const songs = (data?.songs || data?.data?.songs || [])
        .map(normalizeAudioItem)
        .filter((s) => s?.id && s?.file);
      const videos = (data?.yt_videos || data?.data?.yt_videos || [])
        .map(normalizeVideoItem)
        .filter((v) => v?.id && v?.videoId);
      setDetail({ playlist: pl, songs, videos });
    } catch (e) {
      setErr(e?.message || "Failed to load playlist");
      setDetail({ playlist: null, songs: [], videos: [] });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDetail();
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  const playlistSummary = getById(id);
  const currentUserId = getCurrentUserId();
  const ownerId = String(detail.playlist?.user_id ?? playlistSummary?.user_id ?? "");
  const isOwner = Boolean(currentUserId && ownerId) && String(currentUserId) === ownerId;

  const isVideoPlaylist =
    detail.playlist?.platform === "video" ||
    (detail.videos.length > 0 && detail.songs.length === 0);

  const items = isVideoPlaylist ? detail.videos : detail.songs;

  const totalDuration = useMemo(
    () => items.reduce((t, x) => t + (Number(x.duration_seconds) || 0), 0),
    [items]
  );

  // Load items for Adder panel matching playlist platform
  useEffect(() => {
    if (!showAdder) return;
    let alive = true;
    (async () => {
      setLoadingAdder(true);
      try {
        if (isVideoPlaylist) {
          const rows = await listYoutubeSongs(q || "");
          if (alive) {
            setAdderItems(
              (rows || [])
                .filter((r) => Number(r.is_active ?? 1) === 1)
                .map(normalizeVideoItem)
                .filter((v) => v?.id && v?.videoId)
            );
          }
        } else {
          const rows = await listSongs(q || "");
          if (alive) {
            setAdderItems(
              (rows || [])
                .filter((r) => Number(r.is_active ?? 1) === 1)
                .map(normalizeAudioItem)
                .filter((s) => s?.id && s?.file)
            );
          }
        }
      } catch {
        if (alive) setAdderItems([]);
      } finally {
        if (alive) setLoadingAdder(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [showAdder, q, isVideoPlaylist]);

  const onAdd = async (itemId) => {
    if (!isOwner) return;
    try {
      if (isVideoPlaylist) await addYoutubeToPlaylist(id, itemId);
      else await addSongToPlaylist(id, itemId);
      toast.success("Added to playlist");
      await loadDetail();
    } catch (e) {
      toast.error(e?.message || "Failed to add");
    }
  };

  const onRemove = async (itemId) => {
    if (!isOwner) return;
    try {
      if (isVideoPlaylist) await removeYoutubeFromPlaylist(id, itemId);
      else await removeSongFromPlaylist(id, itemId);
      toast.success("Removed from playlist");
      await loadDetail();
    } catch (e) {
      toast.error(e?.message || "Failed to remove");
    }
  };

  const playItem = (item) => {
    if (isVideoPlaylist) {
      openVideo(item, items);
    } else {
      playAudioQueue(items, item.id, { type: "playlist", key: String(id) });
    }
  };

  const onPlayAll = () => {
    if (!items.length) return;
    playItem(items[0]);
  };

  const onShufflePlay = () => {
    if (!items.length) return;
    const shuffled = [...items].sort(() => 0.5 - Math.random());
    if (isVideoPlaylist) openVideo(shuffled[0], shuffled);
    else playAudioQueue(shuffled, shuffled[0].id, { type: "playlist", key: String(id) });
  };

  if (loading && !detail.playlist) {
    return (
      <>
        <Navbar />
        <div className="mx-auto mt-10 max-w-7xl px-4 text-white/80">Loading…</div>
      </>
    );
  }

  if (err && !detail.playlist) {
    return (
      <>
        <Navbar />
        <div className="mx-auto mt-10 max-w-7xl px-4 text-sm text-red-300">{err}</div>
      </>
    );
  }

  if (!detail.playlist) {
    return (
      <>
        <Navbar />
        <div className="mx-auto mt-10 max-w-7xl px-4 text-white/80">Playlist not found.</div>
      </>
    );
  }

  return (
    <div className="relative min-h-screen bg-[#0B0B0F] p-4 pb-28 text-white">
      <Navbar />
      <div className="pointer-events-none fixed inset-0 -z-10 [background:radial-gradient(900px_500px_at_50%_-5%,rgba(124,58,237,.18),rgba(2,6,23,0))]" />

      <div className="mx-auto w-full max-w-7xl px-4">
        {/* Header */}
        <div className="mt-10 flex flex-col gap-8 md:flex-row md:items-end">
          <div className="grid h-44 w-44 place-items-center rounded-xl border border-white/10 bg-white/5 md:h-48 md:w-48">
            <img className="h-16 w-16 opacity-80" src={assets.stack_icon} alt="" />
          </div>

          <div className="pb-1">
            <div className="flex items-center gap-2">
              <p className="text-xs uppercase tracking-wide text-white/60">
                {isVideoPlaylist ? "Video Playlist" : "Audio Playlist"}
              </p>
              <span className="rounded-full border border-white/15 bg-white/10 px-2 py-0.5 text-[10px] font-semibold uppercase">
                {isVideoPlaylist ? "Video" : "Audio"}
              </span>
            </div>

            <h1 className="mb-2 truncate text-4xl font-extrabold md:text-6xl">
              {detail.playlist.name}
            </h1>
            {detail.playlist.description && (
              <p className="max-w-3xl text-sm text-white/70">{detail.playlist.description}</p>
            )}

            <p className="mt-2 flex flex-wrap items-center gap-3 text-xs text-white/60">
              <span>{items.length} {isVideoPlaylist ? "videos" : "songs"}</span>
              {!!totalDuration && (
                <span className="inline-flex items-center gap-1">
                  <Clock size={14} /> {fmtDur(totalDuration)}
                </span>
              )}
              {isOwner && (
                <span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] uppercase tracking-wide">
                  Your playlist
                </span>
              )}
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              {items.length > 0 && (
                <>
                  <button
                    onClick={onPlayAll}
                    className="inline-flex items-center gap-2 rounded-lg bg-white px-3 py-1.5 text-sm font-semibold text-black hover:bg-white/90"
                  >
                    <Play size={16} /> Play
                  </button>
                  <button
                    onClick={onShufflePlay}
                    className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-sm hover:bg-white/10"
                  >
                    <Shuffle size={16} /> Shuffle
                  </button>
                </>
              )}
              {isOwner && (
                <button
                  onClick={() => setShowAdder((s) => !s)}
                  className="inline-flex items-center gap-2 rounded-lg bg-white px-3 py-1.5 text-sm font-semibold text-black hover:bg-white/90"
                >
                  <Plus size={16} /> {showAdder ? "Close Adder" : isVideoPlaylist ? "Add Videos" : "Add Songs"}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Items list */}
        <section className="mt-8">
          {items.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-white/70">
              {isOwner
                ? `No ${isVideoPlaylist ? "videos" : "songs"} yet. Click "${isVideoPlaylist ? "Add Videos" : "Add Songs"}".`
                : "This playlist is empty."}
            </div>
          ) : (
            <div className="overflow-hidden rounded-xl border border-white/10 bg-white/5 divide-y divide-white/5">
              {items.map((item, idx) => (
                <div
                  key={item.id}
                  className="flex items-center gap-3 px-4 py-2.5 hover:bg-white/5 transition"
                >
                  <span className="w-6 text-right text-xs text-white/50">{idx + 1}</span>
                  <div
                    className={`relative cursor-pointer overflow-hidden rounded shrink-0 bg-white/10 ${
                      isVideoPlaylist ? "h-11 w-20" : "h-11 w-11"
                    }`}
                    onClick={() => playItem(item)}
                    title="Play"
                  >
                    <img className="h-full w-full object-cover" src={item.image} alt="" loading="lazy" />
                    <span className="absolute inset-0 grid place-items-center bg-black/40 opacity-0 transition hover:opacity-100">
                      {isVideoPlaylist ? <Youtube size={16} /> : <Music2 size={16} />}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1 cursor-pointer" onClick={() => playItem(item)}>
                    <div className="truncate text-sm font-medium text-white">{item.name}</div>
                    <div className="truncate text-xs text-white/60">{item.desc || "—"}</div>
                  </div>
                  <div className="text-xs text-white/60 tabular-nums">
                    {fmtDur(item.duration_seconds)}
                  </div>
                  {isOwner && (
                    <button
                      className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/5 px-2 py-1 text-xs hover:bg-white/10"
                      onClick={() => onRemove(item.id)}
                      title="Remove"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Owner Adder */}
        {isOwner && showAdder && (
          <section className="pb-12 pt-8">
            <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
              <h3 className="text-xl font-semibold">
                {isVideoPlaylist ? "Add YouTube Videos" : "Add Audio Songs"}
              </h3>
              <label className="relative block min-w-[240px]">
                <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2" size={18} />
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder={`Search ${isVideoPlaylist ? "videos" : "songs"}…`}
                  className="w-full rounded-xl border border-white/10 bg-black/40 py-2.5 pl-10 pr-3 outline-none focus:ring-2 ring-white/40"
                />
              </label>
            </div>

            <div className="flex gap-3 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {adderItems.map((it) => {
                const already = items.some((x) => String(x.id) === String(it.id));
                return (
                  <div key={it.id} className="w-[185px] shrink-0 rounded-xl border border-white/10 bg-white/5 p-2">
                    <div className={`relative w-full overflow-hidden rounded-lg bg-white/10 ${isVideoPlaylist ? "aspect-video" : "aspect-square"}`}>
                      <img className="h-full w-full object-cover" src={it.image} alt="" loading="lazy" />
                    </div>
                    <p className="mt-2 truncate text-sm font-semibold">{it.name}</p>
                    <p className="truncate text-xs text-white/60">{it.desc}</p>
                    <button
                      className="mt-2 w-full rounded-lg bg-white px-3 py-1.5 text-sm font-semibold text-black hover:bg-white/90 disabled:opacity-50"
                      disabled={already || loadingAdder}
                      onClick={() => onAdd(it.id)}
                    >
                      {already ? "Added" : "Add"}
                    </button>
                  </div>
                );
              })}
              {adderItems.length === 0 && (
                <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-white/70">
                  {loadingAdder ? "Searching…" : "No matching items found."}
                </div>
              )}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};

export default PlaylistPage;
