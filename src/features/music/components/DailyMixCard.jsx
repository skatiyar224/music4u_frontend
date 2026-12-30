import React from "react";
import { Play } from "lucide-react";

const DailyMixCard = React.memo(function DailyMixCard({ mix, onPlay }) {
  return (
    <button
      type="button"
      onClick={onPlay}
      className={`group relative w-[220px] sm:w-[248px] shrink-0 overflow-hidden rounded-2xl border border-white/15 bg-gradient-to-br ${mix.gradient || "from-indigo-600/80 via-purple-600/40 to-black"} p-4 text-left transition hover:scale-[1.02] hover:border-white/30`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="h-14 w-14 overflow-hidden rounded-xl border border-white/20 bg-black/40 shadow-lg shrink-0">
          {mix.cover && (
            <img src={mix.cover} alt={mix.title} className="h-full w-full object-cover" loading="lazy" />
          )}
        </div>
        <span className="grid h-10 w-10 place-items-center rounded-full bg-white text-black shadow-lg opacity-90 transition group-hover:scale-105 group-hover:opacity-100">
          <Play className="h-4 w-4 fill-black ml-0.5" />
        </span>
      </div>

      <div className="mt-4">
        <p className="truncate text-base font-bold text-white">{mix.title}</p>
        <p className="mt-1 line-clamp-2 text-xs text-white/75 leading-relaxed">{mix.subtitle}</p>
        <p className="mt-2 text-[10px] font-semibold uppercase tracking-wider text-white/55">
          {mix.track_count} {mix.platform === "video" ? "Videos" : "Tracks"} • Smart Mix
        </p>
      </div>
    </button>
  );
});

export default DailyMixCard;
