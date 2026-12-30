import React, { useContext, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Heart, Radio, FolderPlus, SlidersHorizontal, Moon, ChevronDown, Play } from "lucide-react";
import { toast } from "sonner";
import { PlayerContext, usePlayerTime, EQ_PRESETS } from "../player/context/PlayerContext";
import { assets } from "@/assets/assets";

const SONG_GRADIENTS = [
  { from: "#b91c1c", via: "#7f1d1d", to: "#020617" },
  { from: "#6b21a8", via: "#3b0764", to: "#020617" },
  { from: "#075985", via: "#0b1120", to: "#020617" },
  { from: "#047857", via: "#022c22", to: "#020617" },
  { from: "#9d174d", via: "#4a001f", to: "#020617" },
  { from: "#1d4ed8", via: "#020617", to: "#000000" },
  { from: "#854d0e", via: "#422006", to: "#020617" },
];

const getGradientForTrack = (track) => {
  const str = String(track?.id || track?.name || "0");
  let hash = 0;
  for (let i = 0; i < str.length; i++) hash = (hash * 31 + str.charCodeAt(i)) | 0;
  return SONG_GRADIENTS[Math.abs(hash) % SONG_GRADIENTS.length];
};

const fmt = (sec) => {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

export default function NowPlayingPage() {
  const {
    track,
    playerStatus,
    play,
    pause,
    previous,
    next,
    isShuffle,
    toggleShuffle,
    repeatMode,
    toggleLoop,
    autoPlay,
    toggleAutoPlay,
    audioRef,
    volume,
    setVolumePercent,
    queue,
    currentIndex,
    recommendedNext,
    playWithId,
    playAudioQueue,
    isAudioLiked,
    toggleLikeAudio,
    openAddToPlaylist,
    startTrackRadio,
    eqPreset,
    applyEqPreset,
    sleepTimerMode,
    setSleepTimer,
    playbackRate,
    setPlaybackRate,
  } = useContext(PlayerContext);

  const time = usePlayerTime();
  const navigate = useNavigate();
  const seekRef = useRef(null);
  const [showTools, setShowTools] = useState(false);

  const gradient = useMemo(() => getGradientForTrack(track), [track?.id, track?.name]);

  if (!track?.id) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center text-white/70 gap-3">
        <p>No audio song is playing yet.</p>
        <button onClick={() => navigate("/")} className="rounded-xl bg-white px-4 py-2 text-sm font-semibold text-black">
          Go to Music Home
        </button>
      </div>
    );
  }

  const currentSec = time.currentTime.minute * 60 + time.currentTime.second;
  const totalSec = Math.max(1, time.totalTime.minute * 60 + time.totalTime.second);
  const pct = Math.min(100, (currentSec / totalSec) * 100);
  const liked = isAudioLiked(track.id);

  const handleSeek = (e) => {
    if (!seekRef.current || !audioRef.current) return;
    const rect = seekRef.current.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    audioRef.current.currentTime = ratio * (audioRef.current.duration || 0);
  };

  const upcomingQueue = queue.slice(currentIndex + 1, currentIndex + 12);

  return (
    <div
      className="relative min-h-full rounded-2xl p-4 sm:p-8 text-white"
      style={{
        backgroundImage: `radial-gradient(circle at 10% 0%, ${gradient.from}, transparent 55%), linear-gradient(to bottom, ${gradient.via}, ${gradient.to})`,
      }}
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between mb-6">
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/35 px-3 py-1.5 text-xs font-semibold hover:bg-black/50"
        >
          <ChevronDown className="h-4 w-4" /> Back
        </button>
        <span className="text-[11px] uppercase tracking-[0.2em] text-white/70">Now Playing</span>
        <button
          onClick={() => setShowTools((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/35 px-3 py-1.5 text-xs font-semibold hover:bg-black/50"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" /> Audio FX
        </button>
      </div>

      {/* Main Split */}
      <div className="grid gap-8 lg:grid-cols-[340px_1fr] items-start">
        {/* Artwork */}
        <div className="mx-auto w-full max-w-[320px]">
          <div className="relative aspect-square overflow-hidden rounded-3xl border border-white/15 bg-black/40 shadow-2xl">
            <img src={track.image} alt={track.name} className="h-full w-full object-cover" />
            {playerStatus && (
              <div className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-black/75 px-3 py-1 text-[10px] font-semibold">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                LIVE AUDIO {track.bpm ? `• ${track.bpm} BPM` : ""}
              </div>
            )}
          </div>
        </div>

        {/* Controls & Meta */}
        <div className="space-y-5 min-w-0">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h1 className="text-2xl sm:text-4xl font-extrabold truncate">{track.name}</h1>
              <p className="mt-1 text-sm text-white/75 truncate">{track.desc || track.artist}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={async () => {
                  const res = await toggleLikeAudio(track.id);
                  if (res?.requiresLogin) return navigate("/login");
                  toast.success(res.liked ? "Saved to Liked Songs" : "Removed from Liked Songs");
                }}
                className={`rounded-full border p-2.5 transition ${
                  liked ? "border-emerald-400 bg-emerald-500/20 text-emerald-300" : "border-white/20 bg-white/10 hover:bg-white/20"
                }`}
                title="Like"
              >
                <Heart className={`h-4 w-4 ${liked ? "fill-emerald-400" : ""}`} />
              </button>
              <button
                onClick={() => openAddToPlaylist(track, "audio")}
                className="rounded-full border border-white/20 bg-white/10 p-2.5 hover:bg-white/20"
                title="Add to Playlist"
              >
                <FolderPlus className="h-4 w-4" />
              </button>
              <button
                onClick={() => startTrackRadio(track)}
                className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-3.5 py-2 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25"
              >
                <Radio className="h-3.5 w-3.5" /> Track Radio
              </button>
            </div>
          </div>

          {/* Seekbar */}
          <div>
            <div ref={seekRef} onClick={handleSeek} className="relative h-2 rounded-full bg-white/20 cursor-pointer">
              <div className="absolute inset-y-0 left-0 rounded-full bg-white" style={{ width: `${pct}%` }} />
              <div className="absolute -top-1 h-4 w-4 rounded-full bg-white shadow transform -translate-x-1/2" style={{ left: `${pct}%` }} />
            </div>
            <div className="mt-1.5 flex justify-between text-xs text-white/70 tabular-nums">
              <span>{fmt(currentSec)}</span>
              <span>{fmt(totalSec)}</span>
            </div>
          </div>

          {/* Transport Controls */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4 rounded-full border border-white/15 bg-black/30 px-5 py-2.5">
              <img onClick={toggleShuffle} src={assets.shuffle_icon} alt="shuffle" className={`w-5 cursor-pointer ${isShuffle ? "opacity-100" : "opacity-50"}`} />
              <img onClick={previous} src={assets.prev_icon} alt="prev" className="w-6 cursor-pointer" />
              <button
                onClick={playerStatus ? pause : play}
                className="grid h-12 w-12 place-items-center rounded-full bg-white text-black shadow-xl hover:scale-105 transition"
              >
                <img src={playerStatus ? assets.pause_icon : assets.play_icon} alt="play" className="w-5 invert" />
              </button>
              <img onClick={() => next({ fromEnd: false })} src={assets.next_icon} alt="next" className="w-6 cursor-pointer" />
              <img onClick={toggleLoop} src={assets.loop_icon} alt="repeat" className={`w-5 cursor-pointer ${repeatMode !== "off" ? "opacity-100" : "opacity-50"}`} title={`Repeat: ${repeatMode}`} />
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={toggleAutoPlay}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold ${
                  autoPlay ? "border-emerald-400 bg-emerald-500/20 text-emerald-200" : "border-white/20 bg-white/10 text-white/70"
                }`}
              >
                <Radio className="h-3.5 w-3.5" /> Autoplay {autoPlay ? "ON" : "OFF"}
              </button>
              <select
                value={playbackRate}
                onChange={(e) => setPlaybackRate(Number(e.target.value))}
                className="rounded-full border border-white/20 bg-black/40 px-3 py-1.5 text-xs font-semibold"
              >
                {[0.75, 1, 1.25, 1.5].map((r) => (
                  <option key={r} value={r} className="bg-black">{r}x</option>
                ))}
              </select>
            </div>
          </div>

          {/* Collapsible Audio FX Panel (5-Band EQ + Sleep Timer + Volume) */}
          {showTools && (
            <div className="grid gap-4 sm:grid-cols-2 rounded-2xl border border-white/15 bg-black/40 p-4">
              <div>
                <p className="text-xs font-semibold text-white/70 mb-2 flex items-center gap-1.5">
                  <SlidersHorizontal className="h-3.5 w-3.5" /> Equalizer Presets
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {Object.entries(EQ_PRESETS).map(([k, p]) => (
                    <button
                      key={k}
                      onClick={() => applyEqPreset(k)}
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        eqPreset === k ? "bg-white text-black" : "bg-white/10 text-white/80 hover:bg-white/20"
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-white/70 mb-2 flex items-center gap-1.5">
                  <Moon className="h-3.5 w-3.5" /> Sleep Timer
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {["off", "15", "30", "45", "60", "end_of_track"].map((m) => (
                    <button
                      key={m}
                      onClick={() => setSleepTimer(m)}
                      className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                        sleepTimerMode === m ? "bg-white text-black" : "bg-white/10 text-white/80 hover:bg-white/20"
                      }`}
                    >
                      {m === "end_of_track" ? "Track End" : m === "off" ? "Off" : `${m}m`}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Volume Slider */}
          <div className="flex items-center gap-3 max-w-xs">
            <img src={assets.volume_icon} alt="vol" className="w-4 opacity-75" />
            <input
              type="range"
              min="0"
              max="1"
              step="0.02"
              value={volume}
              onChange={(e) => setVolumePercent(Number(e.target.value))}
              className="w-full accent-white"
            />
            <span className="text-xs tabular-nums text-white/70 w-9">{Math.round(volume * 100)}%</span>
          </div>
        </div>
      </div>

      {/* Up Next & Algorithmic Radio Recommendations */}
      <div className="mt-10 grid gap-6 lg:grid-cols-2 border-t border-white/10 pt-6">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-widest text-white/60 mb-3">
            Up Next in Queue ({upcomingQueue.length})
          </h3>
          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {upcomingQueue.length === 0 ? (
              <p className="text-xs text-white/50">End of playlist — Smart Radio Autoplay will take over seamlessly.</p>
            ) : (
              upcomingQueue.map((s) => (
                <button
                  key={s.id}
                  onClick={() => playWithId(s.id)}
                  className="flex w-full items-center gap-3 rounded-xl bg-white/5 p-2 text-left hover:bg-white/15 transition"
                >
                  <img src={s.image} alt="" className="h-10 w-10 rounded-md object-cover bg-white/10" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{s.name}</p>
                    <p className="truncate text-xs text-white/60">{s.desc}</p>
                  </div>
                  <Play className="h-4 w-4 text-white/60" />
                </button>
              ))
            )}
          </div>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-widest text-emerald-300/80 mb-3">
            Smart Radio Recommendations
          </h3>
          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {recommendedNext.map((s) => (
              <button
                key={s.id}
                onClick={() => playAudioQueue(recommendedNext, s.id, { type: "radio", key: "np-radio" })}
                className="flex w-full items-center gap-3 rounded-xl border border-white/5 bg-black/25 p-2 text-left hover:bg-white/10 transition"
              >
                <img src={s.image} alt="" className="h-10 w-10 rounded-md object-cover bg-white/10" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{s.name}</p>
                  <p className="truncate text-xs text-white/60">{s.desc}</p>
                </div>
                {s.match_score && (
                  <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-200">
                    {Math.round(s.match_score * 100)}%
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
