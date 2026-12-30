import React, { useContext, useEffect, useRef, useState } from "react";
import { ListPlus, Heart, FolderPlus, Radio } from "lucide-react";
import { toast } from "sonner";
import { PlayerContext } from "../player/context/PlayerContext";

const SongItem = React.memo(function SongItem({ name, image, desc, id, file, songObj, onPlay }) {
  const {
    playWithId,
    addToQueue,
    isAudioLiked,
    toggleLikeAudio,
    openAddToPlaylist,
    startTrackRadio,
    track,
    playerStatus,
  } = useContext(PlayerContext);

  const [overflow, setOverflow] = useState(false);
  const measureRef = useRef(null);

  const liked = id ? isAudioLiked(id) : false;
  const isCurrent = track?.id && String(track.id) === String(id);
  const payload = songObj || { id, name, image, desc, file };

  const handleClick = () => {
    if (typeof onPlay === "function") onPlay(id);
    else playWithId(id);
  };

  const handleQueue = (e) => {
    e.stopPropagation();
    if (payload.file || payload.file_path) {
      addToQueue(payload);
      toast.success(`Added "${name}" to queue`);
    }
  };

  const handleAddPlaylist = (e) => {
    e.stopPropagation();
    openAddToPlaylist(payload, "audio");
  };

  const handleRadio = (e) => {
    e.stopPropagation();
    startTrackRadio(payload);
  };

  const handleLike = async (e) => {
    e.stopPropagation();
    try {
      const res = await toggleLikeAudio(id);
      if (res?.requiresLogin) {
        toast.info("Login to like songs");
        return;
      }
      toast.success(res.liked ? "Saved to Liked Songs" : "Removed from Liked Songs");
    } catch {}
  };

  useEffect(() => {
    const el = measureRef.current;
    if (!el) return;
    setOverflow(el.scrollWidth > el.clientWidth + 1);
  }, [desc]);

  return (
    <div
      onClick={handleClick}
      className={`group w-[160px] md:w-[176px] lg:w-[186px] shrink-0 p-2.5 rounded-xl cursor-pointer transition border ${
        isCurrent
          ? "border-emerald-400/40 bg-white/12"
          : "border-transparent hover:border-white/10 hover:bg-white/10"
      }`}
      title={name}
    >
      <div className="relative w-full aspect-square overflow-hidden rounded-lg bg-white/10">
        <img src={image} alt={name} className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" loading="lazy" />

        {/* Playing pulse badge */}
        {isCurrent && playerStatus && (
          <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-emerald-500 px-2 py-0.5 text-[9px] font-bold text-black shadow">
            Playing
          </span>
        )}

        {/* Mood chip */}
        {payload.mood && !isCurrent && (
          <span className="absolute left-2 top-2 rounded-full border border-white/15 bg-black/65 px-2 py-0.5 text-[9px] font-semibold capitalize text-white/90 backdrop-blur">
            {payload.mood}
          </span>
        )}

        {/* Spotify-style quick hover action bar */}
        <div className="absolute inset-x-1.5 bottom-1.5 flex items-center justify-end gap-1 opacity-0 transition group-hover:opacity-100">
          <button
            type="button"
            onClick={handleRadio}
            className="rounded-full bg-black/80 p-1.5 text-white hover:bg-emerald-500 hover:text-black transition"
            title="Start Track Radio"
          >
            <Radio className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={handleAddPlaylist}
            className="rounded-full bg-black/80 p-1.5 text-white hover:bg-white hover:text-black transition"
            title="Add to Playlist"
          >
            <FolderPlus className="h-3.5 w-3.5" />
          </button>
          {(file || payload?.file || payload?.file_path) && (
            <button
              type="button"
              onClick={handleQueue}
              className="rounded-full bg-black/80 p-1.5 text-white hover:bg-white hover:text-black transition"
              title="Add to Queue"
            >
              <ListPlus className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={handleLike}
            className="rounded-full bg-black/80 p-1.5 text-white hover:bg-black transition"
            title={liked ? "Unlike" : "Like"}
          >
            <Heart className={`h-3.5 w-3.5 ${liked ? "fill-emerald-400 text-emerald-400" : ""}`} />
          </button>
        </div>
      </div>

      <p className={`font-bold mt-2 mb-0.5 text-sm truncate ${isCurrent ? "text-emerald-400" : "text-white"}`}>
        {name}
      </p>
      <p ref={measureRef} className="text-white/60 text-xs truncate" title={overflow ? desc : undefined}>
        {desc}
      </p>
    </div>
  );
});

export default SongItem;
