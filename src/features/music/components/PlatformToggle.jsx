import React from "react";
import { Headphones, Tv } from "lucide-react";
import { usePlatformMode } from "../context/PlatformModeContext";

export default function PlatformToggle({ className = "" }) {
  const { mode, setMode } = usePlatformMode();

  return (
    <div
      className={`inline-flex items-center gap-1 rounded-full border border-white/25 bg-white/10 p-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.25)] ${className}`}
      role="tablist"
      aria-label="Platform Mode"
    >
      <button
        type="button"
        role="tab"
        aria-selected={mode === "audio"}
        onClick={() => setMode("audio")}
        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
          mode === "audio"
            ? "bg-white/90 text-black shadow-[0_6px_18px_rgba(0,0,0,0.2)]"
            : "text-white/80 hover:bg-white/12 hover:text-white"
        }`}
        title="Spotify-style Audio Mode (Audio songs only)"
      >
        <Headphones className="h-3.5 w-3.5 shrink-0" />
        <span>Audio</span>
      </button>

      <button
        type="button"
        role="tab"
        aria-selected={mode === "video"}
        onClick={() => setMode("video")}
        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
          mode === "video"
            ? "bg-white/90 text-black shadow-[0_6px_18px_rgba(0,0,0,0.2)]"
            : "text-white/80 hover:bg-white/12 hover:text-white"
        }`}
        title="Video Hub (Music Videos, Podcasts, Storytelling & More)"
      >
        <Tv className="h-3.5 w-3.5 shrink-0" />
        <span>Video</span>
      </button>
    </div>
  );
}
