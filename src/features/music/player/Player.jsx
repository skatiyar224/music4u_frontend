import React, { useContext, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Heart, Radio, SlidersHorizontal, Moon, FolderPlus, Crown, ExternalLink } from "lucide-react";
import { trackAdEvent } from "../services/adApi";
import { toast } from "sonner";
import { assets } from "@/assets/assets";
import { PlayerContext, usePlayerTime, EQ_PRESETS } from "./context/PlayerContext";

const Player = () => {
  const {
    showPlayer,
    track,
    seekBar,
    seekBg,
    playerStatus,
    play,
    pause,
    previous,
    next,
    seekSong,
    isShuffle,
    toggleShuffle,
    repeatMode,
    toggleLoop,
    autoPlay,
    toggleAutoPlay,
    volume,
    setVolumePercent,
    volumeUp,
    volumeDown,
    audioRef,
    queueDrawerOpen,
    setQueueDrawerOpen,
    userQueue,
    isAudioLiked,
    toggleLikeAudio,
    eqPreset,
    applyEqPreset,
    sleepTimerMode,
    sleepRemainingSec,
    setSleepTimer,
    openAddToPlaylist,
    activeAd,
    adSkipCountdown,
    skipActiveAd,
  } = useContext(PlayerContext);

  const time = usePlayerTime();
  const navigate = useNavigate();
  const location = useLocation();

  const volBg = useRef(null);
  const mobileSeekBgRef = useRef(null);
  const [dragPct, setDragPct] = useState(null);
  const [openMenu, setOpenMenu] = useState(null); // 'eq' | 'sleep' | null

  const isNowPlaying = location.pathname === "/now-playing";
  const shouldShow = showPlayer && !isNowPlaying;

  if (!shouldShow) return null;

  const liked = track?.id ? isAudioLiked(track.id) : false;

  const onLikeClick = async (e) => {
    e.stopPropagation();
    if (!track?.id) return;
    try {
      const res = await toggleLikeAudio(track.id);
      if (res?.requiresLogin) {
        toast.info("Login to save liked songs");
        navigate("/login");
        return;
      }
      toast.success(res.liked ? "Added to Liked Songs" : "Removed from Liked Songs");
    } catch {
      toast.error("Could not update like");
    }
  };

  const onVolumeClick = (e) => {
    if (!volBg.current) return;
    const pct = e.nativeEvent.offsetX / volBg.current.offsetWidth;
    setVolumePercent(pct);
  };

  const openNowPlaying = () => {
    if (!track?.id) return;
    navigate("/now-playing");
  };

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
      else await document.exitFullscreen();
    } catch {}
  };

  const imgSrc = track?.image || undefined;
  const totalSeconds = (time?.totalTime?.minute || 0) * 60 + (time?.totalTime?.second || 0);
  const currentSeconds = (time?.currentTime?.minute || 0) * 60 + (time?.currentTime?.second || 0);
  const basePct = totalSeconds > 0 ? (currentSeconds / totalSeconds) * 100 : 0;
  const progressPct = dragPct ?? basePct;

  const handleSeekPointerDown = (e) => {
    if (!mobileSeekBgRef.current || !audioRef?.current) return;
    e.preventDefault();
    const slider = mobileSeekBgRef.current;
    const audio = audioRef.current;
    const rect = slider.getBoundingClientRect();

    const updateFromClientX = (clientX) => {
      if (!rect.width) return;
      let pct = ((clientX - rect.left) / rect.width) * 100;
      pct = Math.max(0, Math.min(100, pct));
      setDragPct(pct);
      if (audio.duration && !Number.isNaN(audio.duration)) {
        audio.currentTime = (pct / 100) * audio.duration;
      }
    };

    updateFromClientX(e.clientX);
    slider.setPointerCapture?.(e.pointerId);
    const handleMove = (moveEv) => updateFromClientX(moveEv.clientX);
    const handleUp = () => {
      slider.releasePointerCapture?.(e.pointerId);
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleUp);
      setDragPct(null);
    };
    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handleUp);
  };

  const sleepMinLeft = sleepRemainingSec > 0 ? Math.ceil(sleepRemainingSec / 60) : 0;

  return (
    <div
      className="
        fixed left-0 right-0 z-40
        bottom-14 lg:bottom-0
        bg-black/95
        sm:bg-gradient-to-t sm:from-black/95 sm:via-black/90 sm:to-black/95
        supports-backdrop-filter:bg-black/80 backdrop-blur-xl
        text-white border-t border-white/10
      "
    >

      {/* SPONSORED AUDIO AD BANNER (FREE TIER) */}
      {activeAd && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-400/30 bg-gradient-to-r from-amber-500/20 via-orange-500/15 to-purple-500/20 px-4 py-2 text-xs">
          <div className="flex items-center gap-2.5 min-w-0">
            {activeAd.banner_url && (
              <img src={activeAd.banner_url} alt="" className="h-8 w-8 rounded object-cover border border-white/20 shrink-0" />
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="rounded bg-amber-400 px-1.5 py-0.5 text-[9px] font-bold uppercase text-black">AD</span>
                <span className="font-semibold text-white truncate">{activeAd.title}</span>
                <span className="hidden sm:inline text-white/60 truncate">• {activeAd.advertiser}</span>
              </div>
              {activeAd.description && (
                <p className="hidden md:block text-[11px] text-white/70 truncate max-w-xl">{activeAd.description}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                trackAdEvent(activeAd.id, "click");
                if (activeAd.click_url?.startsWith("http")) window.open(activeAd.click_url, "_blank");
                else navigate(activeAd.click_url || "/pricing");
              }}
              className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-black hover:bg-white/90"
            >
              {activeAd.cta_text || "Learn More"} <ExternalLink className="h-3 w-3" />
            </button>

            <button
              type="button"
              onClick={() => navigate("/pricing")}
              className="inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-500/20 px-3 py-1 text-[11px] font-semibold text-emerald-200 hover:bg-emerald-500/30"
            >
              <Crown className="h-3 w-3" /> Remove Ads
            </button>

            <button
              type="button"
              disabled={adSkipCountdown > 0}
              onClick={skipActiveAd}
              className="rounded-full border border-white/25 bg-black/50 px-3 py-1 text-[11px] font-semibold text-white disabled:opacity-50 hover:bg-white/15"
            >
              {adSkipCountdown > 0 ? `Skip in ${adSkipCountdown}s` : "Skip Ad →"}
            </button>
          </div>
        </div>
      )}

      {/* MOBILE SEEK BAR */}
      <div className="sm:hidden px-3 pt-1 pb-1 flex items-center gap-2">
        <span className="text-[10px] tabular-nums w-8 text-right">
          {time.currentTime.minute}:{String(time.currentTime.second).padStart(2, "0")}
        </span>
        <div
          ref={mobileSeekBgRef}
          className="relative flex-1 h-1 rounded-full bg-white/25 cursor-pointer"
          onPointerDown={handleSeekPointerDown}
        >
          <div className="absolute inset-y-0 left-0 rounded-full bg-white" style={{ width: `${progressPct}%` }} />
          <div
            className="absolute -top-1 w-3 h-3 rounded-full bg-white shadow-md shadow-black/70 transform -translate-x-1/2"
            style={{ left: `${progressPct}%` }}
          />
        </div>
        <span className="text-[10px] tabular-nums w-8">
          {time.totalTime.minute}:{String(time.totalTime.second).padStart(2, "0")}
        </span>
      </div>

      {/* MAIN ROW */}
      <div className="grid grid-cols-2 sm:grid-cols-3 items-center gap-2 px-2 py-2 sm:gap-4 md:gap-6 sm:px-4 md:px-6 sm:py-3">
        {/* LEFT: Track info + Like + Add to Playlist */}
        <div className="order-1 flex items-center gap-2 sm:gap-3 min-w-0">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 cursor-pointer" onClick={openNowPlaying}>
            <img
              className="w-11 h-11 md:w-12 md:h-12 rounded object-cover shrink-0 sm:rounded-md sm:shadow-sm sm:shadow-black/60 bg-white/10"
              src={imgSrc}
              alt={track?.name || "Artwork"}
            />
            <div className="min-w-0 leading-tight">
              <p className="text-[12px] md:text-sm font-medium truncate">{track.name}</p>
              <p className="text-[10px] md:text-[11px] text-white/60 truncate">{track.desc}</p>
              <p className="hidden md:block text-[10px] text-white/40 mt-0.5">
                Click for Now Playing • Space to Play/Pause
              </p>
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={onLikeClick}
              className={`rounded-full p-1.5 transition ${liked ? "text-emerald-400" : "text-white/50 hover:text-white"}`}
              title={liked ? "Unlike" : "Like song"}
            >
              <Heart className={`h-4 w-4 ${liked ? "fill-emerald-400" : ""}`} />
            </button>
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); if (track?.id) openAddToPlaylist(track, "audio"); }}
              className="rounded-full p-1.5 text-white/50 hover:text-white transition"
              title="Add to playlist"
            >
              <FolderPlus className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* CENTER CONTROLS */}
        <div className="order-2 flex items-center justify-end gap-3 min-w-0 sm:justify-center sm:flex-col sm:items-center sm:gap-2 md:gap-2.5">
          <div className="flex items-center justify-end sm:justify-center gap-3 sm:bg-white/5 sm:px-3 md:px-4 sm:py-1.5 sm:rounded-full sm:shadow-sm sm:shadow-black/40">
            <img
              onClick={toggleShuffle}
              className={`cursor-pointer w-4 sm:w-5 ${isShuffle ? "opacity-100" : "opacity-50 hover:opacity-100"}`}
              src={assets.shuffle_icon}
              alt="shuffle"
              title={isShuffle ? "Shuffle: ON" : "Shuffle: OFF"}
            />
            <img onClick={() => { if (!activeAd) previous(); }} className="cursor-pointer w-5 sm:w-6" src={assets.prev_icon} alt="prev" />
            {playerStatus ? (
              <img
                onClick={pause}
                className="cursor-pointer w-6 sm:w-7 md:w-8 sm:h-7 md:h-8 sm:p-1 sm:bg-white/30 sm:rounded-full sm:shadow-md sm:hover:scale-105 sm:active:scale-95 sm:transition-transform"
                src={assets.pause_icon}
                alt="pause"
              />
            ) : (
              <img
                onClick={play}
                className="cursor-pointer w-6 sm:w-7 md:w-8 sm:h-7 md:h-8 sm:p-1 sm:bg-white/30 sm:rounded-full sm:shadow-md sm:hover:scale-105 sm:active:scale-95 sm:transition-transform"
                src={assets.play_icon}
                alt="play"
              />
            )}
            <img onClick={() => { if (!activeAd) next({ fromEnd: false }); }} className="cursor-pointer w-5 sm:w-6" src={assets.next_icon} alt="next" />
            <div className="relative flex items-center">
              <img
                onClick={toggleLoop}
                className={`cursor-pointer w-4 sm:w-5 ${repeatMode !== "off" ? "opacity-100" : "opacity-50 hover:opacity-100"}`}
                src={assets.loop_icon}
                alt="repeat"
                title={`Repeat: ${repeatMode.toUpperCase()}`}
              />
              {repeatMode === "one" && (
                <span className="pointer-events-none absolute -right-1.5 -top-1 rounded-full bg-emerald-400 px-1 text-[8px] font-bold text-black">
                  1
                </span>
              )}
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-2 md:gap-3 w-full max-w-[480px]">
            <span className="text-[10px] md:text-[11px] tabular-nums w-8 text-right">
              {time.currentTime.minute}:{String(time.currentTime.second).padStart(2, "0")}
            </span>
            <div ref={seekBg} onClick={(e) => { if (!activeAd) seekSong(e); }} className="relative flex-1 h-1 rounded-full bg-white/25 cursor-pointer" title="Seek">
              <div ref={seekBar} className="absolute inset-y-0 left-0 rounded-full bg-white" style={{ width: `${progressPct}%` }} />
              <div
                className="absolute -top-1 w-3 h-3 rounded-full bg-white shadow-md shadow-black/70 transform -translate-x-1/2"
                style={{ left: `${progressPct}%` }}
              />
            </div>
            <span className="text-[10px] md:text-[11px] tabular-nums w-8">
              {time.totalTime.minute}:{String(time.totalTime.second).padStart(2, "0")}
            </span>
          </div>
        </div>

        {/* RIGHT UTILITIES: EQ + Sleep Timer + Autoplay + Queue + Volume + Fullscreen */}
        <div className="relative order-3 hidden sm:flex items-center justify-end gap-1 md:gap-2 min-w-0">
          <div className="hidden lg:flex items-center gap-1.5 pr-2 border-r border-white/10">
            {/* Equalizer Popover Trigger */}
            <button
              type="button"
              onClick={() => setOpenMenu((m) => (m === "eq" ? null : "eq"))}
              className={`rounded-full p-1.5 transition ${eqPreset !== "flat" ? "text-cyan-400 bg-cyan-400/10" : "text-white/55 hover:text-white"}`}
              title={`Equalizer: ${EQ_PRESETS[eqPreset]?.label}`}
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>

            {/* Sleep Timer Popover Trigger */}
            <button
              type="button"
              onClick={() => setOpenMenu((m) => (m === "sleep" ? null : "sleep"))}
              className={`inline-flex items-center gap-1 rounded-full p-1.5 transition ${
                sleepTimerMode !== "off" ? "text-purple-300 bg-purple-400/15 px-2" : "text-white/55 hover:text-white"
              }`}
              title="Sleep Timer"
            >
              <Moon className="w-4 h-4" />
              {sleepMinLeft > 0 && <span className="text-[10px] font-bold">{sleepMinLeft}m</span>}
            </button>

            {/* Smart Autoplay Toggle */}
            <button
              type="button"
              onClick={toggleAutoPlay}
              className={`rounded-full p-1.5 transition ${autoPlay ? "text-emerald-400 bg-emerald-400/10" : "text-white/50 hover:text-white"}`}
              title={autoPlay ? "Smart Radio Autoplay: ON" : "Smart Radio Autoplay: OFF"}
            >
              <Radio className="w-4 h-4" />
            </button>

            {/* Queue Drawer Trigger */}
            <button
              type="button"
              onClick={() => setQueueDrawerOpen(!queueDrawerOpen)}
              className={`relative rounded-full p-1.5 transition ${queueDrawerOpen ? "bg-white/20" : "hover:bg-white/10"}`}
              title="Open Queue & Up Next"
            >
              <img className="w-4" src={assets.queue_icon} alt="queue" />
              {userQueue.length > 0 && (
                <span className="absolute -right-1 -top-1 grid h-4 w-4 place-items-center rounded-full bg-emerald-400 text-[9px] font-bold text-black">
                  {userQueue.length}
                </span>
              )}
            </button>
          </div>

          {/* Popover Menu for EQ / Sleep Timer */}
          {openMenu === "eq" && (
            <div className="absolute bottom-14 right-24 z-50 w-48 rounded-2xl border border-white/15 bg-[#101218] p-2.5 shadow-2xl">
              <p className="px-2 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-white/50">
                5-Band Equalizer
              </p>
              <div className="space-y-1">
                {Object.entries(EQ_PRESETS).map(([k, p]) => (
                  <button
                    key={k}
                    onClick={() => { applyEqPreset(k); setOpenMenu(null); }}
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                      eqPreset === k ? "bg-white text-black" : "text-white/80 hover:bg-white/10"
                    }`}
                  >
                    <span>{p.label}</span>
                    {eqPreset === k && <span className="text-[10px]">●</span>}
                  </button>
                ))}
              </div>
            </div>
          )}

          {openMenu === "sleep" && (
            <div className="absolute bottom-14 right-20 z-50 w-48 rounded-2xl border border-white/15 bg-[#101218] p-2.5 shadow-2xl">
              <p className="px-2 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-white/50">
                Sleep Timer
              </p>
              <div className="space-y-1">
                {[
                  { key: "off", label: "Off" },
                  { key: "15", label: "15 minutes" },
                  { key: "30", label: "30 minutes" },
                  { key: "45", label: "45 minutes" },
                  { key: "60", label: "60 minutes" },
                  { key: "end_of_track", label: "End of Track" },
                ].map((opt) => (
                  <button
                    key={opt.key}
                    onClick={() => { setSleepTimer(opt.key); setOpenMenu(null); }}
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                      sleepTimerMode === opt.key ? "bg-white text-black" : "text-white/80 hover:bg-white/10"
                    }`}
                  >
                    <span>{opt.label}</span>
                    {sleepTimerMode === opt.key && <span className="text-[10px]">●</span>}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Volume */}
          <div className="hidden md:flex items-center gap-2 pl-2">
            <img className="w-4" src={assets.volume_icon} alt="volume" />
            <button onClick={volumeDown} className="inline-flex items-center justify-center px-1.5 py-0.5 text-[10px] rounded-full bg-white/10 hover:bg-white/15">–</button>
            <div ref={volBg} onClick={onVolumeClick} className="w-20 lg:w-24 h-0.5 rounded-full bg-white/25 cursor-pointer relative" title={`Volume: ${Math.round(volume * 100)}%`}>
              <div className="absolute left-0 top-0 h-0.5 rounded-full bg-white" style={{ width: `${Math.round(volume * 100)}%` }} />
            </div>
            <button onClick={volumeUp} className="inline-flex items-center justify-center px-1.5 py-0.5 text-[10px] rounded-full bg-white/10 hover:bg-white/15">+</button>
          </div>

          {/* Now Playing + Fullscreen */}
          <div className="hidden md:flex items-center gap-2 pl-2">
            <img onClick={openNowPlaying} className="w-4 cursor-pointer" src={assets.mini_player_icon} alt="now-playing" title="Now Playing" />
            <img onClick={toggleFullscreen} className="w-4 cursor-pointer" src={assets.zoom_icon} alt="fullscreen" title="Toggle Fullscreen" />
          </div>
        </div>
      </div>
    </div>
  );
};

export default Player;
