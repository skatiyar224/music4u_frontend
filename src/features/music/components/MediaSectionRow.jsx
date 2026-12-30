import React, { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export default function MediaSectionRow({
  icon: Icon,
  title,
  subtitle,
  items = [],
  renderItem,
  loading = false,
  badge = null,
}) {
  const railRef = useRef(null);

  if (!loading && !items.length) return null;

  const scroll = (dir) => {
    const el = railRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth * 0.85, behavior: "smooth" });
  };

  return (
    <section>
      <div className="mb-3 flex items-end justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            {Icon && (
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-white/10 bg-white/5">
                <Icon size={16} />
              </span>
            )}
            <h2 className="truncate text-xl font-semibold sm:text-2xl">{title}</h2>
            {badge}
          </div>
          {subtitle && <p className="mt-1 text-xs text-white/50">{subtitle}</p>}
        </div>

        <div className="hidden gap-2 md:flex shrink-0">
          <button
            type="button"
            onClick={() => scroll(-1)}
            aria-label="Scroll left"
            className="rounded-lg border border-white/10 bg-white/5 p-1 hover:bg-white/10 transition"
          >
            <ChevronLeft size={18} />
          </button>
          <button
            type="button"
            onClick={() => scroll(1)}
            aria-label="Scroll right"
            className="rounded-lg border border-white/10 bg-white/5 p-1 hover:bg-white/10 transition"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>

      <div
        ref={railRef}
        className="flex gap-3 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {loading
          ? Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="h-44 w-44 shrink-0 animate-pulse rounded-xl border border-white/10 bg-white/5"
              />
            ))
          : items.map((item, idx) => renderItem(item, idx))}
      </div>
    </section>
  );
}
