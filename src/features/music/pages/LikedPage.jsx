import React, { useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Heart, Play, Shuffle, Headphones, Tv } from "lucide-react";
import Navbar from "../components/Navbar";
import SongItem from "../components/SongItem";
import VideoCard from "../components/VideoCard";
import { fetchUserLikes } from "@/features/music/services/recommendationApi";
import { PlayerContext } from "../player/context/PlayerContext";
import { useVideoPlayer } from "../context/VideoPlayerContext";
import { useAuth } from "@/features/auth/context/AuthContext";
import { usePlatformMode } from "../context/PlatformModeContext";

export default function LikedPage() {
  const { isLoggedIn } = useAuth();
  const { isAudioMode } = usePlatformMode();
  const { playAudioQueue } = useContext(PlayerContext);
  const { openVideo } = useVideoPlayer();
  const navigate = useNavigate();

  const [tab, setTab] = useState(isAudioMode ? "audio" : "video");
  const [loading, setLoading] = useState(true);
  const [songs, setSongs] = useState([]);
  const [videos, setVideos] = useState([]);

  useEffect(() => {
    if (!isLoggedIn) {
      setLoading(false);
      return;
    }
    let alive = true;
    (async () => {
      setLoading(true);
      try {
        const res = await fetchUserLikes();
        if (!alive) return;
        setSongs(res.songs || []);
        setVideos(res.videos || []);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [isLoggedIn]);

  const activeItems = tab === "audio" ? songs : videos;

  return (
    <div className="min-h-screen text-white">
      <Navbar />
      <div className="mx-auto max-w-7xl px-4 pt-6">
        {/* Hero */}
        <div className="flex flex-col sm:flex-row sm:items-end gap-6 rounded-3xl border border-white/10 bg-gradient-to-br from-emerald-600/35 via-indigo-700/25 to-black p-6">
          <div className="grid h-32 w-32 sm:h-40 sm:w-40 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-emerald-400 to-cyan-600 shadow-2xl">
            <Heart className="h-14 w-14 fill-white text-white" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-widest text-white/70">Collection</p>
            <h1 className="mt-1 text-3xl sm:text-5xl font-extrabold">Liked Collection</h1>
            <p className="mt-2 text-sm text-white/70">
              {songs.length} Liked Audio Songs • {videos.length} Liked Videos
            </p>

            {activeItems.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  onClick={() =>
                    tab === "audio"
                      ? playAudioQueue(songs, songs[0].id, { type: "liked", key: "liked-audio" })
                      : openVideo(videos[0], videos)
                  }
                  className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2 text-sm font-semibold text-black hover:bg-white/90"
                >
                  <Play className="h-4 w-4 fill-black" /> Play All
                </button>
                <button
                  onClick={() => {
                    const sh = [...activeItems].sort(() => 0.5 - Math.random());
                    if (tab === "audio") playAudioQueue(sh, sh[0].id, { type: "liked", key: "liked-audio" });
                    else openVideo(sh[0], sh);
                  }}
                  className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-5 py-2 text-sm font-semibold hover:bg-white/15"
                >
                  <Shuffle className="h-4 w-4" /> Shuffle
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Tabs */}
        <div className="mt-6 flex items-center gap-2">
          <button
            onClick={() => setTab("audio")}
            className={`inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-semibold transition ${
              tab === "audio" ? "border-white bg-white text-black" : "border-white/15 bg-white/5 text-white/80 hover:bg-white/10"
            }`}
          >
            <Headphones className="h-3.5 w-3.5" /> Liked Audio ({songs.length})
          </button>
          <button
            onClick={() => setTab("video")}
            className={`inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-semibold transition ${
              tab === "video" ? "border-white bg-white text-black" : "border-white/15 bg-white/5 text-white/80 hover:bg-white/10"
            }`}
          >
            <Tv className="h-3.5 w-3.5" /> Liked Videos ({videos.length})
          </button>
        </div>

        {!isLoggedIn ? (
          <div className="mt-8 rounded-2xl border border-white/10 bg-white/5 p-8 text-center">
            <p className="text-base font-semibold">Sign in to view your liked tracks & videos</p>
            <button onClick={() => navigate("/login")} className="mt-4 rounded-xl bg-white px-5 py-2 text-sm font-semibold text-black">
              Login
            </button>
          </div>
        ) : loading ? (
          <p className="mt-8 text-sm text-white/60">Loading liked items…</p>
        ) : activeItems.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-white/10 bg-white/5 p-8 text-center text-white/65">
            No liked {tab === "audio" ? "audio songs" : "videos"} yet. Tap the heart icon on any item to save it here.
          </div>
        ) : tab === "audio" ? (
          <div className="mt-6 flex flex-wrap gap-3">
            {songs.map((s) => (
              <SongItem
                key={s.id}
                id={s.id}
                name={s.name}
                image={s.image}
                desc={s.desc}
                file={s.file}
                songObj={s}
                onPlay={() => playAudioQueue(songs, s.id, { type: "liked", key: "liked-audio" })}
              />
            ))}
          </div>
        ) : (
          <div className="mt-6 flex flex-wrap gap-4">
            {videos.map((v) => (
              <VideoCard key={v.id} item={v} onClick={() => openVideo(v, videos)} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
