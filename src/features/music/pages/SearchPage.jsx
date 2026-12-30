import React, { useEffect, useMemo, useRef, useState, useContext } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Search, X, Loader2, Play, Music2, Disc3, ListMusic, Youtube } from "lucide-react";
import Navbar from "../components/Navbar";
import SongItem from "../components/SongItem";
import VideoCard from "../components/VideoCard";
import { PlayerContext } from "../player/context/PlayerContext";
import { usePlatformMode } from "../context/PlatformModeContext";
import { useVideoPlayer } from "../context/VideoPlayerContext";
import { listSongs, listAlbums, listExplorePlaylists, listYoutubeSongs } from "@/features/music/lib/api";
import { normalizeAudioItem, normalizeVideoItem } from "@/features/music/services/recommendationApi";
import { toPublicUrl } from "@/features/music/lib/media";
import { getCurrentUserId } from "@/features/music/lib/session";

const norm = (s) => (s || "").toLowerCase().trim();
const normalizeAlbum = (row) => ({
  id: String(row.id ?? row._id ?? ""),
  name: row.name,
  desc: row.description || "",
  image: toPublicUrl(row.image_path),
});

const useDebounced = (value, delay = 350) => {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return v;
};

const SearchPage = () => {
  const { isAudioMode, isVideoMode } = usePlatformMode();
  const { playAudioQueue } = useContext(PlayerContext);
  const { openVideo } = useVideoPlayer();
  const navigate = useNavigate();

  const [searchParams, setSearchParams] = useSearchParams();
  const [q, setQ] = useState(searchParams.get("q") || "");
  const dq = useDebounced(q, 350);

  const [loading, setLoading] = useState(false);
  const [songs, setSongs] = useState([]);
  const [albums, setAlbums] = useState([]);
  const [videos, setVideos] = useState([]);
  const [playlists, setPlaylists] = useState([]);
  const inputRef = useRef(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    const v = q.trim();
    if (v === (searchParams.get("q") || "").trim()) return;
    setSearchParams(v ? { q: v } : {}, { replace: true });
  }, [q, searchParams, setSearchParams]);

  useEffect(() => {
    let alive = true;
    const query = dq.trim();
    if (!query) {
      setSongs([]);
      setAlbums([]);
      setVideos([]);
      setPlaylists([]);
      return;
    }

    (async () => {
      setLoading(true);
      const uid = getCurrentUserId() || "";
      try {
        const plRows = await listExplorePlaylists({
          userId: uid,
          limit: 60,
          platform: isAudioMode ? "audio" : "video",
        });
        const filteredPl = (plRows || []).filter(
          (p) => norm(p.name).includes(norm(query)) || norm(p.description).includes(norm(query))
        );

        if (isAudioMode) {
          const [sRows, aRows] = await Promise.all([listSongs(query), listAlbums(query, "audio")]);
          if (!alive) return;
          setSongs((sRows || []).map(normalizeAudioItem).filter((s) => s?.id && s?.file));
          setAlbums((aRows || []).map(normalizeAlbum));
          setVideos([]);
          setPlaylists(filteredPl);
        } else {
          const vRows = await listYoutubeSongs(query);
          if (!alive) return;
          setVideos((vRows || []).map(normalizeVideoItem).filter((v) => v?.id && v?.videoId));
          setSongs([]);
          setAlbums([]);
          setPlaylists(filteredPl);
        }
      } finally {
        if (alive) setLoading(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, [dq, isAudioMode]);

  const topResult = useMemo(() => {
    if (isAudioMode && songs.length) return { type: "audio", item: songs[0] };
    if (isVideoMode && videos.length) return { type: "video", item: videos[0] };
    if (albums.length) return { type: "album", item: albums[0] };
    if (playlists.length) return { type: "playlist", item: playlists[0] };
    return null;
  }, [isAudioMode, isVideoMode, songs, videos, albums, playlists]);

  return (
    <div className="min-h-screen text-white pb-28">
      <Navbar />
      <div className="relative z-10 mx-auto mt-5 w-full max-w-7xl bg-[#0B0B0F] px-4 pb-10 rounded-2xl">
        <div className="sticky top-0 z-20 -mx-4 bg-[#0B0B0F]/95 px-4 pt-4 pb-3 backdrop-blur">
          <div className="flex items-end justify-between">
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
              {isAudioMode ? "Search Audio" : "Search Videos & Shows"}
            </h1>
            {loading && <Loader2 className="animate-spin text-white/60" size={18} />}
          </div>

          <div className="mt-3">
            <label className="relative block">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2" size={18} />
              <input
                ref={inputRef}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={
                  isAudioMode
                    ? "Search audio songs, artists, moods, albums…"
                    : "Search music videos, podcasts, storytelling, channels…"
                }
                className="w-full rounded-xl border border-white/10 bg-black/40 py-3 pl-10 pr-10 outline-none focus:ring-2 ring-white/40"
              />
              {q && (
                <button
                  onClick={() => setQ("")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-8 w-8 items-center justify-center rounded-md bg-white/10 hover:bg-white/15"
                >
                  <X size={16} />
                </button>
              )}
            </label>
          </div>
        </div>

        {!dq.trim() ? (
          <div className="mx-auto mt-16 max-w-2xl text-center text-white/70">
            <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-xl border border-white/10 bg-white/5">
              {isAudioMode ? <Music2 /> : <Youtube />}
            </div>
            <h2 className="text-xl font-semibold">
              {isAudioMode ? "Search Audio Songs & Albums" : "Search Videos, Podcasts & Storytelling"}
            </h2>
            <p className="mt-2 text-sm text-white/55">
              Switch between Audio and Video in the header anytime to search that platform.
            </p>
          </div>
        ) : (
          <div className="mt-6 space-y-10">
            {topResult && (
              <section className="rounded-2xl border border-white/10 bg-white/5 p-5">
                <h3 className="mb-3 text-lg font-semibold">Top Result</h3>
                <button
                  className="group flex w-full items-center gap-4 rounded-xl p-3 text-left hover:bg-white/5"
                  onClick={() => {
                    if (topResult.type === "audio") playAudioQueue(songs, topResult.item.id);
                    else if (topResult.type === "video") openVideo(topResult.item, videos);
                    else if (topResult.type === "album") navigate(`/album/${topResult.item.id}`, { state: { albumId: topResult.item.id } });
                    else navigate(`/playlist/${topResult.item.id}`);
                  }}
                >
                  {topResult.type === "playlist" ? (
                    <div className="grid h-16 w-16 place-items-center rounded bg-white/10"><ListMusic /></div>
                  ) : (
                    <div className="relative">
                      <img className="h-16 w-16 rounded object-cover" src={topResult.item.image} alt="" />
                      <span className="absolute inset-0 hidden place-items-center rounded bg-black/40 group-hover:grid">
                        <Play size={18} />
                      </span>
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="truncate text-xl font-bold">{topResult.item.name}</div>
                    <div className="mt-0.5 text-xs text-white/60 capitalize">{topResult.type}</div>
                  </div>
                </button>
              </section>
            )}

            {isAudioMode && (
              <>
                <section>
                  <h2 className="mb-3 text-xl font-semibold">Audio Songs</h2>
                  {songs.length === 0 ? (
                    <p className="text-white/60">No audio songs found.</p>
                  ) : (
                    <div className="flex gap-3 overflow-x-auto pb-2 [scrollbar-width:none]">
                      {songs.map((s) => (
                        <SongItem
                          key={s.id}
                          id={s.id}
                          name={s.name}
                          image={s.image}
                          desc={s.desc}
                          file={s.file}
                          songObj={s}
                          onPlay={() => playAudioQueue(songs, s.id)}
                        />
                      ))}
                    </div>
                  )}
                </section>

                {albums.length > 0 && (
                  <section>
                    <h2 className="mb-3 text-xl font-semibold">Albums</h2>
                    <div className="flex gap-4 overflow-x-auto pb-2 [scrollbar-width:none]">
                      {albums.map((a) => (
                        <button
                          key={a.id}
                          onClick={() => navigate(`/album/${a.id}`, { state: { albumId: a.id } })}
                          className="group min-w-[170px] rounded-xl border border-white/10 bg-white/5 p-2 text-left hover:bg-white/10"
                        >
                          <div className="relative aspect-square w-full overflow-hidden rounded-lg">
                            <img className="h-full w-full object-cover" src={a.image} alt="" />
                            <span className="absolute bottom-2 right-2 hidden rounded-full bg-black/60 p-2 group-hover:block">
                              <Disc3 size={16} />
                            </span>
                          </div>
                          <p className="mt-2 truncate text-sm font-semibold">{a.name}</p>
                        </button>
                      ))}
                    </div>
                  </section>
                )}
              </>
            )}

            {isVideoMode && (
              <section>
                <h2 className="mb-3 flex items-center gap-2 text-xl font-semibold">
                  <Youtube size={18} /> Videos, Podcasts & Stories
                </h2>
                {videos.length === 0 ? (
                  <p className="text-white/60">No videos found.</p>
                ) : (
                  <div className="flex gap-3 overflow-x-auto pb-2 [scrollbar-width:none]">
                    {videos.map((v) => (
                      <VideoCard key={v.id} item={v} onClick={() => openVideo(v, videos)} />
                    ))}
                  </div>
                )}
              </section>
            )}

            {playlists.length > 0 && (
              <section>
                <h2 className="mb-3 text-xl font-semibold">Playlists</h2>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                  {playlists.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => navigate(`/playlist/${p.id}`)}
                      className="rounded-xl border border-white/10 bg-white/5 p-3 text-left hover:bg-white/10"
                    >
                      <p className="truncate font-semibold">{p.name}</p>
                      {p.description && <p className="mt-1 line-clamp-2 text-xs text-white/60">{p.description}</p>}
                    </button>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default SearchPage;
