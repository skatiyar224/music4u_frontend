import { requestJSON } from "./httpClient";
import { getCurrentUserId } from "@/features/music/lib/session";
import { toPublicUrl } from "@/features/music/lib/media";

export const normalizeAudioItem = (row) => {
  if (!row) return null;
  const imgPath =
    row.image_path ?? row.image_url ?? row.imageUrl ?? row.thumb_url ?? row.image ?? "";
  return {
    id: String(row.id ?? row._id ?? ""),
    name: row.name || "Untitled Track",
    artist: row.artist || "",
    desc: row.artist || row.description || "",
    description: row.description || "",
    image: toPublicUrl(imgPath),
    file: toPublicUrl(row.file_path || row.file),
    duration: row.duration_seconds ? Number(row.duration_seconds) : null,
    duration_seconds: row.duration_seconds ? Number(row.duration_seconds) : null,
    mood: row.mood || null,
    bpm: row.bpm ? Number(row.bpm) : null,
    energy: row.energy != null ? Number(row.energy) : null,
    language: row.language || null,
    source: "audio",
    platform: "audio",
    match_score: row.match_score ?? row._algo_score ?? null,
  };
};

export const normalizeVideoItem = (row) => {
  if (!row) return null;
  const videoId = row.youtube_video_id || row.videoId || row.yt_video_id || null;
  const thumb =
    row.thumb_url ||
    row.image_url ||
    (row.image_path ? toPublicUrl(row.image_path) : "") ||
    (videoId ? `https://img.youtube.com/vi/${videoId}/hqdefault.jpg` : "");

  return {
    id: String(row.id ?? row._id ?? ""),
    name: row.name || "Untitled Video",
    artist: row.artist || "",
    channel_name: row.channel_name || row.artist || "",
    desc: row.channel_name || row.artist || row.description || "",
    description: row.description || "",
    image: thumb,
    thumb_url: thumb,
    videoId,
    youtube_video_id: videoId,
    video_type: row.video_type || "music_video",
    duration_seconds: row.duration_seconds ? Number(row.duration_seconds) : null,
    mood: row.mood || null,
    language: row.language || null,
    source: "youtube",
    platform: "video",
    match_score: row.match_score ?? row._algo_score ?? null,
  };
};

export async function fetchAudioForYou(limit = 16, mood = "all") {
  const uid = getCurrentUserId();
  const data = await requestJSON("recommend.audio.forYou", {
    params: { user_id: uid, limit, mood: mood && mood !== "all" ? mood : undefined },
  });
  return (data.songs || data.data || []).map(normalizeAudioItem).filter((s) => s?.id && s?.file);
}

export async function fetchAudioDailyMixes() {
  const uid = getCurrentUserId();
  const data = await requestJSON("recommend.audio.dailyMixes", { params: { user_id: uid } });
  return (data.mixes || data.data || []).map((m) => ({
    ...m,
    cover: toPublicUrl(m.cover),
    items: (m.items || []).map(normalizeAudioItem).filter((s) => s?.id && s?.file),
  }));
}

export async function fetchAudioUpNext({ seedIds = [], excludeIds = [], mood = null, limit = 12 } = {}) {
  const uid = getCurrentUserId();
  const data = await requestJSON("recommend.audio.next", {
    method: "POST",
    body: {
      user_id: uid,
      seed_ids: seedIds,
      exclude_ids: excludeIds,
      mood: mood && mood !== "all" ? mood : undefined,
      limit,
    },
  });
  return (data.songs || data.next || data.data || []).map(normalizeAudioItem).filter((s) => s?.id && s?.file);
}

export async function fetchVideoForYou({ videoType = "all", mood = "all", limit = 16 } = {}) {
  const uid = getCurrentUserId();
  const data = await requestJSON("recommend.video.forYou", {
    params: {
      user_id: uid,
      video_type: videoType !== "all" ? videoType : undefined,
      mood: mood !== "all" ? mood : undefined,
      limit,
    },
  });
  return (data.videos || data.data || []).map(normalizeVideoItem).filter((v) => v?.id && v?.videoId);
}

export async function fetchVideoDailyMixes() {
  const uid = getCurrentUserId();
  const data = await requestJSON("recommend.video.dailyMixes", { params: { user_id: uid } });
  return (data.mixes || data.data || []).map((m) => ({
    ...m,
    items: (m.items || []).map(normalizeVideoItem).filter((v) => v?.id && v?.videoId),
  }));
}

export async function fetchVideoUpNext({ seedIds = [], excludeIds = [], videoType = null, limit = 12 } = {}) {
  const uid = getCurrentUserId();
  const data = await requestJSON("recommend.video.next", {
    method: "POST",
    body: {
      user_id: uid,
      seed_ids: seedIds,
      exclude_ids: excludeIds,
      video_type: videoType && videoType !== "all" ? videoType : undefined,
      limit,
    },
  });
  return (data.videos || data.next || data.data || []).map(normalizeVideoItem).filter((v) => v?.id && v?.videoId);
}

export async function fetchUserTasteSummary() {
  const uid = getCurrentUserId();
  if (!uid) return null;
  const data = await requestJSON("user.taste.summary", { params: { user_id: uid } });
  return data.summary || data.data || null;
}

export async function trackPlaybackEvent({ platform, targetId, event, completionRate }) {
  const uid = getCurrentUserId();
  if (!uid || !targetId) return;
  try {
    await requestJSON("user.play.event", {
      method: "POST",
      body: {
        user_id: uid,
        platform,
        target_id: String(targetId),
        event,
        completion_rate: completionRate,
      },
    });
  } catch {}
}

export async function toggleMediaLike({ platform, targetId }) {
  const uid = getCurrentUserId();
  if (!uid || !targetId) throw new Error("Login required");
  return requestJSON("user.like.toggle", {
    method: "POST",
    body: { user_id: uid, target_type: platform, target_id: String(targetId) },
  });
}

export async function fetchUserLikes(platform = null) {
  const uid = getCurrentUserId();
  if (!uid) return { liked_audio_ids: [], liked_video_ids: [], songs: [], videos: [] };
  const data = await requestJSON("user.likes.list", {
    params: { user_id: uid, target_type: platform || undefined },
  });
  return {
    liked_audio_ids: data.liked_audio_ids || [],
    liked_video_ids: data.liked_video_ids || [],
    songs: (data.songs || []).map(normalizeAudioItem).filter((s) => s?.id && s?.file),
    videos: (data.videos || []).map(normalizeVideoItem).filter((v) => v?.id && v?.videoId),
  };
}


export async function recordMediaTransition({ platform, fromId, toId, completionRate = 0.85 }) {
  if (!fromId || !toId || String(fromId) === String(toId)) return;
  try {
    await requestJSON("recommend.transition", {
      method: "POST",
      body: { platform, from_id: String(fromId), to_id: String(toId), completion_rate: completionRate },
    });
  } catch {}
}

export async function smartReorderSongs(songIds = []) {
  const data = await requestJSON("recommend.audio.smartReorder", {
    method: "POST",
    body: { song_ids: songIds.map(String) },
  });
  return (data.songs || data.data || []).map(normalizeAudioItem).filter((s) => s?.id && s?.file);
}
