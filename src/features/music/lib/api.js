import { requestJSON, API_BASE as BASE, buildHeaders } from "../services/httpClient";

export const API_BASE = BASE;

export async function getJSON(url, init = {}) {
  const res = await fetch(url, {
    ...init,
    headers: buildHeaders(init.headers || {}),
  });
  let data = null;
  try {
    data = await res.json();
  } catch {}
  if (!res.ok || !data?.success) {
    throw new Error(data?.message || `Request failed: ${res.status}`);
  }
  return data;
}

export async function listSongs(q = "") {
  const data = await requestJSON("admin.songs.list", { params: { qtext: q || undefined } });
  return Array.isArray(data.songs) ? data.songs : (Array.isArray(data.data) ? data.data : []);
}

export async function listAlbums(q = "", platform = "") {
  const data = await requestJSON("admin.albums.list", {
    params: { qtext: q || undefined, platform: platform || undefined },
  });
  return Array.isArray(data.albums) ? data.albums : (Array.isArray(data.data) ? data.data : []);
}

export async function listAlbumSongs(albumId) {
  const data = await requestJSON("admin.album.getSongs", { params: { album_id: String(albumId) } });
  const arr = Array.isArray(data.songs) ? data.songs : (Array.isArray(data.data) ? data.data : []);
  return arr.filter((s) => Number(s.is_active ?? 1) === 1);
}

export async function listAlbumSongIds(albumId) {
  const data = await requestJSON("admin.album.getSongs", { params: { album_id: String(albumId) } });
  if (Array.isArray(data?.song_ids)) return data.song_ids.map(String);
  const rows = Array.isArray(data?.songs) ? data.songs : [];
  return rows.map((r) => String(r.song_id || r.id || r._id)).filter(Boolean);
}

export async function recentSongs(userId, limit = 12) {
  return requestJSON("user.recent.list", { params: { user_id: String(userId), limit } });
}

export async function recentYoutubeVideos(userId, limit = 12) {
  return requestJSON("user.yt_recent.list", { params: { user_id: String(userId), limit } });
}

export async function saveProgress({ userId, songId, position, duration }) {
  await requestJSON("user.play.progress", {
    method: "POST",
    body: {
      user_id: String(userId),
      song_id: String(songId),
      position: Math.max(0, Math.floor(position || 0)),
      position_seconds: Math.max(0, Math.floor(position || 0)),
      duration: duration ? Math.floor(duration) : undefined,
    },
  });
  return true;
}

export async function getResume(userId) {
  return requestJSON("user.resume.get", { params: { user_id: String(userId) } });
}

export async function getSongById(id) {
  return requestJSON("user.song.get", { params: { id: String(id) } });
}

/* ---- USER PLAYLISTS (Platform-aware) ---- */
export async function listUserPlaylists(userId, platform = "") {
  const data = await requestJSON("user.playlists.list", {
    params: { user_id: String(userId), platform: platform || undefined },
  });
  return Array.isArray(data.playlists) ? data.playlists : (Array.isArray(data.data) ? data.data : []);
}

export async function createUserPlaylist({
  userId,
  name,
  description = "",
  is_public = 1,
  platform = "audio",
}) {
  const data = await requestJSON("user.playlist.create", {
    method: "POST",
    body: { user_id: String(userId), name, description, is_public, platform },
  });
  return data.playlist || data.data;
}

export async function deleteUserPlaylist({ userId, playlistId }) {
  await requestJSON("user.playlist.delete", {
    method: "POST",
    body: { user_id: String(userId), playlist_id: String(playlistId) },
  });
  return true;
}

export async function addSongToUserPlaylist({ userId, playlistId, songId }) {
  await requestJSON("user.playlist.addSong", {
    method: "POST",
    body: { user_id: String(userId), playlist_id: String(playlistId), song_id: String(songId) },
  });
  return true;
}

export async function removeSongFromUserPlaylist({ userId, playlistId, songId }) {
  await requestJSON("user.playlist.removeSong", {
    method: "POST",
    body: { user_id: String(userId), playlist_id: String(playlistId), song_id: String(songId) },
  });
  return true;
}

export async function getUserPlaylist({ userId, playlistId }) {
  return requestJSON("user.playlist.get", {
    params: { playlist_id: String(playlistId), user_id: userId ? String(userId) : undefined },
  });
}

/* ---- GENRES ---- */
export async function listGenres() {
  const data = await requestJSON("admin.genres.list");
  const arr = Array.isArray(data?.genres) ? data.genres : (Array.isArray(data?.data) ? data.data : []);
  return arr.filter((g) => Number(g.is_active ?? 1) === 1);
}

export async function listGenreSongs(genreId) {
  const data = await requestJSON("admin.genre.getSongs", { params: { genre_id: String(genreId) } });
  const arr = Array.isArray(data?.songs) ? data.songs : (Array.isArray(data?.data) ? data.data : []);
  return arr.filter((s) => Number(s.is_active ?? 1) === 1);
}

export async function listExplorePlaylists({ userId = "", limit = 24, platform = "" } = {}) {
  const data = await requestJSON("playlists.explore", {
    params: { user_id: userId || undefined, limit, platform: platform || undefined },
  });
  return Array.isArray(data.playlists) ? data.playlists : (Array.isArray(data.data) ? data.data : []);
}

export async function listYoutubeSongs(q = "", videoType = "") {
  const data = await requestJSON("admin.yt_songs.list", {
    params: {
      qtext: q || undefined,
      video_type: videoType && videoType !== "all" ? videoType : undefined,
    },
  });
  return Array.isArray(data.videos) ? data.videos : (Array.isArray(data.songs) ? data.songs : (Array.isArray(data.data) ? data.data : []));
}

export async function listAlbumYtVideoIds(albumId) {
  try {
    const data = await requestJSON("admin.album.getYtVideos", { params: { album_id: String(albumId) } });
    return Array.isArray(data.yt_song_ids) ? data.yt_song_ids.map(String) : [];
  } catch {
    return [];
  }
}

export async function listGenreYtVideoIds(genreId) {
  try {
    const data = await requestJSON("admin.genre.getYtVideos", { params: { genre_id: String(genreId) } });
    return Array.isArray(data.yt_song_ids) ? data.yt_song_ids.map(String) : [];
  } catch {
    return [];
  }
}

export async function addYoutubeToPlaylist(playlistId, ytVideoId, userId) {
  await requestJSON("user.playlist.addYtVideo", {
    method: "POST",
    body: {
      playlist_id: String(playlistId),
      yt_id: String(ytVideoId),
      yt_video_id: String(ytVideoId),
      user_id: String(userId),
    },
  });
  return true;
}

export async function removeYoutubeFromPlaylist({ userId, playlistId, ytVideoId }) {
  await requestJSON("user.playlist.removeYtVideo", {
    method: "POST",
    body: {
      user_id: String(userId),
      playlist_id: String(playlistId),
      yt_id: String(ytVideoId),
      yt_video_id: String(ytVideoId),
    },
  });
  return true;
}

export async function listBlogs() {
  const data = await requestJSON("public.blogs.list");
  return Array.isArray(data.blogs) ? data.blogs : (Array.isArray(data.data) ? data.data : []);
}

export async function getBlogBySlug(slug) {
  const data = await requestJSON("public.blog.get", { params: { slug } });
  return data.blog || data.data;
}

export async function listHomeSections(platform = "") {
  const data = await requestJSON("music.home.sections", {
    params: { platform: platform || undefined },
  });
  return data.sections || data.data || [];
}
