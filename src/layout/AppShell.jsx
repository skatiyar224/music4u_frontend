import React, { useState, useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Sidebar from "@/layout/Sidebar";
import SiteHeader from "./SiteHeader";
import SiteFooter from "./SiteFooter";
import MobileNav from "@/features/music/components/MobileNav";
import DisplayLayout from "@/features/music/components/Display";
import { UserProfileProvider } from "@/features/user/context/UserProfileContext";
import Player from "@/features/music/player/Player";
import QueueDrawer from "@/features/music/player/QueueDrawer";
import YTOverlayPlayer from "@/features/music/youtube/YTOverlayPlayer";
import MiniVideoPlayer from "@/features/music/youtube/MiniVideoPlayer";
import CommandPalette from "@/features/music/components/CommandPalette";
import AddToPlaylistModal from "@/features/music/components/AddToPlaylistModal";

const AppShell = () => {
  const location = useLocation();
  const [cmdOpen, setCmdOpen] = useState(false);

  const hideFooter =
    location.pathname.startsWith("/blogs/") ||
    location.pathname.startsWith("/now-playing");

  const hidePlayer =
    location.pathname.startsWith("/watch") ||
    location.pathname.startsWith("/now-playing");

  // Global Ctrl+K / Cmd+K Quick Launcher
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <UserProfileProvider>
      <div className="h-screen w-screen flex flex-col overflow-hidden bg-black">
        {/* Top Sticky Glass Header */}
        <div className="shrink-0 z-40">
          <SiteHeader onOpenCommand={() => setCmdOpen(true)} />
        </div>

        {/* Middle Flex Workspace: Independent Sidebar + Main Scroll Viewport */}
        <div className="flex-1 min-h-0 flex overflow-hidden">
          <Sidebar />
          <DisplayLayout>
            <div className="min-h-full flex flex-col">
              <div className="flex-1">
                <Outlet />
              </div>
              {!hideFooter && (
                <div className="mt-12 -mx-3 lg:-mx-6">
                  <SiteFooter />
                </div>
              )}
              {/* Bottom clearance so Audio Player & MobileNav never cover footer/content */}
              <div className="h-36 lg:h-24 shrink-0" />
            </div>
          </DisplayLayout>
        </div>

        {/* Dedicated Spotify-style Audio Player & Queue Drawer */}
        {!hidePlayer && <Player />}
        <QueueDrawer />

        {/* Dedicated YouTube Video Player Overlay & Floating Mini Bar */}
        {!location.pathname.startsWith("/watch") && <YTOverlayPlayer />}
        <MiniVideoPlayer />

        {/* Global Power-User Modals */}
        <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} />
        <AddToPlaylistModal />

        {/* Bottom mobile navigation */}
        <MobileNav />
      </div>
    </UserProfileProvider>
  );
};

export default AppShell;
