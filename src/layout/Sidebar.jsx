import React, { useMemo, useState } from "react";
import { Heart, Search as SearchIcon } from "lucide-react";
import { assets } from "../assets/assets";
import { useNavigate, useLocation } from "react-router-dom";
import { useLayout } from "./context/LayoutContext";
import { usePlaylist } from "../features/music/playlists/context/PlaylistContext";
import NewPlaylistModal from "../features/music/playlists/components/NewPlaylistModal";
import { useAuth } from "@/features/auth/context/AuthContext";

const IconBtn = ({ label, active, onClick, children, compact }) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={label}
    aria-current={active ? "page" : undefined}
    title={label}
    className={[
      "group relative flex items-center gap-3 rounded-xl px-3 py-2 transition",
      "focus:outline-none focus-visible:ring-2 focus-visible:ring-white/35",
      active ? "bg-white/15 text-white" : "text-white/80 hover:bg-white/10 hover:text-white",
    ].join(" ")}
  >
    <span
      className={[
        "grid h-9 w-9 shrink-0 place-items-center rounded-xl border",
        active ? "border-white/20 bg-white/10" : "border-white/10 bg-white/5 group-hover:bg-white/8",
      ].join(" ")}
    >
      {children}
    </span>

    {!compact && (
      <span className="flex min-w-0 flex-1 items-center justify-between gap-3">
        <span className="truncate text-[14px] font-semibold">{label}</span>
        <span
          className={[
            "shrink-0 rounded-full px-2 py-[2px] text-[10px] font-semibold",
            active ? "bg-white text-black" : "bg-white/10 text-white/60",
          ].join(" ")}
        >
          {active ? "Active" : "Open"}
        </span>
      </span>
    )}

    <span
      className={[
        "ml-auto h-6 w-1 rounded-full transition",
        active ? "bg-white/80" : "bg-transparent group-hover:bg-white/20",
      ].join(" ")}
    />
  </button>
);

const PlaylistRow = ({ p, active, compact, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    title={p.description || p.name}
    className={[
      "group flex w-full items-center gap-3 rounded-xl px-3 py-2 transition",
      active ? "bg-white/12" : "hover:bg-white/8",
    ].join(" ")}
  >
    <span
      className={[
        "grid h-10 w-10 shrink-0 place-items-center rounded-xl border",
        active ? "border-white/20 bg-white/10" : "border-white/10 bg-white/5 group-hover:bg-white/8",
      ].join(" ")}
    >
      <img className="h-4 w-4 opacity-85" src={assets.queue_icon} alt="" />
    </span>

    {!compact && (
      <span className="min-w-0 flex-1 text-left">
        <span className="block truncate text-[13px] font-semibold text-white/90">{p.name}</span>
        <span className="block truncate text-[11px] text-white/55">
          {p.platform === "video" ? "Video" : "Audio"} • {p.songCount || 0} items
        </span>
      </span>
    )}

    <span
      className={[
        "ml-auto h-5 w-1 rounded-full transition",
        active ? "bg-white/80" : "bg-transparent group-hover:bg-white/20",
      ].join(" ")}
    />
  </button>
);

const Sidebar = () => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { isSidebarOpen, isMobileSidebarOpen, setIsMobileSidebarOpen } = useLayout();
  const { playlists } = usePlaylist();
  const { isLoggedIn } = useAuth();

  const [openCreate, setOpenCreate] = useState(false);
  const [query, setQuery] = useState("");
  const compact = !isSidebarOpen;

  const isHome = pathname === "/" || pathname.startsWith("/album");
  const isSearch = pathname.startsWith("/search");
  const isExplore = pathname.startsWith("/explore") || pathname.startsWith("/genre");
  const isLibrary = pathname.startsWith("/library") || pathname.startsWith("/playlist");
  const isLiked = pathname.startsWith("/liked");
  const isBlogs = pathname.startsWith("/blogs");

  const handleCreatePlaylist = () => {
    if (!isLoggedIn) {
      navigate("/login", { replace: true });
      return;
    }
    setOpenCreate(true);
  };

  const primaryNav = useMemo(
    () => [
      { key: "home", label: "Home", to: "/", icon: assets.home_icon, active: isHome },
      { key: "search", label: "Search", to: "/search", icon: assets.search_icon, active: isSearch },
      { key: "explore", label: "Explore", to: "/explore", icon: assets.stack_icon, active: isExplore },
      { key: "library", label: "Library", to: "/library", icon: assets.stack_icon, active: isLibrary },
      { key: "liked", label: "Liked", to: "/liked", customIcon: Heart, active: isLiked },
      { key: "blogs", label: "Blogs", to: "/blogs", icon: assets.stack_icon, active: isBlogs },
    ],
    [isHome, isSearch, isExplore, isLibrary, isLiked, isBlogs]
  );

  const filteredPlaylists = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return playlists;
    return playlists.filter((p) => (p?.name || "").toLowerCase().includes(q));
  }, [playlists, query]);

  const onAnyNav = () => setIsMobileSidebarOpen(false);

  const SidebarContent = ({ closeOnNav }) => (
    <div className="flex h-full min-h-0 flex-col pb-24 lg:pb-20">
      <div className="px-2 pt-2 shrink-0">
        <div className="rounded-2xl border border-white/10 bg-white/5">
          <div className="flex flex-col gap-1.5 p-2">
            {primaryNav.map((item) => (
              <IconBtn
                key={item.key}
                label={item.label}
                active={item.active}
                compact={compact}
                onClick={() => {
                  navigate(item.to);
                  if (closeOnNav) closeOnNav();
                }}
              >
                {item.customIcon ? (
                  <item.customIcon className="h-4 w-4 opacity-90" />
                ) : (
                  <img className="h-4 w-4 opacity-90" src={item.icon} alt="" />
                )}
              </IconBtn>
            ))}
          </div>
        </div>
      </div>

      {/* Library Hub */}
      <div className="min-h-0 flex-1 px-2 pt-2">
        <div className="flex h-full min-h-0 flex-col rounded-2xl border border-white/10 bg-white/5">
          <div className="shrink-0 border-b border-white/10 bg-black/10 px-3 py-3">
            <div className="flex items-center gap-2">
              <div className="grid h-9 w-9 place-items-center rounded-xl border border-white/10 bg-white/6">
                <img className="h-4 w-4 opacity-90" src={assets.stack_icon} alt="" />
              </div>

              {!compact && (
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-semibold text-white">Your Library</p>
                  <p className="truncate text-[11px] text-white/55">
                    {playlists.length} {playlists.length === 1 ? "playlist" : "playlists"}
                  </p>
                </div>
              )}

              <button
                type="button"
                onClick={handleCreatePlaylist}
                className="ml-auto inline-flex h-9 items-center justify-center rounded-xl border border-white/15 bg-white/10 px-3 text-[12px] font-semibold text-white transition hover:bg-white/15"
                title="Create playlist"
              >
                <span className="text-base leading-none">+</span>
                {!compact && <span className="ml-1.5">New</span>}
              </button>
            </div>

            {!compact && playlists.length > 3 && (
              <div className="relative mt-2.5">
                <SearchIcon className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-white/45" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Filter playlists…"
                  className="w-full rounded-lg border border-white/10 bg-black/30 py-1.5 pl-8 pr-2 text-xs text-white placeholder:text-white/40 outline-none focus:border-white/25"
                />
              </div>
            )}
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto py-2 px-1">
            {playlists.length === 0 ? (
              <div className="p-2">
                <div className="rounded-2xl border border-white/12 bg-white/6 p-3.5">
                  <p className="text-[13px] font-semibold text-white">No playlists yet</p>
                  <p className="mt-1 text-[11px] text-white/65">
                    Create separate Audio or Video playlists anytime.
                  </p>
                  <button
                    onClick={handleCreatePlaylist}
                    className="mt-3 rounded-xl border border-white/15 bg-white/10 px-3.5 py-1.5 text-[12px] font-semibold text-white hover:bg-white/15"
                  >
                    Create Playlist
                  </button>
                </div>
              </div>
            ) : (
              (compact ? playlists : filteredPlaylists).map((p) => (
                <PlaylistRow
                  key={p.id}
                  p={p}
                  compact={compact}
                  active={pathname === `/playlist/${p.id}`}
                  onClick={() => {
                    navigate(`/playlist/${p.id}`);
                    if (closeOnNav) closeOnNav();
                  }}
                />
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside
        className={[
          "hidden lg:flex h-full shrink-0 flex-col text-white overflow-hidden",
          "transition-[width] duration-300 ease-[cubic-bezier(0.2,0,0,1)] will-change-[width]",
          isSidebarOpen ? "w-[270px]" : "w-0",
        ].join(" ")}
      >
        <div className="h-full min-h-0 overflow-hidden">
          <SidebarContent />
        </div>
      </aside>

      <div
        className={[
          "fixed inset-0 z-50 lg:hidden",
          isMobileSidebarOpen ? "pointer-events-auto" : "pointer-events-none",
        ].join(" ")}
        aria-hidden={!isMobileSidebarOpen}
      >
        <div
          className={[
            "absolute inset-0 bg-black/60 transition-opacity duration-300",
            isMobileSidebarOpen ? "opacity-100" : "opacity-0",
          ].join(" ")}
          onClick={() => setIsMobileSidebarOpen(false)}
        />
        <aside
          className={[
            "absolute left-0 top-0 h-full w-80 max-w-[88vw] border-r border-white/10 bg-black text-white transition-transform duration-300 ease-out",
            isMobileSidebarOpen ? "translate-x-0" : "-translate-x-full",
          ].join(" ")}
        >
          <div className="h-full min-h-0 overflow-y-auto">
            <SidebarContent closeOnNav={onAnyNav} />
          </div>
        </aside>
      </div>

      <NewPlaylistModal open={openCreate} onClose={() => setOpenCreate(false)} />
    </>
  );
};

export default Sidebar;
