import React, { useEffect, useState, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { Flame, Music2, ListMusic, Sparkles, Youtube, Headphones, Tv } from "lucide-react";
import Navbar from "../components/Navbar";
import AlbumItem from "../components/AlbumItem";
import SongItem from "../components/SongItem";
import VideoCard from "../components/VideoCard";
import VideoTypeFilterBar from "../components/VideoTypeFilterBar";
import MediaSectionRow from "../components/MediaSectionRow";
import GenreIcon from "../components/icons/GenreIcon";

import {
  listSongs,
  listAlbums,
  listGenres,
  listExplorePlaylists,
  listYoutubeSongs,
} from "@/features/music/lib/api";
import {
  fetchAudioForYou,
  fetchVideoForYou,
  normalizeAudioItem,
  normalizeVideoItem,
} from "@/features/music/services/recommendationApi";
import { toPublicUrl } from "@/features/music/lib/media";
import { getCurrentUserId } from "@/features/music/lib/session";
import { PlayerContext } from "../player/context/PlayerContext";
import { usePlatformMode } from "../context/PlatformModeContext";
import { useVideoPlayer } from "../context/VideoPlayerContext";

const normalizeAlbum = (row) => ({
  id: String(row.id ?? row._id ?? ""),
  name: row.name,
  desc: row.description || "",
  image: toPublicUrl(row.image_path),
});

const ExplorePage = () => {
  const navigate = useNavigate();
  const { isAudioMode, isVideoMode } = usePlatformMode();
  const { playAudioQueue } = useContext(PlayerContext);
  const { openVideo } = useVideoPlayer();

  const [loading, setLoading] = useState(true);
  const [genres, setGenres] = useState([]);
  const [albums, setAlbums] = useState([]);
  const [songs, setSongs] = useState([]);
  const [forYouAudio, setForYouAudio] = useState([]);
  const [videos, setVideos] = useState([]);
  const [forYouVideo, setForYouVideo] = useState([]);
  const [videoType, setVideoType] = useState("all");
  const [explorePlaylists, setExplorePlaylists] = useState([]);

  useEffect(() => {
    let alive = true;
    const uid = getCurrentUserId() || "";

    (async () => {
      setLoading(true);
      try {
        const [g, ex] = await Promise.all([
          listGenres(),
          listExplorePlaylists({ userId: uid, limit: 24, platform: isAudioMode ? "audio" : "video" }),
        ]);

        if (!alive) return;
        setGenres(
          (g || []).map((row) => ({
            id: String(row.id ?? row._id ?? ""),
            slug: row.slug,
            name: row.name,
            color1: row.color1 || "#3b82f6",
            color2: row.color2 || "#9333ea",
            iconUrl: row.icon_path ? toPublicUrl(row.icon_path) : null,
          }))
        );
        setExplorePlaylists(ex || []);

        if (isAudioMode) {
          const [s, a, fy] = await Promise.all([
            listSongs(""),
            listAlbums("", "audio"),
            fetchAudioForYou(16),
          ]);
          if (!alive) return;
          setSongs((s || []).map(normalizeAudioItem).filter((x) => x?.id && x?.file));
          setAlbums((a || []).map(normalizeAlbum));
          setForYouAudio(fy || []);
        } else {
          const [yt, fy] = await Promise.all([
            listYoutubeSongs("", videoType),
            fetchVideoForYou({ videoType, limit: 16 }),
          ]);
          if (!alive) return;
          setVideos((yt || []).map(normalizeVideoItem).filter((x) => x?.id && x?.videoId));
          setForYouVideo(fy || []);
        }
      } finally {
        if (alive) setLoading(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, [isAudioMode, videoType]);

  return (
    <div className="relative min-h-screen text-white pb-28">
      <Navbar />
      <div className="mx-auto max-w-7xl px-4 pb-10">
        <header className="pt-6">
          <div className="flex items-center gap-2 text-sm text-white/70">
            {isAudioMode ? <Headphones size={16} /> : <Tv size={16} />}
            <span>{isAudioMode ? "Discover Audio" : "Discover Videos, Podcasts & Stories"}</span>
          </div>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">Explore</h1>
          {isVideoMode && (
            <div className="mt-4">
              <VideoTypeFilterBar value={videoType} onChange={setVideoType} />
            </div>
          )}
        </header>

        <main className="mt-8 space-y-12">
          {/* Genres */}
          <section>
            <div className="mb-3 flex items-center gap-2">
              <span className="grid h-8 w-8 place-items-center rounded-lg border border-white/10 bg-white/5">
                <Music2 size={16} />
              </span>
              <h2 className="text-xl font-semibold sm:text-2xl">Browse by Genre</h2>
            </div>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {genres.map((g) => (
                <button
                  key={g.id}
                  onClick={() => navigate(`/genre/${g.slug}`)}
                  className="rounded-2xl border border-white/10 p-5 text-left hover:scale-[1.01] transition"
                  style={{ backgroundImage: `linear-gradient(135deg, ${g.color1}, ${g.color2})` }}
                >
                  {g.iconUrl ? (
                    <img src={g.iconUrl} alt="" className="h-8 w-8" />
                  ) : (
                    <GenreIcon name="Music2" className="h-8 w-8" />
                  )}
                  <div className="mt-6 text-xl font-bold">{g.name}</div>
                </button>
              ))}
            </div>
          </section>

          {isAudioMode ? (
            <>
              <MediaSectionRow
                icon={Sparkles}
                title="Recommended Audio Picks"
                subtitle="Curated by our smart algorithm"
                loading={loading && !forYouAudio.length}
                items={forYouAudio}
                renderItem={(s) => (
                  <SongItem
                    key={s.id}
                    id={s.id}
                    name={s.name}
                    image={s.image}
                    desc={s.desc}
                    file={s.file}
                    songObj={s}
                    onPlay={() => playAudioQueue(forYouAudio, s.id)}
                  />
                )}
              />

              <MediaSectionRow
                icon={Flame}
                title="Albums"
                subtitle="Fresh audio collections"
                items={albums}
                renderItem={(a) => <AlbumItem key={a.id} {...a} />}
              />

              <MediaSectionRow
                icon={Headphones}
                title="Fresh Audio Library"
                subtitle="All available audio songs"
                items={songs}
                renderItem={(s) => (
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
                )}
              />
            </>
          ) : (
            <>
              <MediaSectionRow
                icon={Sparkles}
                title="Recommended Videos & Shows"
                subtitle="Algorithmically ranked for your watch taste"
                loading={loading && !forYouVideo.length}
                items={forYouVideo}
                renderItem={(v) => (
                  <VideoCard key={v.id} item={v} onClick={() => openVideo(v, forYouVideo)} />
                )}
              />

              <MediaSectionRow
                icon={Youtube}
                title="Browse Video Catalog"
                subtitle="Music videos, podcasts, storytelling & documentaries"
                items={videos}
                renderItem={(v) => (
                  <VideoCard key={v.id} item={v} onClick={() => openVideo(v, videos)} />
                )}
              />
            </>
          )}

          {/* Trending Playlists */}
          {explorePlaylists.length > 0 && (
            <section>
              <div className="mb-3 flex items-center gap-2">
                <span className="grid h-8 w-8 place-items-center rounded-lg border border-white/10 bg-white/5">
                  <ListMusic size={16} />
                </span>
                <h2 className="text-xl font-semibold sm:text-2xl">
                  {isAudioMode ? "Audio Playlists" : "Video Playlists"}
                </h2>
              </div>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
                {explorePlaylists.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => navigate(`/playlist/${p.id}`)}
                    className="rounded-xl border border-white/10 bg-white/5 p-3 text-left hover:bg-white/10 transition"
                  >
                    <p className="truncate font-semibold">{p.name}</p>
                    <p className="mt-1 text-xs text-white/60 line-clamp-2">{p.description || "Playlist"}</p>
                  </button>
                ))}
              </div>
            </section>
          )}
        </main>
      </div>
    </div>
  );
};

export default ExplorePage;
