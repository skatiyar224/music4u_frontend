import React, { createContext, useContext, useEffect, useMemo, useState, useCallback } from "react";
import {
  listUserPlaylists,
  createUserPlaylist,
  deleteUserPlaylist,
  addSongToUserPlaylist,
  removeSongFromUserPlaylist,
  getUserPlaylist,
  addYoutubeToPlaylist as apiAddYoutubeToPlaylist,
  removeYoutubeFromPlaylist as apiRemoveYoutubeFromPlaylist,
} from "@/features/music/lib/api";
import { onAuthChanged, getCurrentUserId } from "@/features/music/lib/session";
import { usePlatformMode } from "@/features/music/context/PlatformModeContext";

const PlaylistContext = createContext(null);
export const usePlaylist = () => useContext(PlaylistContext);

export const PlaylistProvider = ({ children }) => {
  const { mode } = usePlatformMode();
  const [userId, setUserId] = useState(() => getCurrentUserId() || null);
  const [playlists, setPlaylists] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const syncUser = () => {
      const uid = getCurrentUserId() || null;
      setUserId((prev) => {
        if (prev === uid) return prev;
        setPlaylists([]);
        return uid;
      });
    };
    syncUser();
    const off = onAuthChanged(syncUser);
    window.addEventListener("storage", syncUser);
    return () => {
      off();
      window.removeEventListener("storage", syncUser);
    };
  }, []);

  const refresh = useCallback(async () => {
    if (!userId) {
      setPlaylists([]);
      return;
    }
    setLoading(true);
    try {
      const rows = await listUserPlaylists(userId);
      const normalized = (rows || []).map((r) => ({
        id: String(r.id ?? r._id ?? ""),
        user_id: String(r.user_id ?? ""),
        name: r.name,
        description: r.description || "",
        image_path: r.image_path || null,
        platform: r.platform || "audio",
        is_public: Number(r.is_public ?? 0),
        createdAt: r.created_at || null,
        updatedAt: r.updated_at || null,
        songCount: Number(r.song_count ?? 0),
        audioCount: Number(r.audio_count ?? 0),
        videoCount: Number(r.video_count ?? 0),
      }));
      setPlaylists(normalized);
    } catch {
      setPlaylists([]);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const createPlaylist = async (name, description = "", isPublic = 1, platformOverride = null) => {
    if (!userId) throw new Error("Not logged in");
    const p = await createUserPlaylist({
      userId,
      name,
      description,
      is_public: isPublic ? 1 : 0,
      platform: platformOverride || mode || "audio",
    });
    await refresh();
    return String(p?.id ?? p?._id ?? "");
  };

  const removePlaylist = async (id) => {
    if (!userId) throw new Error("Not logged in");
    await deleteUserPlaylist({ userId, playlistId: String(id) });
    await refresh();
  };

  const addSongToPlaylist = async (playlistId, songId) => {
    if (!userId) throw new Error("Not logged in");
    await addSongToUserPlaylist({
      userId,
      playlistId: String(playlistId),
      songId: String(songId),
    });
    await refresh();
  };

  const removeSongFromPlaylist = async (playlistId, songId) => {
    if (!userId) throw new Error("Not logged in");
    await removeSongFromUserPlaylist({
      userId,
      playlistId: String(playlistId),
      songId: String(songId),
    });
    await refresh();
  };

  const addYoutubeToPlaylist = async (playlistId, ytVideoId) => {
    if (!userId) throw new Error("Not logged in");
    await apiAddYoutubeToPlaylist(String(playlistId), String(ytVideoId), String(userId));
    await refresh();
  };

  const removeYoutubeFromPlaylist = async (playlistId, ytVideoId) => {
    if (!userId) throw new Error("Not logged in");
    await apiRemoveYoutubeFromPlaylist({
      playlistId: String(playlistId),
      ytVideoId: String(ytVideoId),
      userId: String(userId),
    });
    await refresh();
  };

  const getById = (id) => playlists.find((p) => String(p.id) === String(id)) || null;

  const loadPlaylistDetail = async (playlistId) => {
    const viewerId = getCurrentUserId() || "";
    return getUserPlaylist({
      userId: viewerId,
      playlistId: String(playlistId),
    });
  };

  const value = useMemo(
    () => ({
      playlists,
      loading,
      refresh,
      createPlaylist,
      removePlaylist,
      addSongToPlaylist,
      removeSongFromPlaylist,
      addYoutubeToPlaylist,
      removeYoutubeFromPlaylist,
      getById,
      loadPlaylistDetail,
    }),
    [playlists, loading, refresh]
  );

  return <PlaylistContext.Provider value={value}>{children}</PlaylistContext.Provider>;
};
