import React from "react";
import { Maximize2, SkipForward, X, Youtube } from "lucide-react";
import { useVideoPlayer } from "../context/VideoPlayerContext";
import { VIDEO_TYPE_LABELS } from "../components/VideoCard";

export default function MiniVideoPlayer() {
  const { isOpen, isMinimized, currentVideo, restoreVideo, nextVideo, closeVideo } = useVideoPlayer();

  if (!isOpen || !isMinimized || !currentVideo) return null;

  return (
    <div className="fixed right-4 bottom-20 lg:bottom-5 z-50 w-[320px] max-w-[calc(100vw-2rem)] rounded-2xl border border-white/20 bg-[#0b0d10]/95 p-2.5 text-white shadow-2xl backdrop-blur-xl">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={restoreVideo}
          className="relative h-14 w-24 shrink-0 overflow-hidden rounded-lg border border-white/15 bg-black"
          title="Expand video player"
        >
          <img
            src={currentVideo.image || currentVideo.thumb_url}
            alt={currentVideo.name}
            className="h-full w-full object-cover"
          />
          <span className="absolute inset-0 grid place-items-center bg-black/35">
            <Youtube className="h-5 w-5 text-red-500" />
          </span>
        </button>

        <div className="min-w-0 flex-1">
          <span className="inline-block rounded-full bg-white/10 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-white/80">
            {VIDEO_TYPE_LABELS[currentVideo.video_type] || "Video"}
          </span>
          <p className="mt-0.5 truncate text-xs font-semibold text-white">{currentVideo.name}</p>
          <p className="truncate text-[11px] text-white/60">
            {currentVideo.channel_name || currentVideo.artist}
          </p>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => nextVideo({ fromEnd: false, completionRate: 0.5 })}
            className="rounded-full bg-white/10 p-1.5 hover:bg-white/20"
            title="Next video"
          >
            <SkipForward className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={restoreVideo}
            className="rounded-full bg-white/10 p-1.5 hover:bg-white/20"
            title="Expand"
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={closeVideo}
            className="rounded-full bg-white/10 p-1.5 hover:bg-white/20"
            title="Close"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
