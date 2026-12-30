import { createContext, useContext, useEffect, useRef, useState, useCallback, useMemo } from "react";
import { useLocation } from "react-router-dom";
import { toast } from "sonner";
import { listSongs, API_BASE, getJSON } from "@/features/music/lib/api";
import { getCurrentUserId, onAuthChanged } from "@/features/music/lib/session";
import {
  normalizeAudioItem,
  fetchAudioUpNext,
  trackPlaybackEvent,
  toggleMediaLike,
  fetchUserLikes,
  recordMediaTransition,
  smartReorderSongs,
} from "@/features/music/services/recommendationApi";
import { fetchNextAd, trackAdEvent } from "@/features/music/services/adApi";

export const PlayerContext = createContext();
export const PlayerTimeContext = createContext({
  currentTime: { second: 0, minute: 0 },
  totalTime: { second: 0, minute: 0 },
});
export const usePlayerTime = () => useContext(PlayerTimeContext);

export const EQ_PRESETS = {
  flat: { label: "Flat", gains: [0, 0, 0, 0, 0] },
  bass: { label: "Bass Boost", gains: [6, 4, 0, 1, 2] },
  vocal: { label: "Vocal Clarity", gains: [-2, 1, 4, 3, 1] },
  lofi: { label: "Lo-Fi Warm", gains: [3, 2, -1, -3, -5] },
  club: { label: "Club / Party", gains: [5, 3, -1, 2, 4] },
};
const EQ_FREQS = [60, 230, 910, 3600, 12000];

const getResumeApi = async (userId) => {
  try {
    const url = new URL(`${API_BASE}`);
    url.searchParams.set("q", "user.resume.get");
    url.searchParams.set("user_id", String(userId));
    const data = await getJSON(url.toString());
    return data?.resume || null;
  } catch {
    return null;
  }
};

const saveProgressApi = async ({ userId, songId, position, duration }) => {
  try {
    const token = (() => {
      try {
        return JSON.parse(localStorage.getItem("auth.v1") || "null")?.token || null;
      } catch {
        return null;
      }
    })();
    const headers = { "Content-Type": "application/json" };
    if (token) headers.Authorization = `Bearer ${token}`;
    await fetch(`${API_BASE}?q=user.play.progress`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        user_id: String(userId),
        song_id: String(songId),
        position: Math.max(0, Math.floor(position || 0)),
        position_seconds: Math.max(0, Math.floor(position || 0)),
        duration: duration ? Math.floor(duration) : undefined,
      }),
    });
  } catch {}
};

const LS_RESUME_KEY = "player.resume.v1";
const writeResumeLS = ({ songId, position, wasPlaying }) => {
  try {
    localStorage.setItem(
      LS_RESUME_KEY,
      JSON.stringify({
        songId: songId != null ? String(songId) : "",
        position: Math.max(0, Math.floor(position || 0)),
        wasPlaying: !!wasPlaying,
        ts: Date.now(),
      })
    );
  } catch {}
};
const readResumeLS = () => {
  try {
    const raw = localStorage.getItem(LS_RESUME_KEY);
    if (!raw) return null;
    const o = JSON.parse(raw);
    return o?.songId ? o : null;
  } catch {
    return null;
  }
};

const forceSeekTo = (el, pos, maxTries = 25, intervalMs = 60) =>
  new Promise((resolve) => {
    let tries = 0;
    const tick = () => {
      if (!el) return resolve(false);
      if (el.readyState >= 1) {
        try {
          el.currentTime = pos;
        } catch {}
        const ok = Math.abs((el.currentTime || 0) - pos) < 0.4;
        if (ok || tries >= maxTries) return resolve(ok);
      }
      tries++;
      setTimeout(tick, intervalMs);
    };
    tick();
  });

export const PlayerContextProvider = ({ children }) => {
  const location = useLocation();
  const onAuthScreens = /^\/(login|register|pricing|admin\/login)/.test(location.pathname);

  const audioRef = useRef();
  const seekBg = useRef();
  const seekBar = useRef();

  // Web Audio API Equalizer refs
  const audioCtxRef = useRef(null);
  const eqFiltersRef = useRef([]);

  const [library, setLibrary] = useState([]);
  const [queue, setQueue] = useState([]);
  const [userQueue, setUserQueue] = useState([]);
  const [recommendedNext, setRecommendedNext] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [playerStatus, setPlayerStatus] = useState(false);
  const [loadingTracks, setLoadingTracks] = useState(true);
  const [showPlayer, setShowPlayer] = useState(false);
  const [queueDrawerOpen, setQueueDrawerOpen] = useState(false);

  const [isShuffle, setIsShuffle] = useState(false);
  const [repeatMode, setRepeatMode] = useState("off"); // 'off' | 'all' | 'one'
  const [autoPlay, setAutoPlay] = useState(true);
  const [volume, setVolume] = useState(0.8);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [eqPreset, setEqPreset] = useState("flat");
  const [sleepTimerMode, setSleepTimerMode] = useState("off"); // 'off' | '15' | '30' | '45' | '60' | 'end_of_track'
  const [sleepRemainingSec, setSleepRemainingSec] = useState(0);

  const [likedAudioIds, setLikedAudioIds] = useState(new Set());
  const [playlistModalTarget, setPlaylistModalTarget] = useState(null);
  // Free-tier Audio Ad state
  const [activeAd, setActiveAd] = useState(null);
  const [adSkipCountdown, setAdSkipCountdown] = useState(0);
  const pendingTrackStartRef = useRef(null);
  const tracksSinceAdRef = useRef(0);
  const prevTrackIdRef = useRef(null);

  // Isolated high-frequency time state (provided via PlayerTimeContext so tree doesn't lag)
  const [time, setTime] = useState({
    currentTime: { second: 0, minute: 0 },
    totalTime: { second: 0, minute: 0 },
  });

  const historyRef = useRef([]);
  const sessionPlayedIdsRef = useRef([]);
  const lastSentRef = useRef(0);
  const lastUiTickRef = useRef(0);
  const resumePosRef = useRef(null);
  const resumeAutoRef = useRef(true);
  const resumeArmedRef = useRef(false);
  const sleepTimerEndTrackRef = useRef(false);
  const queueSourceRef = useRef({ type: "library", key: "all" });

  const isLoop = repeatMode === "one";

  const idToIndex = useMemo(() => {
    const m = new Map();
    queue.forEach((t, i) => m.set(String(t.id), i));
    return m;
  }, [queue]);

  const track = queue[currentIndex] || {
    id: "",
    name: "Loading…",
    desc: "",
    image: "",
    file: "",
  };

  /* ---- Web Audio API 5-Band EQ initialization (lazy on user interaction) ---- */
  const ensureAudioEQ = useCallback(() => {
    const el = audioRef.current;
    if (!el || audioCtxRef.current) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const source = ctx.createMediaElementSource(el);
      const filters = EQ_FREQS.map((freq, idx) => {
        const f = ctx.createBiquadFilter();
        f.type = idx === 0 ? "lowshelf" : idx === EQ_FREQS.length - 1 ? "highshelf" : "peaking";
        f.frequency.value = freq;
        f.Q.value = 1;
        f.gain.value = EQ_PRESETS[eqPreset]?.gains[idx] ?? 0;
        return f;
      });
      source.connect(filters[0]);
      for (let i = 0; i < filters.length - 1; i++) filters[i].connect(filters[i + 1]);
      filters[filters.length - 1].connect(ctx.destination);
      audioCtxRef.current = ctx;
      eqFiltersRef.current = filters;
    } catch {
      // Fallback: native HTML5 audio playback continues uninterrupted
    }
  }, [eqPreset]);

  const applyEqPreset = useCallback((presetKey) => {
    if (!EQ_PRESETS[presetKey]) return;
    setEqPreset(presetKey);
    ensureAudioEQ();
    if (audioCtxRef.current?.state === "suspended") {
      audioCtxRef.current.resume().catch(() => {});
    }
    const gains = EQ_PRESETS[presetKey].gains;
    eqFiltersRef.current.forEach((f, i) => {
      try {
        f.gain.value = gains[i] ?? 0;
      } catch {}
    });
    toast.success(`Equalizer: ${EQ_PRESETS[presetKey].label}`);
  }, [ensureAudioEQ]);

  /* ---- Sleep Timer ---- */
  const setSleepTimer = useCallback((mode) => {
    setSleepTimerMode(mode);
    sleepTimerEndTrackRef.current = mode === "end_of_track";
    if (mode === "off" || mode === "end_of_track") {
      setSleepRemainingSec(0);
      if (mode === "end_of_track") toast.info("Sleep timer: Pause after current track");
      else toast.info("Sleep timer turned off");
    } else {
      const mins = Number(mode);
      setSleepRemainingSec(mins * 60);
      toast.info(`Sleep timer set for ${mins} minutes`);
    }
  }, []);

  useEffect(() => {
    if (sleepRemainingSec <= 0) return;
    const id = setInterval(() => {
      setSleepRemainingSec((prev) => {
        if (prev <= 1) {
          audioRef.current?.pause();
          setPlayerStatus(false);
          setSleepTimerMode("off");
          toast.info("Sleep timer ended — playback paused");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [sleepRemainingSec > 0]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ---- Playback Speed ---- */
  useEffect(() => {
    if (audioRef.current) audioRef.current.playbackRate = playbackRate;
  }, [playbackRate, track.file]);

  /* ---- Likes Sync ---- */
  const refreshLikes = useCallback(async () => {
    try {
      const res = await fetchUserLikes("audio");
      setLikedAudioIds(new Set((res.liked_audio_ids || []).map(String)));
    } catch {
      setLikedAudioIds(new Set());
    }
  }, []);

  useEffect(() => {
    refreshLikes();
    return onAuthChanged(refreshLikes);
  }, [refreshLikes]);

  /* ---- Dual-player sync ---- */
  useEffect(() => {
    const onPauseAudio = () => {
      audioRef.current?.pause();
      setPlayerStatus(false);
    };
    window.addEventListener("music4u:pause-audio", onPauseAudio);
    return () => window.removeEventListener("music4u:pause-audio", onPauseAudio);
  }, []);

  /* ---- Pre-fetch Smart Radio Up Next ---- */
  useEffect(() => {
    if (!track?.id || !showPlayer) return;
    if (!sessionPlayedIdsRef.current.includes(String(track.id))) {
      sessionPlayedIdsRef.current = [...sessionPlayedIdsRef.current.slice(-30), String(track.id)];
    }
    let alive = true;
    (async () => {
      try {
        const seeds = queue.slice(Math.max(0, currentIndex - 2), currentIndex + 1).map((t) => String(t.id));
        const exclude = [
          ...sessionPlayedIdsRef.current,
          ...queue.slice(currentIndex).map((t) => String(t.id)),
          ...userQueue.map((t) => String(t.id)),
        ];
        const recs = await fetchAudioUpNext({ seedIds: seeds, excludeIds: exclude, limit: 12 });
        if (alive) setRecommendedNext(recs);
      } catch {
        if (alive) setRecommendedNext([]);
      }
    })();
    return () => {
      alive = false;
    };
  }, [track?.id, showPlayer, currentIndex]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ---- Bind <audio> src ---- */
  useEffect(() => {
    const el = audioRef.current;
    if (!el || !track?.file || activeAd) return;
    if (el.src !== track.file) {
      el.preload = "auto";
      el.src = track.file;
      try {
        el.load();
      } catch {}
      resumeArmedRef.current = true;
    }
  }, [track.file, activeAd]);

  /* ---- Initial load ---- */
  useEffect(() => {
    if (onAuthScreens) {
      setLoadingTracks(false);
      return;
    }
    let mounted = true;
    (async () => {
      try {
        setLoadingTracks(true);
        const uid = getCurrentUserId();
        const [rows, resume] = await Promise.all([
          listSongs(""),
          uid ? getResumeApi(uid) : Promise.resolve(null),
        ]);
        if (!mounted) return;

        const normalized = (rows || []).map(normalizeAudioItem).filter((s) => s?.id && s?.file);
        setLibrary(normalized);
        setQueue(normalized);
        queueSourceRef.current = { type: "library", key: "all" };

        let initIndex = 0;
        let resumePos = null;

        if (resume?.id) {
          const idx = normalized.findIndex((s) => String(s.id) === String(resume.song_id || resume.id));
          if (idx !== -1) {
            initIndex = idx;
            resumePos = Math.max(0, Number(resume.last_position_seconds || 0));
            setShowPlayer(true);
          }
        } else {
          const ls = readResumeLS();
          if (ls?.songId) {
            const idx = normalized.findIndex((s) => String(s.id) === String(ls.songId));
            if (idx !== -1) {
              initIndex = idx;
              resumePos = Math.max(0, Number(ls.position || 0));
              setShowPlayer(true);
            }
          }
        }

        setCurrentIndex(initIndex);
        if (resumePos != null) {
          resumePosRef.current = resumePos;
          resumeAutoRef.current = false;
          resumeArmedRef.current = true;
          setTime((t) => ({
            currentTime: { minute: Math.floor(resumePos / 60), second: Math.floor(resumePos % 60) },
            totalTime: t.totalTime,
          }));
        }

        setTimeout(() => {
          if (audioRef.current) {
            audioRef.current.volume = volume;
            audioRef.current.loop = repeatMode === "one";
          }
        }, 0);
      } finally {
        if (mounted) setLoadingTracks(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  /* ---- Apply resume ---- */
  useEffect(() => {
    const el = audioRef.current;
    if (!el || !resumeArmedRef.current) return;
    const pos = resumePosRef.current;
    if (pos == null) return;

    let done = false;
    const apply = async () => {
      if (done) return;
      const ok = await forceSeekTo(el, pos);
      if (ok) {
        try {
          const dur = Number(el.duration || 0);
          if (seekBar.current && dur > 0) {
            seekBar.current.style.width = Math.min(100, Math.floor((pos / dur) * 100)) + "%";
          }
          setTime({
            currentTime: { minute: Math.floor(pos / 60), second: Math.floor(pos % 60) },
            totalTime: { minute: Math.floor(dur / 60), second: Math.floor(dur % 60) },
          });
        } catch {}

        if (resumeAutoRef.current) {
          try {
            window.dispatchEvent(new CustomEvent("music4u:pause-video"));
            if (audioCtxRef.current?.state === "suspended") await audioCtxRef.current.resume();
            await el.play();
            setPlayerStatus(true);
          } catch {
            setPlayerStatus(false);
          }
        } else {
          setPlayerStatus(false);
        }
        done = true;
        resumeArmedRef.current = false;
        resumePosRef.current = null;
        resumeAutoRef.current = false;
      }
    };

    const onMeta = () => apply();
    const onCanPlay = () => apply();
    el.addEventListener("loadedmetadata", onMeta);
    el.addEventListener("canplay", onCanPlay);
    const timer = setTimeout(() => apply(), 700);
    return () => {
      clearTimeout(timer);
      el.removeEventListener("loadedmetadata", onMeta);
      el.removeEventListener("canplay", onCanPlay);
    };
  }, [currentIndex, track.file]);

  const flushProgressNow = useCallback(() => {
    try {
      const uid = getCurrentUserId();
      if (!uid || !track?.id || !audioRef.current) return;
      const pos = audioRef.current.currentTime || 0;
      const dur = audioRef.current.duration || track.duration || 0;
      saveProgressApi({ userId: uid, songId: track.id, position: pos, duration: dur });
      writeResumeLS({ songId: track.id, position: pos, wasPlaying: playerStatus });
    } catch {}
  }, [track?.id, track?.duration, playerStatus]);


  /* ---- Free-Tier Audio Ad Countdown & Skip ---- */
  useEffect(() => {
    if (!activeAd || adSkipCountdown <= 0) return;
    const t = setInterval(() => {
      setAdSkipCountdown((c) => Math.max(0, c - 1));
    }, 1000);
    return () => clearInterval(t);
  }, [activeAd?.id, adSkipCountdown > 0]);

  const finishActiveAd = useCallback((wasCompleted = true) => {
    if (activeAd?.id && wasCompleted) {
      trackAdEvent(activeAd.id, "complete");
    }
    setActiveAd(null);
    setAdSkipCountdown(0);
    const pending = pendingTrackStartRef.current;
    pendingTrackStartRef.current = null;
    if (pending) {
      const { idx, listRef } = pending;
      const activeList = listRef || queue;
      const nextId = activeList[idx]?.id;
      setCurrentIndex(idx);
      resumePosRef.current = 0;
      resumeAutoRef.current = true;
      resumeArmedRef.current = true;
      setShowPlayer(true);
      setTimeout(() => {
        const el = audioRef.current;
        if (el && activeList[idx]?.file) {
          el.src = activeList[idx].file;
          el.load();
          el.play()?.catch(() => {});
          setPlayerStatus(true);
          if (nextId) writeResumeLS({ songId: nextId, position: 0, wasPlaying: true });
        }
      }, 40);
    }
  }, [activeAd, queue]);

  const skipActiveAd = useCallback(() => {
    if (!activeAd || adSkipCountdown > 0) return;
    finishActiveAd(false);
  }, [activeAd, adSkipCountdown, finishActiveAd]);

  /* ---- DJ Smart Reorder Active Queue (BPM & Energy Flow) ---- */
  const smartReorderCurrentQueue = useCallback(async () => {
    if (queue.length <= 2) {
      toast.info("Need at least 3 tracks in queue for DJ Smart Reorder");
      return;
    }
    try {
      const remaining = queue.slice(currentIndex + 1);
      if (remaining.length < 2) {
        toast.info("Add more upcoming tracks to reorder");
        return;
      }
      const reordered = await smartReorderSongs(remaining.map((t) => t.id));
      if (reordered.length) {
        setQueue([...queue.slice(0, currentIndex + 1), ...reordered]);
        toast.success("Queue reordered for smooth DJ BPM & Energy flow!");
      }
    } catch {
      toast.error("Could not reorder queue");
    }
  }, [queue, currentIndex]);

  const startPlaybackAt = useCallback(async (idx, listRef = null, { bypassAd = false } = {}) => {
    window.dispatchEvent(new CustomEvent("music4u:pause-video"));
    const activeList = listRef || queue;
    const nextTrack = activeList[idx];
    const nextId = nextTrack?.id;

    // Record Markov sequential transition (from -> to)
    if (prevTrackIdRef.current && nextId && String(prevTrackIdRef.current) !== String(nextId)) {
      recordMediaTransition({ platform: "audio", fromId: prevTrackIdRef.current, toId: nextId });
    }
    if (nextId) prevTrackIdRef.current = nextId;

    // Check Free-Tier Audio Ad insertion
    if (!bypassAd) {
      tracksSinceAdRef.current += 1;
      try {
        const adCheck = await fetchNextAd("audio");
        if (adCheck.show_ad && adCheck.ad?.audio_url && tracksSinceAdRef.current >= (adCheck.interval || 2)) {
          tracksSinceAdRef.current = 0;
          pendingTrackStartRef.current = { idx, listRef: activeList };
          setActiveAd(adCheck.ad);
          setAdSkipCountdown(Math.max(0, Number(adCheck.ad.skippable_after_seconds ?? 5)));
          setShowPlayer(true);
          trackAdEvent(adCheck.ad.id, "impression");
          setTimeout(() => {
            const el = audioRef.current;
            if (el) {
              el.loop = false;
              el.src = adCheck.ad.audio_url;
              el.load();
              el.play()?.catch(() => {});
              setPlayerStatus(true);
            }
          }, 30);
          return;
        }
      } catch {}
    }

    setActiveAd(null);
    setCurrentIndex(idx);
    resumePosRef.current = 0;
    resumeAutoRef.current = true;
    resumeArmedRef.current = true;
    setShowPlayer(true);
    setTimeout(() => {
      if (audioCtxRef.current?.state === "suspended") audioCtxRef.current.resume().catch(() => {});
      audioRef.current?.play()?.catch(() => {});
      setPlayerStatus(true);
      if (nextId) writeResumeLS({ songId: nextId, position: 0, wasPlaying: true });
    }, 30);
  }, [queue]);

  const play = useCallback(() => {
    window.dispatchEvent(new CustomEvent("music4u:pause-video"));
    if (audioCtxRef.current?.state === "suspended") audioCtxRef.current.resume().catch(() => {});
    audioRef.current?.play()?.catch(() => {});
    setPlayerStatus(true);
  }, []);

  const pause = useCallback(() => {
    audioRef.current?.pause();
    setPlayerStatus(false);
    flushProgressNow();
  }, [flushProgressNow]);

  /* ---- Manual Queue Controls ---- */
  const addToQueue = useCallback((songObj) => {
    const norm = normalizeAudioItem(songObj);
    if (!norm?.id || !norm?.file) return;
    setUserQueue((prev) => [...prev.filter((s) => String(s.id) !== norm.id), norm]);
  }, []);

  const playNextInQueue = useCallback((songObj) => {
    const norm = normalizeAudioItem(songObj);
    if (!norm?.id || !norm?.file) return;
    setUserQueue((prev) => [norm, ...prev.filter((s) => String(s.id) !== norm.id)]);
  }, []);

  const removeFromUserQueue = useCallback((songId) => {
    setUserQueue((prev) => prev.filter((s) => String(s.id) !== String(songId)));
  }, []);

  const clearUserQueue = useCallback(() => setUserQueue([]), []);

  /* ---- Queue loaders & Track Radio ---- */
  const playFromLibrary = useCallback((songId) => {
    flushProgressNow();
    setQueue(library);
    queueSourceRef.current = { type: "library", key: "all" };
    const idx = library.findIndex((s) => String(s.id) === String(songId));
    if (idx === -1) return;
    startPlaybackAt(idx, library);
  }, [library, flushProgressNow, startPlaybackAt]);

  const playAudioQueue = useCallback((list, startSongId, sourceMeta = { type: "section", key: "audio" }) => {
    flushProgressNow();
    const q = (Array.isArray(list) ? list : [])
      .map(normalizeAudioItem)
      .filter((s) => s?.id && s?.file);
    if (!q.length) return;
    setQueue(q);
    queueSourceRef.current = sourceMeta;
    const startId = startSongId != null ? String(startSongId) : q[0].id;
    let idx = q.findIndex((s) => String(s.id) === startId);
    if (idx < 0) idx = 0;
    startPlaybackAt(idx, q);
  }, [flushProgressNow, startPlaybackAt]);

  const startTrackRadio = useCallback(async (seedSong) => {
    const norm = normalizeAudioItem(seedSong);
    if (!norm?.id) return;
    toast.loading(`Starting ${norm.name} Radio…`, { id: "track-radio" });
    try {
      const similar = await fetchAudioUpNext({ seedIds: [norm.id], limit: 18 });
      const radioQueue = [norm, ...similar.filter((s) => String(s.id) !== norm.id)];
      playAudioQueue(radioQueue, norm.id, { type: "radio", key: norm.id });
      toast.success(`Playing ${norm.name} Radio (${radioQueue.length} tracks)`, { id: "track-radio" });
    } catch {
      toast.error("Could not start Track Radio", { id: "track-radio" });
    }
  }, [playAudioQueue]);

  const playAlbumQueue = useCallback((albumId, songsOrIds = [], startSongId) => {
    const mapped = (songsOrIds || []).map((item) => {
      if (typeof item === "object" && (item.file || item.file_path)) return item;
      const sid = String(typeof item === "object" ? item.id : item);
      return library.find((s) => String(s.id) === sid);
    }).filter(Boolean);
    playAudioQueue(mapped.length ? mapped : library, startSongId, { type: "album", key: String(albumId) });
  }, [library, playAudioQueue]);

  const playGenreQueue = useCallback((genreId, list = [], startSongId) => {
    playAlbumQueue(genreId, list, startSongId);
  }, [playAlbumQueue]);

  const playPlaylistQueue = useCallback((playlistId, listOrIds = [], startSongId) => {
    const mapped = (listOrIds || []).map((item) => {
      if (typeof item === "object" && (item.file || item.file_path)) return item;
      const sid = String(typeof item === "object" ? item.id : item);
      return library.find((s) => String(s.id) === sid);
    }).filter(Boolean);
    playAudioQueue(mapped.length ? mapped : library, startSongId, { type: "playlist", key: String(playlistId) });
  }, [library, playAudioQueue]);

  const playWithId = useCallback((songId) => {
    flushProgressNow();
    const idx = idToIndex.get(String(songId));
    if (idx == null) {
      const libIdx = library.findIndex((s) => String(s.id) === String(songId));
      if (libIdx === -1) return;
      setQueue(library);
      startPlaybackAt(libIdx, library);
      return;
    }
    if (idx !== currentIndex) {
      const curr = queue[currentIndex];
      if (curr?.id) historyRef.current.push(curr.id);
      startPlaybackAt(idx, queue);
    } else {
      if (playerStatus) pause();
      else {
        setShowPlayer(true);
        play();
      }
    }
  }, [flushProgressNow, idToIndex, library, currentIndex, queue, playerStatus, pause, play, startPlaybackAt]);

  const getRandomIndex = useCallback(() => {
    if (queue.length <= 1) return currentIndex;
    let i;
    do {
      i = Math.floor(Math.random() * queue.length);
    } while (i === currentIndex);
    return i;
  }, [queue.length, currentIndex]);

  const previous = useCallback(() => {
    flushProgressNow();
    if (!queue.length) return;
    if (audioRef.current && audioRef.current.currentTime > 4) {
      audioRef.current.currentTime = 0;
      return;
    }
    if (historyRef.current.length > 0) {
      const prevId = historyRef.current.pop();
      const idx = idToIndex.get(String(prevId));
      if (idx != null) {
        startPlaybackAt(idx, queue);
        return;
      }
    }
    startPlaybackAt((currentIndex - 1 + queue.length) % queue.length, queue);
  }, [currentIndex, queue, idToIndex, flushProgressNow, startPlaybackAt]);

  const next = useCallback(async ({ fromEnd = false } = {}) => {
    flushProgressNow();

    // Sleep timer: pause at end of current track
    if (fromEnd && sleepTimerEndTrackRef.current) {
      sleepTimerEndTrackRef.current = false;
      setSleepTimerMode("off");
      setPlayerStatus(false);
      toast.info("Sleep timer paused playback after track finished");
      return;
    }

    if (track?.id && audioRef.current) {
      const dur = audioRef.current.duration || track.duration || 0;
      const pos = audioRef.current.currentTime || 0;
      const rate = dur > 0 ? Math.min(1, pos / dur) : (fromEnd ? 1 : 0.2);
      trackPlaybackEvent({
        platform: "audio",
        targetId: track.id,
        event: fromEnd || rate >= 0.8 ? "complete" : "skip",
        completionRate: rate,
      });
    }

    if (track?.id) historyRef.current.push(track.id);

    if (userQueue.length > 0) {
      const [nextQueued, ...rest] = userQueue;
      setUserQueue(rest);
      const updated = [
        ...queue.slice(0, currentIndex + 1),
        nextQueued,
        ...queue.slice(currentIndex + 1).filter((s) => String(s.id) !== String(nextQueued.id)),
      ];
      setQueue(updated);
      startPlaybackAt(currentIndex + 1, updated);
      return;
    }

    if (!queue.length) return;
    if (isShuffle && queue.length > 1) {
      startPlaybackAt(getRandomIndex(), queue);
      return;
    }
    if (currentIndex + 1 < queue.length) {
      startPlaybackAt(currentIndex + 1, queue);
      return;
    }
    if (repeatMode === "all") {
      startPlaybackAt(0, queue);
      return;
    }
    if (!autoPlay) {
      setPlayerStatus(false);
      return;
    }

    let picks = recommendedNext;
    if (!picks.length) {
      try {
        const seeds = queue.slice(-3).map((t) => String(t.id));
        picks = await fetchAudioUpNext({ seedIds: seeds, excludeIds: sessionPlayedIdsRef.current, limit: 10 });
      } catch {
        picks = [];
      }
    }

    if (picks.length > 0) {
      const existingSet = new Set(queue.map((q) => String(q.id)));
      const fresh = picks.filter((p) => !existingSet.has(String(p.id)));
      const toAppend = fresh.length ? fresh : picks.slice(0, 5);
      const extended = [...queue, ...toAppend];
      setQueue(extended);
      setRecommendedNext(picks.slice(toAppend.length));
      startPlaybackAt(queue.length, extended);
    } else {
      startPlaybackAt(0, queue);
    }
  }, [flushProgressNow, track, userQueue, queue, currentIndex, isShuffle, getRandomIndex, repeatMode, autoPlay, recommendedNext, startPlaybackAt]);

  const seekSong = useCallback((e) => {
    if (!audioRef.current || !seekBg.current) return;
    const pct = e.nativeEvent.offsetX / seekBg.current.offsetWidth;
    audioRef.current.currentTime = pct * (audioRef.current.duration || 0);
  }, []);

  const setVolumePercent = useCallback((pct) => {
    const v = Math.max(0, Math.min(1, pct));
    setVolume(v);
    if (audioRef.current) audioRef.current.volume = v;
  }, []);

  const volumeUp = useCallback(() => {
    setVolume((v) => {
      const nv = Math.min(1, +(v + 0.1).toFixed(2));
      if (audioRef.current) audioRef.current.volume = nv;
      return nv;
    });
  }, []);

  const volumeDown = useCallback(() => {
    setVolume((v) => {
      const nv = Math.max(0, +(v - 0.1).toFixed(2));
      if (audioRef.current) audioRef.current.volume = nv;
      return nv;
    });
  }, []);

  const toggleShuffle = useCallback(() => setIsShuffle((s) => !s), []);
  const toggleLoop = useCallback(() => {
    setRepeatMode((prev) => (prev === "off" ? "all" : prev === "all" ? "one" : "off"));
  }, []);
  const toggleAutoPlay = useCallback(() => setAutoPlay((v) => !v), []);

  const toggleLikeAudio = useCallback(async (songId) => {
    const uid = getCurrentUserId();
    if (!uid) return { requiresLogin: true };
    const id = String(songId);
    const res = await toggleMediaLike({ platform: "audio", targetId: id });
    setLikedAudioIds((prev) => {
      const nextSet = new Set(prev);
      if (res.liked) nextSet.add(id);
      else nextSet.delete(id);
      return nextSet;
    });
    return res;
  }, []);

  const openAddToPlaylist = useCallback((item, platform = "audio") => {
    setPlaylistModalTarget({ item, platform });
  }, []);

  const closeAddToPlaylist = useCallback(() => setPlaylistModalTarget(null), []);

  /* ---- Global Spotify-style Keyboard Shortcuts ---- */
  useEffect(() => {
    const onKey = (e) => {
      const tag = (document.activeElement?.tagName || "").toLowerCase();
      if (["input", "textarea", "select"].includes(tag) || document.activeElement?.isContentEditable) return;
      if (!showPlayer) return;

      if (e.code === "Space") {
        e.preventDefault();
        if (playerStatus) pause();
        else play();
      } else if (e.shiftKey && e.key.toLowerCase() === "n") {
        e.preventDefault();
        next({ fromEnd: false });
      } else if (e.shiftKey && e.key.toLowerCase() === "p") {
        e.preventDefault();
        previous();
      } else if (e.key.toLowerCase() === "m" && !e.ctrlKey && !e.metaKey) {
        setVolumePercent(volume > 0 ? 0 : 0.8);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [showPlayer, playerStatus, play, pause, next, previous, volume, setVolumePercent]);

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = volume;
  }, [volume]);

  useEffect(() => {
    if (audioRef.current) audioRef.current.loop = repeatMode === "one";
  }, [repeatMode]);

  /* ---- Throttled timeupdate (zero lag!) + ended ---- */
  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;

    const onTimeUpdate = () => {
      const now = Date.now();
      if (activeAd && activeAd.duration_seconds && el.currentTime >= activeAd.duration_seconds) {
        finishActiveAd(true);
        return;
      }
      if (el.duration) {
        // Direct DOM width update (60fps, zero React re-render)
        if (seekBar.current) {
          seekBar.current.style.width = ((el.currentTime / el.duration) * 100).toFixed(2) + "%";
        }
        // Throttle React PlayerTimeContext updates to 500ms
        if (now - lastUiTickRef.current >= 500) {
          lastUiTickRef.current = now;
          setTime({
            currentTime: {
              second: Math.floor(el.currentTime % 60),
              minute: Math.floor(el.currentTime / 60),
            },
            totalTime: {
              second: Math.floor(el.duration % 60),
              minute: Math.floor(el.duration / 60),
            },
          });
        }
      }

      try {
        const uid = getCurrentUserId();
        if (uid && track?.id && now - lastSentRef.current >= 4000) {
          lastSentRef.current = now;
          const pos = el.currentTime;
          saveProgressApi({ userId: uid, songId: track.id, position: pos, duration: el.duration });
          writeResumeLS({ songId: track.id, position: pos, wasPlaying: true });
        }
      } catch {}
    };

    const onEnded = () => {
      if (activeAd) {
        finishActiveAd(true);
        return;
      }
      try {
        const uid = getCurrentUserId();
        if (uid && track?.id) {
          const nearEnd = Math.max(0, Math.floor(el.duration || 0));
          saveProgressApi({ userId: uid, songId: track.id, position: nearEnd, duration: el.duration });
          writeResumeLS({ songId: track.id, position: nearEnd, wasPlaying: false });
        }
      } catch {}
      if (el.loop) return;
      next({ fromEnd: true });
    };

    el.ontimeupdate = onTimeUpdate;
    el.onended = onEnded;
    return () => {
      el.ontimeupdate = null;
      el.onended = null;
    };
  }, [next, track?.id, activeAd, finishActiveAd]);

  useEffect(() => {
    const handler = () => flushProgressNow();
    const onVis = () => {
      if (document.visibilityState === "hidden") handler();
    };
    window.addEventListener("beforeunload", handler);
    window.addEventListener("pagehide", handler);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.removeEventListener("beforeunload", handler);
      window.removeEventListener("pagehide", handler);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [flushProgressNow]);

  const contextValue = useMemo(
    () => ({
      audioRef,
      seekBar,
      seekBg,
      library,
      queue,
      userQueue,
      recommendedNext,
      currentIndex,
      track,
      playerStatus,
      volume,
      playbackRate,
      setPlaybackRate,
      eqPreset,
      applyEqPreset,
      sleepTimerMode,
      sleepRemainingSec,
      setSleepTimer,
      isShuffle,
      isLoop,
      repeatMode,
      autoPlay,
      loadingTracks,
      showPlayer,
      queueDrawerOpen,
      setQueueDrawerOpen,
      likedAudioIds,
      isAudioLiked: (id) => likedAudioIds.has(String(id)),
      toggleLikeAudio,
      playlistModalTarget,
      openAddToPlaylist,
      closeAddToPlaylist,
      setPlayerStatus,
      setTime,
      play,
      pause,
      playWithId,
      previous,
      next,
      seekSong,
      toggleShuffle,
      toggleLoop,
      toggleAutoPlay,
      setVolume,
      setVolumePercent,
      volumeUp,
      volumeDown,
      addToQueue,
      playNextInQueue,
      removeFromUserQueue,
      clearUserQueue,
      playFromLibrary,
      playAlbumQueue,
      playGenreQueue,
      playPlaylistQueue,
      playAudioQueue,
      startTrackRadio,
      activeAd,
      adSkipCountdown,
      skipActiveAd,
      smartReorderCurrentQueue,
    }),
    [
      library,
      queue,
      userQueue,
      recommendedNext,
      currentIndex,
      track,
      playerStatus,
      volume,
      playbackRate,
      eqPreset,
      applyEqPreset,
      sleepTimerMode,
      sleepRemainingSec,
      setSleepTimer,
      isShuffle,
      isLoop,
      repeatMode,
      autoPlay,
      loadingTracks,
      showPlayer,
      queueDrawerOpen,
      likedAudioIds,
      toggleLikeAudio,
      playlistModalTarget,
      openAddToPlaylist,
      closeAddToPlaylist,
      play,
      pause,
      playWithId,
      previous,
      next,
      seekSong,
      toggleShuffle,
      toggleLoop,
      toggleAutoPlay,
      setVolumePercent,
      volumeUp,
      volumeDown,
      addToQueue,
      playNextInQueue,
      removeFromUserQueue,
      clearUserQueue,
      playFromLibrary,
      playAlbumQueue,
      playGenreQueue,
      playPlaylistQueue,
      playAudioQueue,
      startTrackRadio,
      activeAd,
      adSkipCountdown,
      skipActiveAd,
      smartReorderCurrentQueue,
    ]
  );

  return (
    <PlayerContext.Provider value={contextValue}>
      <PlayerTimeContext.Provider value={time}>
        <audio ref={audioRef} preload="auto" crossOrigin="anonymous" />
        {children}
      </PlayerTimeContext.Provider>
    </PlayerContext.Provider>
  );
};

export default PlayerContextProvider;
