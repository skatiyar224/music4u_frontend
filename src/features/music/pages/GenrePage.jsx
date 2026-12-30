import React, { useContext, useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Youtube, Music2, Play, Shuffle } from "lucide-react";
import Navbar from "../components/Navbar";
import SongItem from "../components/SongItem";
import VideoCard from "../components/VideoCard";
import { toPublicUrl } from "@/features/music/lib/media";
import { listGenres, listGenreSongs, listYoutubeSongs, listGenreYtVideoIds } from "@/features/music/lib/api";
import { normalizeAudioItem, normalizeVideoItem } from "@/features/music/services/recommendationApi";
import { PlayerContext } from "../player/context/PlayerContext";
import { usePlatformMode } from "../context/PlatformModeContext";
import { useVideoPlayer } from "../context/VideoPlayerContext";

const GenrePage = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { isAudioMode } = usePlatformMode();
  const { playAudioQueue } = useContext(PlayerContext);
  const { openVideo } = useVideoPlayer();

  const [loading, setLoading] = useState(true);
  const [genre, setGenre] = useState(null);
  const [songs, setSongs] = useState([]);
  const [videos, setVideos] = useState([]);

  useEffect(() => {
    let alive = true;
    (async () => {
      setLoading(true);
      try {
        const all = await listGenres();
        const g = (all || []).find((x) => x.slug === slug || String(x.id) === slug);
        if (!alive) return;
        if (!g) {
          setGenre(null);
          return;
        }
        const meta = {
          id: String(g.id ?? g._id),
          name: g.name,
          slug: g.slug,
          color1: g.color1 || "#3b82f6",
          color2: g.color2 || "#9333ea",
          iconUrl: g.icon_path ? toPublicUrl(g.icon_path) : null,
        };
        setGenre(meta);

        const [sRows, mappedYtIds, allYt] = await Promise.all([
          listGenreSongs(meta.id).catch(() => []),
          listGenreYtVideoIds(meta.id).catch(() => []),
          listYoutubeSongs("").catch(() => []),
        ]);
        if (!alive) return;

        setSongs((sRows || []).map(normalizeAudioItem).filter((s) => s?.id && s?.file));

        const ytMap = new Map((allYt || []).map((v) => [String(v.id ?? v._id), normalizeVideoItem(v)]));
        const linked = mappedYtIds.map((vid) => ytMap.get(String(vid))).filter((v) => v?.videoId);
        setVideos(linked);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [slug]);

  if (loading && !genre) {
    return (
      <>
        <Navbar />
        <div className="mx-auto mt-10 max-w-7xl px-4 text-white/70">Loading…</div>
      </>
    );
  }

  if (!genre) {
    return (
      <>
        <Navbar />
        <div className="mx-auto mt-10 max-w-7xl px-4 text-white">
          <p className="text-white/70">Genre not found.</p>
          <button onClick={() => navigate(-1)} className="mt-3 inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-sm">
            <ArrowLeft size={16} /> Go back
          </button>
        </div>
      </>
    );
  }

  const activeItems = isAudioMode ? songs : videos;

  return (
    <div className="relative min-h-screen bg-[#0B0B0F] text-white p-4 pb-28">
      <Navbar />
      <div className="mx-auto w-full max-w-7xl px-4">
        <div className="mt-6 flex flex-wrap items-end gap-5">
          <div
            className="grid h-28 w-28 place-items-center rounded-xl border border-white/10"
            style={{ backgroundImage: `linear-gradient(135deg, ${genre.color1}, ${genre.color2})` }}
          >
            <span className="text-3xl font-bold">{genre.name[0]}</span>
          </div>
          <div className="pb-2">
            <p className="text-xs text-white/60">Genre</p>
            <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl">{genre.name}</h1>
            <p className="mt-2 text-xs text-white/50">
              {activeItems.length} {isAudioMode ? "audio tracks" : "videos"}
            </p>
            {activeItems.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  onClick={() =>
                    isAudioMode
                      ? playAudioQueue(songs, songs[0].id, { type: "genre", key: genre.id })
                      : openVideo(videos[0], videos)
                  }
                  className="inline-flex items-center gap-2 rounded-lg bg-white px-3 py-1.5 text-sm font-semibold text-black hover:bg-white/90"
                >
                  <Play size={16} /> Play All
                </button>
                <button
                  onClick={() => {
                    const shuffled = [...activeItems].sort(() => 0.5 - Math.random());
                    if (isAudioMode) playAudioQueue(shuffled, shuffled[0].id, { type: "genre", key: genre.id });
                    else openVideo(shuffled[0], shuffled);
                  }}
                  className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-sm hover:bg-white/10"
                >
                  <Shuffle size={16} /> Shuffle
                </button>
              </div>
            )}
          </div>
        </div>

        <section className="mt-8 pb-10">
          <div className="mb-4 flex items-center gap-2 text-xl font-semibold">
            {isAudioMode ? <Music2 size={18} /> : <Youtube size={18} />}
            <span>{isAudioMode ? `Audio Songs in ${genre.name}` : `Videos in ${genre.name}`}</span>
          </div>

          {activeItems.length === 0 ? (
            <p className="text-white/60">No {isAudioMode ? "audio songs" : "videos"} in this genre yet.</p>
          ) : isAudioMode ? (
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
                  onPlay={() => playAudioQueue(songs, s.id, { type: "genre", key: genre.id })}
                />
              ))}
            </div>
          ) : (
            <div className="flex gap-3 overflow-x-auto pb-2 [scrollbar-width:none]">
              {videos.map((v) => (
                <VideoCard key={v.id} item={v} onClick={() => openVideo(v, videos)} />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default GenrePage;
