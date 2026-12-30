import React, { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { albumsData } from "@/assets/assets";

const DisplayLayout = ({ children }) => {
  const displayRef = useRef(null);
  const location = useLocation();

  const match = location.pathname.match(/\/album\/(\d+)/);
  const isAlbum = Boolean(match);
  const albumId = match ? Number(match[1]) : null;
  const bgColor =
    albumId != null && albumsData[albumId]?.bgColor
      ? albumsData[albumId].bgColor
      : "#121212";

  // Smoothly scroll main viewport to top on navigation
  useEffect(() => {
    if (displayRef.current) {
      displayRef.current.scrollTo({ top: 0, behavior: "instant" });
    }
  }, [location.pathname]);

  useEffect(() => {
    if (!displayRef.current) return;
    displayRef.current.style.background = isAlbum
      ? `linear-gradient(${bgColor}, #121212)`
      : "#121212";
  }, [isAlbum, bgColor]);

  return (
    <div
      ref={displayRef}
      className="flex-1 min-w-0 min-h-0 overflow-y-auto overflow-x-hidden scroll-smooth m-0 lg:m-2 lg:ml-0 px-3 lg:px-6 pt-2 lg:pt-4 rounded-none lg:rounded-2xl bg-[#121212] text-white will-change-scroll"
    >
      {children}
    </div>
  );
};

export default DisplayLayout;
