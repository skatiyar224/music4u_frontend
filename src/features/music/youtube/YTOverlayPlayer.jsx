import React, { useEffect, useRef, useState, useMemo } from "react";
import {
  Youtube, X, Repeat, SkipBack, SkipForward,
  PlayCircle, Minimize2, Heart, Radio, Sparkles
} from "lucide-react";
import { toast } from "sonner";
import useYouTubeAPI from "./useYouTubeAPI";
import { API_BASE } from "@/features/music/lib/api";
import { getCurrentUserId, getAuthToken } from "@/features/music/lib/session";
import { useVideoPlayer } from "../context/VideoPlayerContext";
import { VIDEO_TYPE_LABELS } from "../components/VideoCard";
import { useNavigate } from "react-router-dom";
import { Crown, ExternalLink } from "lucide-react";
import { trackAdEvent } from "../services/adApi";

async function postYoutubeProgress({ userId, ytId, position, duration }) {
  try {
    const token = getAuthToken();
    await fetch(`${API_BASE}?q=user.yt_play.progress`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({
        user_id: String(userId),
        yt_id: String(ytId),
        yt_song_id: String(ytId),
        position: Math.max(0, Math.floor(position || 0)),
        position_seconds: Math.max(0, Math.floor(position || 0)),
        duration: duration ? Math.floor(duration) : undefined,
      }),
    });
  } catch {}
}

const SPEEDS = [0.75, 1, 1.25, 1.5, 2];

const YTOverlayPlayer = ({ open: propOpen, onClose: propOnClose }) => {
  const ctx = useVideoPlayer();
  const navigate = useNavigate();
  const apiReady = useYouTubeAPI();

  const containerRef = useRef(null);
  const playerRef = useRef(null);
  const timerRef = useRef(null);
  const loopOneRef = useRef(ctx.isLoopOne);

  const [duration, setDuration] = useState(0);
  const [current, setCurrent] = useState(0);

  const open = propOpen !== undefined ? propOpen : (ctx.isOpen && !ctx.isMinimized);
  const onClose = propOnClose || ctx.closeVideo;

  const {
    queue,
    currentIndex,
    currentVideo,
    upNext,
    loadingUpNext,
    autoPlay,
    toggleAutoPlay,
    isLoopOne,
    toggleLoopOne,
    playbackRate,
    setPlaybackRate,
    nextVideo,
    prevVideo,
    jumpToVideo,
    minimizeVideo,
    isVideoLiked,
    toggleLikeVideo,
    activeVideoAd,
    videoAdCountdown,
    finishVideoAd,
  } = ctx;

  const uid = getCurrentUserId();
  const videoId = currentVideo?.videoId || null;
  const title = currentVideo?.name || "Video";
  const liked = currentVideo?.id ? isVideoLiked(currentVideo.id) : false;

  useEffect(() => {
    loopOneRef.current = isLoopOne;
  }, [isLoopOne]);

  const isDataSaver = useMemo(() => {
    const c = navigator.connection;
    return c?.saveData || ["slow-2g", "2g"].includes(c?.effectiveType);
  }, []);

  const forceIframeLayering = () => {
    try {
      const iframe = playerRef.current?.getIframe?.();
      if (iframe) {
        iframe.style.position = "relative";
        iframe.style.zIndex = "0";
      }
    } catch {}
  };

  useEffect(() => {
    if (!open || !apiReady || !videoId || !containerRef.current || activeVideoAd) return;

    try {
      playerRef.current?.destroy();
    } catch {}
    containerRef.current.innerHTML = "";

    const player = new window.YT.Player(containerRef.current, {
      videoId,
      playerVars: {
        autoplay: 0,
        controls: 1,
        rel: 0,
        modestbranding: 1,
        playsinline: 1,
        iv_load_policy: 3,
      },
      events: {
        onReady: (ev) => {
          forceIframeLayering();
          try {
            ev.target.setPlaybackQuality(isDataSaver ? "small" : "medium");
            ev.target.setPlaybackRate(playbackRate);
          } catch {}
          setTimeout(() => {
            try {
              ev.target.playVideo();
            } catch {}
          }, 250);
          try {
            const mo = new MutationObserver(forceIframeLayering);
            mo.observe(containerRef.current, { childList: true, subtree: true });
            player.__mo = mo;
          } catch {}
        },
        onStateChange: (ev) => {
          if (ev.data === window.YT.PlayerState.PLAYING) {
            const dur = Math.floor(player.getDuration() || 0);
            setDuration(dur);

            if (timerRef.current) clearInterval(timerRef.current);
            timerRef.current = setInterval(() => {
              try {
                const pos = player.getCurrentTime() || 0;
                const d = player.getDuration() || dur;
                setCurrent(Math.floor(pos));
                if (uid && currentVideo?.id) {
                  postYoutubeProgress({
                    userId: uid,
                    ytId: String(currentVideo.id),
                    position: pos,
                    duration: d,
                  });
                }
              } catch {}
            }, 5000);
          }

          if (ev.data === window.YT.PlayerState.PAUSED) {
            if (timerRef.current) {
              clearInterval(timerRef.current);
              timerRef.current = null;
            }
          }

          if (ev.data === window.YT.PlayerState.ENDED) {
            if (loopOneRef.current && currentVideo?.videoId) {
              try {
                player.loadVideoById({ videoId: currentVideo.videoId, startSeconds: 0 });
              } catch {}
            } else {
              nextVideo({ fromEnd: true, completionRate: 1 });
            }
          }
        },
        onError: () => {
          nextVideo({ fromEnd: false, completionRate: 0 });
        },
      },
    });

    playerRef.current = player;
    setCurrent(0);

    return () => {
      try {
        if (player.__mo) player.__mo.disconnect();
        player.destroy();
      } catch {}
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [open, apiReady, videoId, isDataSaver, activeVideoAd]); // eslint-disable-line react-hooks/exhaustive-deps

  // Sync playback rate live
  useEffect(() => {
    try {
      playerRef.current?.setPlaybackRate?.(playbackRate);
    } catch {}
  }, [playbackRate]);

  // Combine remaining items in current playlist + algorithmic Up Next
  const playlistRemaining = useMemo(() => queue.slice(currentIndex + 1), [queue, currentIndex]);

  const handleLike = async () => {
    if (!currentVideo?.id) return;
    try {
      const res = await toggleLikeVideo(currentVideo.id);
      if (res?.requiresLogin) {
        toast.info("Login to like videos");
        return;
      }
      toast.success(res.liked ? "Saved to Liked Videos" : "Removed from Liked Videos");
    } catch {}
  };

  const handleNextClick = () => {
    const rate = duration > 0 ? Math.min(1, current / duration) : 0.25;
    nextVideo({ fromEnd: false, completionRate: rate });
  };

  if (!open || !currentVideo) return null;

  return (
    <div className="yt-overlay fixed inset-0 z-[999] bg-black flex flex-col text-white">
      <style>{`.yt-overlay iframe{position:relative!important;z-index:0!important}`}</style>

      {/* Top bar (Original UI preserved + video_type pill + minimize) */}
      <div className="relative z-20 flex items-center justify-between px-3 sm:px-4 py-3 sm:py-4 border-b border-white/10">
        <div className="flex items-center gap-2 sm:gap-3 max-w-[75%] sm:max-w-[80%]">
          <span className="grid h-8 w-8 sm:h-9 sm:w-9 shrink-0 place-items-center rounded-full bg-red-600/80">
            <Youtube size={18} className="text-white" />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <p className="text-sm sm:text-base font-medium text-white/95 truncate">{title}</p>
              <span className="hidden sm:inline-block shrink-0 rounded-full border border-white/15 bg-white/10 px-2 py-0.5 text-[10px] font-semibold">
                {VIDEO_TYPE_LABELS[currentVideo.video_type] || "Video"}
              </span>
            </div>
            {(currentVideo.channel_name || currentVideo.artist) && (
              <p className="text-xs text-white/55 truncate">
                {currentVideo.channel_name || currentVideo.artist}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={minimizeVideo}
            className="rounded-full border border-white/20 bg-white/10 p-1.5 sm:p-2 text-white hover:bg-white/20"
            title="Minimize to mini video bar"
          >
            <Minimize2 className="h-4 w-4 sm:h-5 sm:w-5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-white/20 bg-white/10 p-1.5 sm:p-2 text-white hover:bg-white/20"
            title="Close video player"
          >
            <X className="h-4 w-4 sm:h-5 sm:w-5" />
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 min-h-0 px-2 sm:px-4 py-3 pb-[calc(env(safe-area-inset-bottom,0px)+12px)] overflow-y-auto lg:overflow-hidden">
        <div className="flex h-full min-h-0 flex-col lg:flex-row gap-4 lg:gap-6">
          {/* Left: Video Canvas + Controls */}
          <div className="w-full lg:flex-[3] flex flex-col min-h-0">

            <div className="relative z-0 w-full rounded-xl border border-white/10 overflow-hidden bg-black aspect-video">
              {activeVideoAd ? (
                <div className="relative h-full w-full bg-black flex items-center justify-center">
                  {activeVideoAd.video_url ? (
                    <video
                      src={activeVideoAd.video_url}
                      autoPlay
                      playsInline
                      onEnded={() => finishVideoAd(true)}
                      className="h-full w-full object-contain"
                    />
                  ) : activeVideoAd.youtube_video_id ? (
                    <iframe
                      title={activeVideoAd.title}
                      src={`https://www.youtube.com/embed/${activeVideoAd.youtube_video_id}?autoplay=1&controls=0&rel=0&modestbranding=1`}
                      allow="autoplay; encrypted-media"
                      className="h-full w-full"
                    />
                  ) : (
                    <img src={activeVideoAd.banner_url} alt={activeVideoAd.title} className="h-full w-full object-cover opacity-80" />
                  )}

                  {/* Top-left Ad Badge */}
                  <div className="absolute left-3 top-3 z-20 flex items-center gap-2 rounded-full bg-black/80 px-3 py-1 text-xs border border-amber-400/40 backdrop-blur">
                    <span className="rounded bg-amber-400 px-1.5 py-0.5 text-[10px] font-bold text-black">SPONSORED AD</span>
                    <span className="font-semibold text-white">{activeVideoAd.advertiser}</span>
                  </div>

                  {/* Bottom Sponsor Bar + Skip Countdown */}
                  <div className="absolute inset-x-3 bottom-3 z-20 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/15 bg-black/85 p-3 backdrop-blur-md">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-white truncate">{activeVideoAd.title}</p>
                      <p className="text-xs text-white/70 truncate">{activeVideoAd.description}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          trackAdEvent(activeVideoAd.id, "click");
                          if (activeVideoAd.click_url?.startsWith("http")) window.open(activeVideoAd.click_url, "_blank");
                          else { onClose?.(); navigate(activeVideoAd.click_url || "/pricing"); }
                        }}
                        className="inline-flex items-center gap-1 rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-black hover:bg-white/90"
                      >
                        {activeVideoAd.cta_text || "Learn More"} <ExternalLink className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => { onClose?.(); navigate("/pricing"); }}
                        className="inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-500/20 px-3 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/30"
                      >
                        <Crown className="h-3.5 w-3.5" /> Go Ad-Free
                      </button>
                      <button
                        type="button"
                        disabled={videoAdCountdown > 0}
                        onClick={() => finishVideoAd(false)}
                        className="rounded-full border border-white/30 bg-white/15 px-4 py-1.5 text-xs font-bold text-white disabled:opacity-60 hover:bg-white/25"
                      >
                        {videoAdCountdown > 0 ? `Skip Ad in ${videoAdCountdown}s` : "Skip Ad →"}
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div ref={containerRef} className="w-full h-full" />
              )}
            </div>

            {/* Player Controls */}
            <div className="mt-3 flex flex-wrap items-center justify-center gap-3 sm:gap-4">
              <button
                type="button"
                onClick={prevVideo}
                className="flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-white hover:bg-white/20 transition"
                title="Previous Video"
              >
                <SkipBack className="h-4 w-4" />
                <span className="text-xs sm:text-sm">Prev</span>
              </button>

              <button
                type="button"
                onClick={toggleLoopOne}
                className={`flex items-center gap-2 rounded-full border px-4 py-2 text-xs sm:text-sm transition ${
                  isLoopOne
                    ? "border-emerald-400 bg-emerald-400/20 text-emerald-300"
                    : "border-white/20 bg-white/10 text-white hover:bg-white/20"
                }`}
                title="Replay current video"
              >
                <Repeat className="h-4 w-4" />
                <span>Replay</span>
              </button>

              <button
                type="button"
                onClick={handleNextClick}
                className="flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-white hover:bg-white/20 transition"
                title="Next Video"
              >
                <span className="text-xs sm:text-sm">Next</span>
                <SkipForward className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={toggleAutoPlay}
                className={`flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs sm:text-sm transition ${
                  autoPlay
                    ? "border-emerald-400 bg-emerald-400/15 text-emerald-300"
                    : "border-white/20 bg-white/10 text-white/75 hover:bg-white/20"
                }`}
                title="Autoplay smart recommended video when playlist ends"
              >
                <Radio className="h-4 w-4" />
                <span>Autoplay {autoPlay ? "ON" : "OFF"}</span>
              </button>

              <button
                type="button"
                onClick={handleLike}
                className={`flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs sm:text-sm transition ${
                  liked
                    ? "border-rose-400 bg-rose-500/20 text-rose-300"
                    : "border-white/20 bg-white/10 text-white hover:bg-white/20"
                }`}
                title="Like video"
              >
                <Heart className={`h-4 w-4 ${liked ? "fill-rose-400" : ""}`} />
                <span>{liked ? "Liked" : "Like"}</span>
              </button>

              {/* Playback Speed (ideal for Podcasts & Storytelling) */}
              <select
                value={playbackRate}
                onChange={(e) => setPlaybackRate(Number(e.target.value))}
                className="rounded-full border border-white/20 bg-white/10 px-3 py-2 text-xs font-semibold text-white outline-none"
                title="Playback speed"
              >
                {SPEEDS.map((sp) => (
                  <option key={sp} value={sp} className="bg-black text-white">
                    {sp}x
                  </option>
                ))}
              </select>
            </div>

            {currentVideo.description && (
              <p className="mt-3 hidden lg:block rounded-xl border border-white/10 bg-white/[0.04] p-3 text-xs text-white/70 line-clamp-2">
                {currentVideo.description}
              </p>
            )}
          </div>

          {/* Right: Up Next (Playlist Queue + Algorithmic Recommendations) */}
          <aside className="w-full lg:flex-[1.5] lg:max-w-sm xl:max-w-md flex flex-col min-h-0 lg:overflow-y-auto pr-1 space-y-4">
            {playlistRemaining.length > 0 && (
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-white/60">
                  Up Next in Playlist ({playlistRemaining.length})
                </p>
                <div className="space-y-1.5">
                  {playlistRemaining.map((item) => (
                    <button
                      key={`pl-${item.id}`}
                      type="button"
                      onClick={() => jumpToVideo(item)}
                      className="group w-full flex gap-3 rounded-lg hover:bg-white/10 p-1.5 text-left transition"
                    >
                      <div className="relative w-36 h-20 rounded-md overflow-hidden border border-white/10 bg-white/5 shrink-0">
                        <img src={item.image} alt={item.name} className="w-full h-full object-cover" loading="lazy" />
                        <span className="absolute left-1 top-1 rounded bg-black/75 px-1.5 py-0.5 text-[9px]">
                          {VIDEO_TYPE_LABELS[item.video_type] || "Video"}
                        </span>
                        <span className="absolute bottom-1 right-1 inline-flex p-1 rounded-full bg-white/90 text-black">
                          <PlayCircle className="h-3.5 w-3.5" />
                        </span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs sm:text-sm font-medium text-white/90 line-clamp-2">{item.name}</p>
                        <p className="text-[11px] text-white/55 line-clamp-1 mt-0.5">
                          {item.channel_name || item.desc}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div>
              <div className="mb-2 flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
                <span className="text-xs font-semibold uppercase tracking-wider text-white/70">
                  Smart Recommended Next {loadingUpNext ? "(loading…)" : ""}
                </span>
              </div>
              <div className="space-y-1.5">
                {upNext.map((item) => (
                  <button
                    key={`rec-${item.id}`}
                    type="button"
                    onClick={() => jumpToVideo(item)}
                    className="group w-full flex gap-3 rounded-lg hover:bg-white/10 p-1.5 text-left transition"
                  >
                    <div className="relative w-36 h-20 rounded-md overflow-hidden border border-white/10 bg-white/5 shrink-0">
                      <img src={item.image} alt={item.name} className="w-full h-full object-cover" loading="lazy" />
                      <span className="absolute left-1 top-1 rounded bg-black/75 px-1.5 py-0.5 text-[9px]">
                        {VIDEO_TYPE_LABELS[item.video_type] || "Video"}
                      </span>
                      <span className="absolute bottom-1 right-1 inline-flex p-1 rounded-full bg-white/90 text-black">
                        <PlayCircle className="h-3.5 w-3.5" />
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs sm:text-sm font-medium text-white/90 line-clamp-2">{item.name}</p>
                      <p className="text-[11px] text-white/55 line-clamp-1 mt-0.5">
                        {item.channel_name || item.desc}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};

export default YTOverlayPlayer;
