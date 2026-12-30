import React, { useContext, useEffect, useState } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { Play, Shuffle, Youtube, Music2 } from "lucide-react";
import Navbar from "../components/Navbar";
import SongItem from "../components/SongItem";
import VideoCard from "../components/VideoCard";
import logo from "../../../assets/logo_music.png";
import { slugify } from "@/utils/slugify";
import {
  listAlbums,
  listAlbumSongs,
  listYoutubeSongs,
  listAlbumYtVideoIds,
} from "@/features/music/lib/api";
import { normalizeAudioItem, normalizeVideoItem } from "@/features/music/services/recommendationApi";
import { toPublicUrl } from "@/features/music/lib/media";
import { PlayerContext } from "../player/context/PlayerContext";
import { usePlatformMode } from "../context/PlatformModeContext";
import { useVideoPlayer } from "../context/VideoPlayerContext";

const normalizeAlbum = (row) => ({
  id: String(row.id ?? row._id ?? ""),
  name: row.name,
  slug: row.slug || slugify(row.name),
  desc: row.description || "",
  image: toPublicUrl(row.image_path),
});

const DisplayAlbum = () => {
  const { slug } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const { isAudioMode } = usePlatformMode();
  const { playAudioQueue } = useContext(PlayerContext) ?? {};
  const { openVideo } = useVideoPlayer();

  const [album, setAlbum] = useState(null);
  const [loading, setLoading] = useState(true);
  const [audioSongs, setAudioSongs] = useState([]);
  const [ytVideos, setYtVideos] = useState([]);

  const albumIdFromState = location.state?.albumId ? String(location.state.albumId) : null;

  useEffect(() => {
    let alive = true;
    (async () => {
      setLoading(true);
      try {
        const rows = (await listAlbums("")).map(normalizeAlbum);
        const found =
          rows.find((a) => albumIdFromState && a.id === albumIdFromState) ||
          rows.find((a) => a.slug === slug || a.id === slug);

        if (!alive) return;
        if (!found) {
          navigate("/404", { replace: true });
          return;
        }
        setAlbum(found);

        const [songsRes, mappedYtIds, allYt] = await Promise.all([
          listAlbumSongs(found.id).catch(() => []),
          listAlbumYtVideoIds(found.id).catch(() => []),
          listYoutubeSongs("").catch(() => []),
        ]);
        if (!alive) return;

        setAudioSongs((songsRes || []).map(normalizeAudioItem).filter((s) => s?.id && s?.file));

        const ytMap = new Map((allYt || []).map((v) => [String(v.id ?? v._id), normalizeVideoItem(v)]));
        const linkedVideos = mappedYtIds.map((vid) => ytMap.get(String(vid))).filter((v) => v?.videoId);
        setYtVideos(linkedVideos);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [slug, albumIdFromState, navigate]);

  const activeItems = isAudioMode ? audioSongs : ytVideos;

  const playFirst = () => {
    if (!activeItems.length) return;
    if (isAudioMode) playAudioQueue(audioSongs, audioSongs[0].id, { type: "album", key: album?.id });
    else openVideo(ytVideos[0], ytVideos);
  };

  const shufflePlay = () => {
    if (!activeItems.length) return;
    const shuffled = [...activeItems].sort(() => 0.5 - Math.random());
    if (isAudioMode) playAudioQueue(shuffled, shuffled[0].id, { type: "album", key: album?.id });
    else openVideo(shuffled[0], shuffled);
  };

  return (
    <div className="min-h-screen text-white pb-28">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 pb-16">
        <header className="mt-8 grid gap-6 md:grid-cols-[220px_1fr] lg:grid-cols-[260px_1fr]">
          <div className="mx-auto md:mx-0">
            <img
              src={album?.image || ""}
              alt={album?.name || "Album cover"}
              className="aspect-square w-48 rounded-2xl border border-white/10 object-cover shadow-xl md:w-full bg-white/5"
            />
          </div>

          <div className="flex flex-col justify-end">
            <p className="text-xs uppercase tracking-widest text-white/50">Album</p>
            <h1 className="mt-1 text-3xl font-black md:text-5xl lg:text-6xl">
              {loading ? "Loading…" : album?.name}
            </h1>
            {album?.desc && <p className="mt-3 max-w-3xl text-sm text-white/65 md:text-base">{album.desc}</p>}

            <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-white/70">
              <span className="flex items-center gap-1">
                <img src={logo} alt="Music4U" className="h-5 w-5 object-contain" />
                <strong className="text-white">Music4U</strong>
              </span>
              <span>•</span>
              <strong>{activeItems.length} {isAudioMode ? "Audio Tracks" : "Videos"}</strong>
            </div>

            {activeItems.length > 0 && (
              <div className="mt-5 flex flex-wrap gap-3">
                <button
                  onClick={playFirst}
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-semibold text-black hover:bg-white/90"
                >
                  <Play size={16} /> Play
                </button>
                <button
                  onClick={shufflePlay}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-sm hover:bg-white/10"
                >
                  <Shuffle size={16} /> Shuffle
                </button>
              </div>
            )}
          </div>
        </header>

        <section className="mt-12">
          <div className="mb-4 flex items-center gap-2 text-lg font-semibold md:text-xl">
            {isAudioMode ? <Music2 size={18} /> : <Youtube size={18} />}
            <span>{isAudioMode ? "Audio Tracks" : "Video Tracks"}</span>
          </div>

          {activeItems.length === 0 ? (
            <p className="text-white/60">
              No {isAudioMode ? "audio songs" : "YouTube videos"} linked to this album yet.
            </p>
          ) : isAudioMode ? (
            <div className="flex gap-3 overflow-x-auto pb-2 [scrollbar-width:none]">
              {audioSongs.map((s) => (
                <SongItem
                  key={s.id}
                  id={s.id}
                  name={s.name}
                  image={s.image}
                  desc={s.desc}
                  file={s.file}
                  songObj={s}
                  onPlay={() => playAudioQueue(audioSongs, s.id, { type: "album", key: album?.id })}
                />
              ))}
            </div>
          ) : (
            <div className="flex gap-4 overflow-x-auto pb-3 [scrollbar-width:none]">
              {ytVideos.map((v) => (
                <VideoCard key={v.id} item={v} onClick={() => openVideo(v, ytVideos)} />
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
};

export default DisplayAlbum;
