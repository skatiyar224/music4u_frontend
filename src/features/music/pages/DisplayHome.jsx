import React, { useContext, useEffect, useState, useMemo } from "react";
import { Sparkles, Star, Youtube, PlayCircle, Headphones, Radio, Tv, Disc3, Heart, Crown, Play } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/features/auth/context/AuthContext";
import Navbar from "../components/Navbar";
import AlbumItem from "../components/AlbumItem";
import SongItem from "../components/SongItem";
import MediaSectionRow from "../components/MediaSectionRow";
import VideoCard from "../components/VideoCard";
import VideoTypeFilterBar from "../components/VideoTypeFilterBar";
import AudioMoodBar from "../components/AudioMoodBar";
import DailyMixCard from "../components/DailyMixCard";
import PlatformToggle from "../components/PlatformToggle";

import {
  listHomeSections,
  listAlbums,
  listSongs,
  listYoutubeSongs,
  recentSongs,
  recentYoutubeVideos,
} from "@/features/music/lib/api";
import {
  fetchAudioForYou,
  fetchAudioDailyMixes,
  fetchVideoForYou,
  fetchVideoDailyMixes,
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

const getGreeting = () => {
  const hr = new Date().getHours();
  if (hr < 12) return "Good morning";
  if (hr < 17) return "Good afternoon";
  if (hr < 22) return "Good evening";
  return "Late night vibes";
};

const DisclaimerModal = ({ onClose }) => (
  <div className="fixed inset-0 z-[999] flex items-center justify-center px-4 bg-black/70 backdrop-blur-sm">
    <div className="max-w-xl w-full rounded-2xl bg-[#0b0d10] border border-white/10 shadow-2xl p-6 text-white">
      <h2 className="text-xl font-bold mb-4">Disclaimer</h2>
      <p className="text-sm text-white/70 space-y-2">
        All information and media on <b>music4u.in</b> are provided in good faith for entertainment purposes only.
        <br /><br />
        Video content is embedded using official YouTube iFrame players. Ads displayed on embedded videos are controlled by YouTube and the copyright owners.
      </p>
      <button
        onClick={onClose}
        className="mt-6 w-full rounded-xl py-2.5 font-semibold text-black bg-gradient-to-r from-cyan-400 via-blue-500 to-purple-500 hover:opacity-90"
      >
        I Understand & Continue
      </button>
    </div>
  </div>
);

const DisplayHome = () => {
  const { isAudioMode, isVideoMode } = usePlatformMode();
  const { playFromLibrary, playAudioQueue } = useContext(PlayerContext);
  const { openVideo } = useVideoPlayer();
  const navigate = useNavigate();
  const { isAdFree, planSlug } = useAuth();

  const [showDisclaimer, setShowDisclaimer] = useState(false);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  // Audio platform state
  const [audioMood, setAudioMood] = useState("all");
  const [audioMixes, setAudioMixes] = useState([]);
  const [audioSections, setAudioSections] = useState([]);
  const [audioForYou, setAudioForYou] = useState([]);
  const [audioSongs, setAudioSongs] = useState([]);
  const [audioRecent, setAudioRecent] = useState([]);
  const [albums, setAlbums] = useState([]);

  // Video platform state
  const [videoType, setVideoType] = useState("all");
  const [videoMixes, setVideoMixes] = useState([]);
  const [videoSections, setVideoSections] = useState([]);
  const [videoForYou, setVideoForYou] = useState([]);
  const [allVideos, setAllVideos] = useState([]);
  const [videoRecent, setVideoRecent] = useState([]);

  useEffect(() => {
    if (localStorage.getItem("show_disclaimer") === "1") {
      setShowDisclaimer(true);
    }
  }, []);

  useEffect(() => {
    let alive = true;
    const uid = getCurrentUserId();

    const loadPlatformFeed = async () => {
      setLoading(true);
      setErr("");
      try {
        if (isAudioMode) {
          const [mixRes, secRes, forYouRes, songsRes, albumsRes, recentRes] = await Promise.allSettled([
            fetchAudioDailyMixes(),
            listHomeSections("audio"),
            fetchAudioForYou(18, audioMood),
            listSongs(""),
            listAlbums("", "audio"),
            uid ? recentSongs(uid, 12) : Promise.resolve(null),
          ]);
          if (!alive) return;

          if (mixRes.status === "fulfilled") setAudioMixes(mixRes.value || []);
          if (secRes.status === "fulfilled") setAudioSections(secRes.value || []);
          if (forYouRes.status === "fulfilled") setAudioForYou(forYouRes.value || []);
          if (songsRes.status === "fulfilled") {
            setAudioSongs((songsRes.value || []).map(normalizeAudioItem).filter((s) => s?.id && s?.file));
          }
          if (albumsRes.status === "fulfilled") {
            setAlbums((albumsRes.value || []).map(normalizeAlbum));
          }
          if (recentRes.status === "fulfilled" && recentRes.value) {
            const rows = recentRes.value.recent || recentRes.value.songs || recentRes.value.data || [];
            setAudioRecent(rows.map(normalizeAudioItem).filter((s) => s?.id && s?.file));
          }
        } else {
          const [mixRes, secRes, forYouRes, vidsRes, ytRecRes] = await Promise.allSettled([
            fetchVideoDailyMixes(),
            listHomeSections("video"),
            fetchVideoForYou({ videoType, limit: 18 }),
            listYoutubeSongs("", videoType),
            uid ? recentYoutubeVideos(uid, 12) : Promise.resolve(null),
          ]);
          if (!alive) return;

          if (mixRes.status === "fulfilled") setVideoMixes(mixRes.value || []);
          if (secRes.status === "fulfilled") setVideoSections(secRes.value || []);
          if (forYouRes.status === "fulfilled") setVideoForYou(forYouRes.value || []);
          if (vidsRes.status === "fulfilled") {
            setAllVideos((vidsRes.value || []).map(normalizeVideoItem).filter((v) => v?.id && v?.videoId));
          }
          if (ytRecRes.status === "fulfilled" && ytRecRes.value) {
            const rows = ytRecRes.value.recent || ytRecRes.value.videos || ytRecRes.value.data || [];
            setVideoRecent(rows.map(normalizeVideoItem).filter((v) => v?.id && v?.videoId));
          }
        }
      } catch {
        if (alive) setErr("Failed to load home feed");
      } finally {
        if (alive) setLoading(false);
      }
    };

    loadPlatformFeed();
    return () => {
      alive = false;
    };
  }, [isAudioMode, audioMood, videoType]);

  const filteredAudioCatalog = useMemo(() => {
    if (audioMood === "all") return audioSongs;
    return audioSongs.filter((s) => String(s.mood || "").toLowerCase() === audioMood);
  }, [audioSongs, audioMood]);

  const closeDisclaimer = () => {
    localStorage.removeItem("show_disclaimer");
    setShowDisclaimer(false);
  };

  return (
    <div className="text-white">
      <Navbar />
      {showDisclaimer && <DisclaimerModal onClose={closeDisclaimer} />}

      <div className="mx-auto max-w-7xl px-2 sm:px-4">
        {/* Header */}
        <header className="pt-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-xs sm:text-sm text-white/70">
                {isAudioMode ? <Headphones size={16} /> : <Tv size={16} />}
                <span>
                  {isAudioMode
                    ? "Spotify-Grade Audio Stream • TF-IDF Radio & Autoplay"
                    : "Video Hub • Music Videos, Podcasts, Storytelling & More"}
                </span>
              </div>
              <h1 className="mt-1.5 text-3xl font-extrabold tracking-tight sm:text-4xl">
                {getGreeting()}
              </h1>
            </div>

            <PlatformToggle className="md:hidden" />
          </div>

          {/* Mood / Video Type Filter Bar */}
          <div className="mt-4">
            {isAudioMode ? (
              <AudioMoodBar value={audioMood} onChange={setAudioMood} />
            ) : (
              <VideoTypeFilterBar value={videoType} onChange={setVideoType} />
            )}
          </div>

          {err && (
            <div className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
              {err}
            </div>
          )}
        </header>


        {/* Spotify-style 1-Click Quick-Access Grid */}
        <section className="mt-6 grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          <button
            type="button"
            onClick={() => navigate("/liked")}
            className="group flex items-center gap-3 overflow-hidden rounded-xl border border-white/10 bg-white/[0.06] pr-3 text-left transition hover:bg-white/12"
          >
            <div className="grid h-13 w-13 shrink-0 place-items-center bg-gradient-to-br from-emerald-500 to-cyan-600">
              <Heart className="h-5 w-5 fill-white text-white" />
            </div>
            <span className="truncate text-xs sm:text-sm font-bold">Liked Collection</span>
          </button>

          {(isAudioMode ? audioMixes : videoMixes).slice(0, 4).map((mix) => (
            <button
              key={`quick-${mix.id}`}
              type="button"
              onClick={() => {
                if (!mix.items?.length) return;
                if (isAudioMode) playAudioQueue(mix.items, mix.items[0].id, { type: "mix", key: mix.id });
                else openVideo(mix.items[0], mix.items);
              }}
              className="group flex items-center gap-3 overflow-hidden rounded-xl border border-white/10 bg-white/[0.06] pr-3 text-left transition hover:bg-white/12"
            >
              <div className={`grid h-13 w-13 shrink-0 place-items-center bg-gradient-to-br ${mix.gradient} overflow-hidden`}>
                {mix.cover ? <img src={mix.cover} alt="" className="h-full w-full object-cover" /> : <Play className="h-4 w-4" />}
              </div>
              <span className="truncate text-xs sm:text-sm font-bold flex-1">{mix.title}</span>
              <span className="hidden sm:grid h-8 w-8 shrink-0 place-items-center rounded-full bg-emerald-400 text-black opacity-0 group-hover:opacity-100 transition">
                <Play className="h-3.5 w-3.5 fill-black ml-0.5" />
              </span>
            </button>
          ))}

          <button
            type="button"
            onClick={() => navigate("/pricing")}
            className="group flex items-center gap-3 overflow-hidden rounded-xl border border-amber-400/25 bg-gradient-to-r from-amber-500/15 to-purple-500/15 pr-3 text-left transition hover:from-amber-500/25 hover:to-purple-500/25"
          >
            <div className="grid h-13 w-13 shrink-0 place-items-center bg-amber-400/20 text-amber-300">
              <Crown className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs sm:text-sm font-bold">
                {isAdFree ? `Music4U ${planSlug.toUpperCase()}` : "Go Ad-Free"}
              </p>
              <p className="truncate text-[10px] text-white/60">
                {isAdFree ? "Zero Ads Active" : "Use MUSIC50 • 50% OFF"}
              </p>
            </div>
          </button>
        </section>

        {/* ================= AUDIO PLATFORM ================= */}
        {isAudioMode && (
          <main className="mt-7 space-y-10">
            {/* Spotify-Style Daily Mixes */}
            {audioMood === "all" && (
              <MediaSectionRow
                icon={Disc3}
                title="Daily Mixes For You"
                subtitle="Auto-clustered mixes adapting to your taste & time of day"
                loading={loading && !audioMixes.length}
                items={audioMixes}
                renderItem={(mix) => (
                  <DailyMixCard
                    key={mix.id}
                    mix={mix}
                    onPlay={() =>
                      mix.items?.length &&
                      playAudioQueue(mix.items, mix.items[0].id, { type: "mix", key: mix.id })
                    }
                  />
                )}
              />
            )}

            <MediaSectionRow
              icon={PlayCircle}
              title="Recently Played"
              subtitle="Pick up right where you left off"
              items={audioRecent}
              renderItem={(s) => (
                <SongItem
                  key={s.id}
                  id={s.id}
                  name={s.name}
                  image={s.image}
                  desc={s.desc}
                  file={s.file}
                  songObj={s}
                  onPlay={() => playAudioQueue(audioRecent, s.id, { type: "recent", key: "recent" })}
                />
              )}
            />

            <MediaSectionRow
              icon={Radio}
              title={audioMood === "all" ? "Made For You" : `Smart ${audioMood.charAt(0).toUpperCase() + audioMood.slice(1)} Mix`}
              subtitle="Ranked by TF-IDF taste affinity, audio features & completion signals"
              loading={loading && !audioForYou.length}
              items={audioForYou}
              renderItem={(s) => (
                <SongItem
                  key={s.id}
                  id={s.id}
                  name={s.name}
                  image={s.image}
                  desc={s.desc}
                  file={s.file}
                  songObj={s}
                  onPlay={() => playAudioQueue(audioForYou, s.id, { type: "radio", key: "for-you" })}
                />
              )}
            />

            {audioMood === "all" && (
              <MediaSectionRow
                icon={Star}
                title="Featured Albums"
                subtitle="Curated audio collections"
                loading={loading && !albums.length}
                items={albums}
                renderItem={(a) => <AlbumItem key={a.id} {...a} />}
              />
            )}

            {/* Dynamic Smart Rule-Engine Audio Sections */}
            {audioMood === "all" &&
              audioSections.map((section) => {
                const items = (section.songs || section.items || [])
                  .map(normalizeAudioItem)
                  .filter((s) => s?.id && s?.file);
                if (!items.length) return null;
                const key = section.key || section.id || section.title;
                return (
                  <MediaSectionRow
                    key={key}
                    icon={Sparkles}
                    title={section.title}
                    subtitle={section.subtitle}
                    items={items}
                    renderItem={(s) => (
                      <SongItem
                        key={s.id}
                        id={s.id}
                        name={s.name}
                        image={s.image}
                        desc={s.desc}
                        file={s.file}
                        songObj={s}
                        onPlay={() => playAudioQueue(items, s.id, { type: "section", key })}
                      />
                    )}
                  />
                );
              })}

            <MediaSectionRow
              icon={Headphones}
              title={audioMood === "all" ? "All Audio Tracks" : `All ${audioMood} Audio Tracks`}
              subtitle="Hover any track for Track Radio, Queue, Playlist & Like"
              items={filteredAudioCatalog}
              renderItem={(s) => (
                <SongItem
                  key={s.id}
                  id={s.id}
                  name={s.name}
                  image={s.image}
                  desc={s.desc}
                  file={s.file}
                  songObj={s}
                  onPlay={() =>
                    audioMood === "all"
                      ? playFromLibrary(s.id)
                      : playAudioQueue(filteredAudioCatalog, s.id, { type: "mood", key: audioMood })
                  }
                />
              )}
            />
          </main>
        )}

        {/* ================= VIDEO PLATFORM ================= */}
        {isVideoMode && (
          <main className="mt-7 space-y-10">
            {videoType === "all" && (
              <MediaSectionRow
                icon={Disc3}
                title="Daily Video Mixes"
                subtitle="Curated playlists for Music Videos, Podcasts, Storytelling & Docs"
                loading={loading && !videoMixes.length}
                items={videoMixes}
                renderItem={(mix) => (
                  <DailyMixCard
                    key={mix.id}
                    mix={mix}
                    onPlay={() => mix.items?.length && openVideo(mix.items[0], mix.items)}
                  />
                )}
              />
            )}

            <MediaSectionRow
              icon={Youtube}
              title="Recently Watched"
              subtitle="Resume your videos, podcasts & stories"
              items={videoRecent}
              renderItem={(v) => (
                <VideoCard key={v.id} item={v} onClick={() => openVideo(v, videoRecent)} />
              )}
            />

            <MediaSectionRow
              icon={Sparkles}
              title={videoType === "all" ? "Recommended Videos For You" : "Top Picks in This Format"}
              subtitle="Smart-ranked video feed with continuous autoplay"
              loading={loading && !videoForYou.length}
              items={videoForYou}
              renderItem={(v) => (
                <VideoCard key={v.id} item={v} onClick={() => openVideo(v, videoForYou)} />
              )}
            />

            {videoType === "all" &&
              videoSections.map((section) => {
                const items = (section.songs || section.items || [])
                  .map(normalizeVideoItem)
                  .filter((v) => v?.id && v?.videoId);
                if (!items.length) return null;
                const key = section.key || section.id || section.title;
                return (
                  <MediaSectionRow
                    key={key}
                    icon={Youtube}
                    title={section.title}
                    subtitle={section.subtitle}
                    items={items}
                    renderItem={(v) => (
                      <VideoCard key={v.id} item={v} onClick={() => openVideo(v, items)} />
                    )}
                  />
                );
              })}

            <MediaSectionRow
              icon={Tv}
              title={videoType === "all" ? "Full Video Catalog" : "Filtered Videos"}
              subtitle="Hover any card to save to a Video Playlist or Like"
              loading={loading && !allVideos.length}
              items={allVideos}
              renderItem={(v) => (
                <VideoCard key={v.id} item={v} onClick={() => openVideo(v, allVideos)} />
              )}
            />
          </main>
        )}
      </div>
    </div>
  );
};

export default DisplayHome;
