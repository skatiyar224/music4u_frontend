import React, { useContext, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Search, Heart, Clock, ListMusic } from "lucide-react";
import Navbar from "../components/Navbar";
import SongItem from "../components/SongItem";
import VideoCard from "../components/VideoCard";
import { usePlaylist } from "../playlists/context/PlaylistContext";
import NewPlaylistModal from "../playlists/components/NewPlaylistModal";
import { useAuth } from "@/features/auth/context/AuthContext";
import { usePlatformMode } from "../context/PlatformModeContext";
import { PlayerContext } from "../player/context/PlayerContext";
import { useVideoPlayer } from "../context/VideoPlayerContext";
import { fetchUserLikes, normalizeAudioItem, normalizeVideoItem } from "../services/recommendationApi";
import { recentSongs, recentYoutubeVideos } from "../lib/api";
import { getCurrentUserId } from "../lib/session";

const norm = (s) => (s || "").toLowerCase().trim();

const LibraryPage = () => {
  const { playlists } = usePlaylist();
  const { isLoggedIn } = useAuth();
  const { isAudioMode } = usePlatformMode();
  const { playAudioQueue } = useContext(PlayerContext);
  const { openVideo } = useVideoPlayer();
  const navigate = useNavigate();

  const [tab, setTab] = useState("playlists"); // playlists | liked | history
  const [openCreate, setOpenCreate] = useState(false);
  const [q, setQ] = useState("");
  const [sort, setSort] = useState("name");

  const [likedSongs, setLikedSongs] = useState([]);
  const [likedVideos, setLikedVideos] = useState([]);
  const [recentAudio, setRecentAudio] = useState([]);
  const [recentVideos, setRecentVideos] = useState([]);

  useEffect(() => {
    if (!isLoggedIn) return;
    const uid = getCurrentUserId();
    if (!uid) return;
    let alive = true;
    (async () => {
      const [likesRes, recA, recV] = await Promise.allSettled([
        fetchUserLikes(),
        recentSongs(uid, 16),
        recentYoutubeVideos(uid, 16),
      ]);
      if (!alive) return;
      if (likesRes.status === "fulfilled") {
        setLikedSongs(likesRes.value.songs || []);
        setLikedVideos(likesRes.value.videos || []);
      }
      if (recA.status === "fulfilled") {
        const rows = recA.value.recent || recA.value.songs || [];
        setRecentAudio(rows.map(normalizeAudioItem).filter((s) => s?.id && s?.file));
      }
      if (recV.status === "fulfilled") {
        const rows = recV.value.recent || recV.value.videos || [];
        setRecentVideos(rows.map(normalizeVideoItem).filter((v) => v?.id && v?.videoId));
      }
    })();
    return () => {
      alive = false;
    };
  }, [isLoggedIn]);

  const handleCreate = () => {
    if (!isLoggedIn) {
      navigate("/login", { replace: true });
      return;
    }
    setOpenCreate(true);
  };

  const filtered = useMemo(() => {
    const query = norm(q);
    const arr = [...playlists];
    const byCount = (p) => Number(p.songCount ?? 0);
    const out = query
      ? arr.filter((p) => norm(p.name).includes(query) || norm(p.description || "").includes(query))
      : arr;
    out.sort((a, b) => (sort === "songs" ? byCount(b) - byCount(a) : norm(a.name).localeCompare(norm(b.name))));
    return out;
  }, [playlists, q, sort]);

  return (
    <div className="relative min-h-screen text-white p-2 sm:p-5">
      <Navbar />
      <div className="mx-auto w-full max-w-7xl px-2 sm:px-4">
        <div className="mt-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Your Library</h1>
            <p className="mt-1 text-sm text-white/60">Playlists, liked tracks, and listening & watch history.</p>
          </div>
          <button
            onClick={handleCreate}
            className="inline-flex items-center gap-2 rounded-xl bg-white px-3.5 py-2 text-sm font-semibold text-black hover:bg-white/90"
          >
            <Plus size={18} /> New Playlist
          </button>
        </div>

        {/* Tabs */}
        <div className="mt-5 flex flex-wrap items-center gap-2">
          {[
            { key: "playlists", label: `Playlists (${playlists.length})`, icon: ListMusic },
            { key: "liked", label: `Liked (${likedSongs.length + likedVideos.length})`, icon: Heart },
            { key: "history", label: "History", icon: Clock },
          ].map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-semibold transition ${
                tab === key ? "border-white bg-white text-black" : "border-white/15 bg-white/5 text-white/80 hover:bg-white/10"
              }`}
            >
              <Icon className="h-3.5 w-3.5" /> {label}
            </button>
          ))}
        </div>

        {tab === "playlists" && (
          <>
            {playlists.length > 0 && (
              <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-[1fr_auto]">
                <label className="relative block">
                  <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2" size={18} />
                  <input
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    placeholder="Search your playlists…"
                    className="w-full rounded-xl border border-white/10 bg-black/40 py-2.5 pl-10 pr-3 outline-none focus:ring-2 ring-white/40"
                  />
                </label>
                <select
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                  className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm"
                >
                  <option value="name" className="bg-black">Name (A→Z)</option>
                  <option value="songs" className="bg-black">Items (High→Low)</option>
                </select>
              </div>
            )}

            {playlists.length === 0 ? (
              <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.03] p-6 text-center">
                <h2 className="text-xl font-semibold">{isLoggedIn ? "Create your first playlist" : "Your library is empty"}</h2>
                <p className="mt-1 text-sm text-white/70">
                  {isLoggedIn ? "Build separate playlists for Audio songs and YouTube videos." : "Login to save playlists & likes."}
                </p>
                <button
                  onClick={handleCreate}
                  className="mt-4 rounded-xl bg-white px-5 py-2 text-sm font-semibold text-black hover:bg-white/90"
                >
                  {isLoggedIn ? "Create Playlist" : "Login to Continue"}
                </button>
              </div>
            ) : (
              <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                <button
                  onClick={handleCreate}
                  className="group rounded-xl border border-dashed border-white/15 bg-white/5 p-3 text-left transition hover:bg-white/10"
                >
                  <div className="grid aspect-square w-full place-items-center rounded-lg bg-white/10">
                    <Plus size={28} className="transition group-hover:scale-110" />
                  </div>
                  <p className="mt-2 font-semibold">Create Playlist</p>
                  <p className="text-xs text-white/60">Audio or Video</p>
                </button>

                {filtered.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => navigate(`/playlist/${p.id}`)}
                    className="group rounded-xl border border-white/10 bg-white/5 p-3 text-left transition hover:bg-white/10"
                  >
                    <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-gradient-to-br from-white/15 to-white/5 grid place-items-center text-3xl font-bold">
                      <span>{p.platform === "video" ? "▶" : "♫"}</span>
                      <span className="absolute left-2 top-2 rounded-full bg-black/65 px-2 py-0.5 text-[10px] font-semibold uppercase">
                        {p.platform === "video" ? "Video" : "Audio"}
                      </span>
                    </div>
                    <p className="mt-2 truncate text-sm font-semibold">{p.name}</p>
                    <p className="truncate text-xs text-white/60">{p.songCount || 0} items</p>
                  </button>
                ))}
              </div>
            )}
          </>
        )}

        {tab === "liked" && (
          <div className="mt-6 space-y-8">
            {isAudioMode ? (
              <section>
                <h2 className="mb-3 text-lg font-semibold">Liked Audio Songs ({likedSongs.length})</h2>
                {likedSongs.length === 0 ? (
                  <p className="text-sm text-white/55">No liked audio songs yet.</p>
                ) : (
                  <div className="flex flex-wrap gap-3">
                    {likedSongs.map((s) => (
                      <SongItem key={s.id} id={s.id} name={s.name} image={s.image} desc={s.desc} file={s.file} songObj={s} onPlay={() => playAudioQueue(likedSongs, s.id)} />
                    ))}
                  </div>
                )}
              </section>
            ) : (
              <section>
                <h2 className="mb-3 text-lg font-semibold">Liked Videos ({likedVideos.length})</h2>
                {likedVideos.length === 0 ? (
                  <p className="text-sm text-white/55">No liked videos yet.</p>
                ) : (
                  <div className="flex flex-wrap gap-4">
                    {likedVideos.map((v) => (
                      <VideoCard key={v.id} item={v} onClick={() => openVideo(v, likedVideos)} />
                    ))}
                  </div>
                )}
              </section>
            )}
          </div>
        )}

        {tab === "history" && (
          <div className="mt-6 space-y-8">
            {isAudioMode ? (
              <section>
                <h2 className="mb-3 text-lg font-semibold">Recently Played Audio</h2>
                {recentAudio.length === 0 ? (
                  <p className="text-sm text-white/55">No audio history yet.</p>
                ) : (
                  <div className="flex flex-wrap gap-3">
                    {recentAudio.map((s) => (
                      <SongItem key={s.id} id={s.id} name={s.name} image={s.image} desc={s.desc} file={s.file} songObj={s} onPlay={() => playAudioQueue(recentAudio, s.id)} />
                    ))}
                  </div>
                )}
              </section>
            ) : (
              <section>
                <h2 className="mb-3 text-lg font-semibold">Recently Watched Videos</h2>
                {recentVideos.length === 0 ? (
                  <p className="text-sm text-white/55">No video watch history yet.</p>
                ) : (
                  <div className="flex flex-wrap gap-4">
                    {recentVideos.map((v) => (
                      <VideoCard key={v.id} item={v} onClick={() => openVideo(v, recentVideos)} />
                    ))}
                  </div>
                )}
              </section>
            )}
          </div>
        )}
      </div>

      <NewPlaylistModal open={openCreate} onClose={() => setOpenCreate(false)} />
    </div>
  );
};

export default LibraryPage;
