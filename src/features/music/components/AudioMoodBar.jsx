import React from "react";

export const AUDIO_MOODS = [
  { key: "all", label: "All Audio" },
  { key: "chill", label: "Chill & Lo-Fi" },
  { key: "energetic", label: "Energetic" },
  { key: "romantic", label: "Romantic" },
  { key: "party", label: "Party" },
  { key: "workout", label: "Workout & Phonk" },
  { key: "calm", label: "Calm & Sleep" },
  { key: "happy", label: "Happy" },
];

export default function AudioMoodBar({ value = "all", onChange }) {
  return (
    <div className="flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {AUDIO_MOODS.map((m) => {
        const active = value === m.key;
        return (
          <button
            key={m.key}
            type="button"
            onClick={() => onChange(m.key)}
            className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
              active
                ? "border-white bg-white text-black shadow"
                : "border-white/15 bg-white/5 text-white/80 hover:bg-white/10 hover:text-white"
            }`}
          >
            {m.label}
          </button>
        );
      })}
    </div>
  );
}
