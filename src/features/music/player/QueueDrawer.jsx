import React, { useContext } from "react";
import { X, Play, Trash2, Sparkles, Radio } from "lucide-react";
import { PlayerContext } from "./context/PlayerContext";

export default function QueueDrawer() {
  const {
    queueDrawerOpen,
    setQueueDrawerOpen,
    track,
    queue,
    currentIndex,
    userQueue,
    recommendedNext,
    autoPlay,
    toggleAutoPlay,
    playWithId,
    playAudioQueue,
    removeFromUserQueue,
    clearUserQueue,
    smartReorderCurrentQueue,
  } = useContext(PlayerContext);

  if (!queueDrawerOpen) return null;

  const upNextFromPlaylist = queue.slice(currentIndex + 1);

  return (
    <div className="fixed inset-0 z-[70]">
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-xs"
        onClick={() => setQueueDrawerOpen(false)}
      />

      <aside className="absolute right-0 top-0 flex h-full w-full max-w-md flex-col border-l border-white/10 bg-[#0B0B0F] text-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-4">
          <div>
            <h3 className="text-base font-bold">Queue & Smart Radio</h3>
            <p className="text-xs text-white/55">Audio playback queue & autoplay</p>
          </div>
          <button
            type="button"
            onClick={() => setQueueDrawerOpen(false)}
            className="rounded-full border border-white/15 bg-white/5 p-1.5 hover:bg-white/15"
            aria-label="Close queue"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Autoplay Toggle Banner */}
        <div className="flex items-center justify-between border-b border-white/10 bg-white/[0.03] px-4 py-3">
          <div className="flex items-center gap-2">
            <Radio className="h-4 w-4 text-emerald-400" />
            <div>
              <p className="text-xs font-semibold">Smart Autoplay</p>
              <p className="text-[11px] text-white/55">
                Auto-play recommended audio when playlist ends
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={toggleAutoPlay}
            className={`relative flex h-6 w-11 items-center rounded-full border transition ${
              autoPlay
                ? "border-emerald-400 bg-emerald-500/80"
                : "border-white/25 bg-white/10"
            }`}
          >
            <span
              className={`h-4 w-4 rounded-full bg-white shadow transition ${
                autoPlay ? "translate-x-5" : "translate-x-1"
              }`}
            />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 space-y-6 overflow-y-auto px-4 py-4 pb-24">
          {/* Now Playing */}
          {track?.id && (
            <div>
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-white/50">
                Now Playing
              </p>
              <div className="flex items-center gap-3 rounded-xl border border-white/15 bg-white/10 p-2.5">
                <img
                  src={track.image}
                  alt={track.name}
                  className="h-11 w-11 rounded-md object-cover bg-white/10"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-white">{track.name}</p>
                  <p className="truncate text-xs text-white/65">{track.desc}</p>
                </div>
              </div>
            </div>
          )}

          {/* User Priority Queue */}
          {userQueue.length > 0 && (
            <div>
              <div className="mb-2 flex items-center justify-between">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-white/50">
                  Next in Your Queue ({userQueue.length})
                </p>
                <button
                  type="button"
                  onClick={clearUserQueue}
                  className="text-[11px] text-white/60 hover:text-white"
                >
                  Clear
                </button>
              </div>
              <div className="space-y-1.5">
                {userQueue.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-2"
                  >
                    <img
                      src={item.image}
                      alt={item.name}
                      className="h-10 w-10 rounded object-cover bg-white/10"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold">{item.name}</p>
                      <p className="truncate text-[11px] text-white/55">{item.desc}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFromUserQueue(item.id)}
                      className="rounded-lg p-1.5 text-white/60 hover:bg-white/10 hover:text-white"
                      title="Remove from queue"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Upcoming in Playlist */}
          {upNextFromPlaylist.length > 0 && (
            <div>
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-white/50">
                Up Next in Playlist ({upNextFromPlaylist.length})
              </p>
              <button
                type="button"
                onClick={smartReorderCurrentQueue}
                className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-cyan-400/30 bg-cyan-500/15 px-3 py-1 text-[11px] font-semibold text-cyan-200 hover:bg-cyan-500/25"
              >
                <Sparkles className="h-3 w-3" /> Smart Reorder (DJ BPM Flow)
              </button>
              <div className="space-y-1.5">
                {upNextFromPlaylist.slice(0, 15).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => playWithId(item.id)}
                    className="group flex w-full items-center gap-3 rounded-xl p-2 text-left hover:bg-white/10 transition"
                  >
                    <img
                      src={item.image}
                      alt={item.name}
                      className="h-10 w-10 rounded object-cover bg-white/10"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold">{item.name}</p>
                      <p className="truncate text-[11px] text-white/55">{item.desc}</p>
                    </div>
                    <Play className="h-3.5 w-3.5 opacity-0 group-hover:opacity-100" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Algorithmic Autoplay Recommendations */}
          {recommendedNext.length > 0 && (
            <div>
              <div className="mb-2 flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
                <p className="text-[11px] font-semibold uppercase tracking-wider text-white/50">
                  Autoplay Recommendations
                </p>
              </div>
              <div className="space-y-1.5">
                {recommendedNext.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => playAudioQueue(recommendedNext, item.id, { type: "radio", key: "smart" })}
                    className="group flex w-full items-center gap-3 rounded-xl border border-white/5 bg-white/[0.03] p-2 text-left hover:bg-white/10 transition"
                  >
                    <img
                      src={item.image}
                      alt={item.name}
                      className="h-10 w-10 rounded object-cover bg-white/10"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold">{item.name}</p>
                      <p className="truncate text-[11px] text-white/55">{item.desc}</p>
                    </div>
                    <Play className="h-3.5 w-3.5 opacity-0 group-hover:opacity-100" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
