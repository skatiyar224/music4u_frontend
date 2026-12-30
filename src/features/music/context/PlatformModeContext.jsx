import React, { createContext, useContext, useState, useCallback, useEffect } from "react";

const STORAGE_KEY = "music4u.platform_mode.v1";
const PlatformModeContext = createContext(null);

export const PlatformModeProvider = ({ children }) => {
  const [mode, setModeState] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved === "video" ? "video" : "audio";
    } catch {
      return "audio";
    }
  });

  const setMode = useCallback((nextMode) => {
    const clean = nextMode === "video" ? "video" : "audio";
    setModeState(clean);
    try {
      localStorage.setItem(STORAGE_KEY, clean);
    } catch {}
  }, []);

  useEffect(() => {
    document.documentElement.dataset.platformMode = mode;
  }, [mode]);

  return (
    <PlatformModeContext.Provider
      value={{
        mode,
        isAudioMode: mode === "audio",
        isVideoMode: mode === "video",
        setMode,
        switchToAudio: () => setMode("audio"),
        switchToVideo: () => setMode("video"),
      }}
    >
      {children}
    </PlatformModeContext.Provider>
  );
};

export const usePlatformMode = () => {
  const ctx = useContext(PlatformModeContext);
  if (!ctx) throw new Error("usePlatformMode must be used within PlatformModeProvider");
  return ctx;
};
