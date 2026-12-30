import React, { useContext } from "react";
import { PlayCircle, Heart, FolderPlus } from "lucide-react";
import { toast } from "sonner";
import { useVideoPlayer } from "../context/VideoPlayerContext";
import { PlayerContext } from "../player/context/PlayerContext";

export const VIDEO_TYPE_LABELS = {
  music_video: "Music Video",
  podcast: "Podcast",
  storytelling: "Storytelling",
  live_session: "Live Session",
  documentary: "Documentary",
  educational: "Educational",
  comedy: "Comedy",
  other: "Video",
};

const fmtDur = (sec) => {
  if (!sec || Number.isNaN(Number(sec))) return "";
  const s = Math.max(0, Math.floor(Number(sec)));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  return h > 0
    ? `${h}:${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`
    : `${m}:${String(r).padStart(2, "0")}`;
};

const VideoCard = React.memo(function VideoCard({ item, onClick }) {
  const { isVideoLiked, toggleLikeVideo } = useVideoPlayer();
  const { openAddToPlaylist } = useContext(PlayerContext);

  const typeLabel = VIDEO_TYPE_LABELS[item.video_type] || "Video";
  const dur = fmtDur(item.duration_seconds);
  const liked = item?.id ? isVideoLiked(item.id) : false;

  const handleLike = async (e) => {
    e.stopPropagation();
    try {
      const res = await toggleLikeVideo(item.id);
      if (res?.requiresLogin) {
        toast.info("Login to like videos");
        return;
      }
      toast.success(res.liked ? "Saved to Liked Videos" : "Removed from Liked Videos");
    } catch {}
  };

  const handlePlaylist = (e) => {
    e.stopPropagation();
    openAddToPlaylist(item, "video");
  };

  return (
    <div
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === "Enter" && onClick?.()}
      className="group w-[192px] sm:w-[216px] md:w-[244px] shrink-0 text-left cursor-pointer"
      title={item.name}
    >
      <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-white/10 bg-black/40">
        <img
          src={item.image || item.thumb_url}
          alt={item.name}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-black/0 transition group-hover:bg-black/30" />

        <span className="absolute left-2 top-2 rounded-full border border-white/15 bg-black/75 px-2 py-0.5 text-[10px] font-semibold text-white/95 backdrop-blur">
          {typeLabel}
        </span>

        {/* Top-right hover quick actions */}
        <div className="absolute right-2 top-2 flex items-center gap-1 opacity-0 transition group-hover:opacity-100">
          <button
            type="button"
            onClick={handlePlaylist}
            className="rounded-full bg-black/80 p-1.5 text-white hover:bg-white hover:text-black transition"
            title="Add to Video Playlist"
          >
            <FolderPlus className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={handleLike}
            className="rounded-full bg-black/80 p-1.5 text-white hover:bg-black transition"
            title={liked ? "Unlike" : "Like video"}
          >
            <Heart className={`h-3.5 w-3.5 ${liked ? "fill-rose-400 text-rose-400" : ""}`} />
          </button>
        </div>

        {dur && (
          <span className="absolute bottom-2 right-2 rounded bg-black/80 px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-white">
            {dur}
          </span>
        )}

        <div className="absolute inset-0 flex items-center justify-center opacity-0 transition group-hover:opacity-100 pointer-events-none">
          <span className="rounded-full bg-white/90 p-2 text-black shadow-lg">
            <PlayCircle className="h-6 w-6" />
          </span>
        </div>
      </div>

      <p className="mt-2 text-sm font-medium leading-snug text-white line-clamp-2">
        {item.name}
      </p>
      <p className="mt-0.5 text-xs text-white/60 line-clamp-1">
        {item.channel_name || item.artist || item.desc}
      </p>
    </div>
  );
});

export default VideoCard;
