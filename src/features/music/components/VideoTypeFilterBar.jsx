import React from "react";

export const VIDEO_TYPE_FILTERS = [
  { key: "all", label: "All Videos" },
  { key: "music_video", label: "Music Videos" },
  { key: "podcast", label: "Podcasts" },
  { key: "storytelling", label: "Storytelling" },
  { key: "live_session", label: "Live Sessions" },
  { key: "documentary", label: "Documentaries" },
  { key: "educational", label: "Educational" },
  { key: "comedy", label: "Comedy" },
];

export default function VideoTypeFilterBar({ value = "all", onChange }) {
  return (
    <div className="flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {VIDEO_TYPE_FILTERS.map((f) => {
        const active = value === f.key;
        return (
          <button
            key={f.key}
            type="button"
            onClick={() => onChange(f.key)}
            className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
              active
                ? "border-white bg-white text-black shadow"
                : "border-white/15 bg-white/5 text-white/80 hover:bg-white/10 hover:text-white"
            }`}
          >
            {f.label}
          </button>
        );
      })}
    </div>
  );
}
