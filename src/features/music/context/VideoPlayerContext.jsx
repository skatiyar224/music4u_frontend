import React, { createContext, useContext, useState, useCallback, useEffect, useRef } from "react";
import {
  fetchVideoUpNext,
  normalizeVideoItem,
  trackPlaybackEvent,
  recordMediaTransition,
  toggleMediaLike,
  fetchUserLikes,
} from "../services/recommendationApi";
import { fetchNextAd, trackAdEvent } from "../services/adApi";
import { getCurrentUserId, onAuthChanged } from "@/features/music/lib/session";

const VideoPlayerContext = createContext(null);
export const useVideoPlayer = () => useContext(VideoPlayerContext);

export const VideoPlayerProvider = ({ children }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [queue, setQueue] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [upNext, setUpNext] = useState([]);
  const [loadingUpNext, setLoadingUpNext] = useState(false);

  const [autoPlay, setAutoPlay] = useState(true);
  const [isLoopOne, setIsLoopOne] = useState(false);
  const [isShuffle, setIsShuffle] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [likedVideoIds, setLikedVideoIds] = useState(new Set());

  // Free-tier Pre-Roll Video Ad state
  const [activeVideoAd, setActiveVideoAd] = useState(null);
  const [videoAdCountdown, setVideoAdCountdown] = useState(0);

  const watchedIdsRef = useRef([]);
  const videosSinceAdRef = useRef(0);
  const prevVideoIdRef = useRef(null);

  const currentVideo = queue[currentIndex] || null;

  const refreshLikes = useCallback(async () => {
    try {
      const res = await fetchUserLikes("video");
      setLikedVideoIds(new Set((res.liked_video_ids || []).map(String)));
    } catch {
      setLikedVideoIds(new Set());
    }
  }, []);

  useEffect(() => {
    refreshLikes();
    return onAuthChanged(refreshLikes);
  }, [refreshLikes]);

  useEffect(() => {
    const onPauseVideo = () => {
      setIsOpen(false);
      setIsMinimized(false);
      setActiveVideoAd(null);
    };
    window.addEventListener("music4u:pause-video", onPauseVideo);
    return () => window.removeEventListener("music4u:pause-video", onPauseVideo);
  }, []);

  // Video Ad Skip Countdown
  useEffect(() => {
    if (!activeVideoAd || videoAdCountdown <= 0) return;
    const t = setInterval(() => {
      setVideoAdCountdown((c) => Math.max(0, c - 1));
    }, 1000);
    return () => clearInterval(t);
  }, [activeVideoAd?.id, videoAdCountdown > 0]);

  const maybeTriggerVideoAd = useCallback(async () => {
    videosSinceAdRef.current += 1;
    try {
      const adCheck = await fetchNextAd("video");
      if (adCheck.show_ad && adCheck.ad && videosSinceAdRef.current >= (adCheck.interval || 2)) {
        videosSinceAdRef.current = 0;
        setActiveVideoAd(adCheck.ad);
        setVideoAdCountdown(Math.max(0, Number(adCheck.ad.skippable_after_seconds ?? 5)));
        trackAdEvent(adCheck.ad.id, "impression");
      } else {
        setActiveVideoAd(null);
      }
    } catch {
      setActiveVideoAd(null);
    }
  }, []);

  const finishVideoAd = useCallback((completed = true) => {
    if (activeVideoAd?.id && completed) trackAdEvent(activeVideoAd.id, "complete");
    setActiveVideoAd(null);
    setVideoAdCountdown(0);
  }, [activeVideoAd]);

  const refreshUpNext = useCallback(async (video, existingQueue = []) => {
    if (!video?.id) return;
    setLoadingUpNext(true);
    try {
      const exclude = [...watchedIdsRef.current, ...existingQueue.map((q) => String(q.id))];
      const recs = await fetchVideoUpNext({
        seedIds: [String(video.id)],
        excludeIds: exclude,
        videoType: video.video_type || null,
        limit: 12,
      });
      setUpNext(recs);
    } catch {
      setUpNext([]);
    } finally {
      setLoadingUpNext(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen && currentVideo?.id) {
      if (prevVideoIdRef.current && String(prevVideoIdRef.current) !== String(currentVideo.id)) {
        recordMediaTransition({ platform: "video", fromId: prevVideoIdRef.current, toId: currentVideo.id });
      }
      prevVideoIdRef.current = currentVideo.id;

      if (!watchedIdsRef.current.includes(String(currentVideo.id))) {
        watchedIdsRef.current = [...watchedIdsRef.current.slice(-25), String(currentVideo.id)];
      }
      refreshUpNext(currentVideo, queue);
    }
  }, [isOpen, currentVideo?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const openVideo = useCallback(async (video, queueList = null, startIndexOverride = null) => {
    window.dispatchEvent(new CustomEvent("music4u:pause-audio"));

    const normalizedList = (Array.isArray(queueList) && queueList.length ? queueList : [video])
      .map(normalizeVideoItem)
      .filter((v) => v && v.videoId);
    if (!normalizedList.length) return;

    const targetId = String(video?.id ?? video?._id ?? normalizedList[0].id);
    let idx = startIndexOverride != null
      ? Math.max(0, Math.min(normalizedList.length - 1, Number(startIndexOverride)))
      : normalizedList.findIndex((v) => String(v.id) === targetId);
    if (idx < 0) idx = 0;

    setQueue(normalizedList);
    setCurrentIndex(idx);
    setIsOpen(true);
    setIsMinimized(false);
    await maybeTriggerVideoAd();
  }, [maybeTriggerVideoAd]);

  const closeVideo = useCallback(() => {
    setIsOpen(false);
    setIsMinimized(false);
    setActiveVideoAd(null);
  }, []);

  const minimizeVideo = useCallback(() => setIsMinimized(true), []);
  const restoreVideo = useCallback(() => {
    window.dispatchEvent(new CustomEvent("music4u:pause-audio"));
    setIsOpen(true);
    setIsMinimized(false);
  }, []);

  const jumpToVideo = useCallback(async (target) => {
    const norm = normalizeVideoItem(target);
    if (!norm?.videoId) return;
    window.dispatchEvent(new CustomEvent("music4u:pause-audio"));

    const existingIdx = queue.findIndex((q) => String(q.id) === String(norm.id));
    if (existingIdx !== -1) {
      setCurrentIndex(existingIdx);
    } else {
      const nextQueue = [...queue, norm];
      setQueue(nextQueue);
      setCurrentIndex(nextQueue.length - 1);
    }
    setIsOpen(true);
    setIsMinimized(false);
    await maybeTriggerVideoAd();
  }, [queue, maybeTriggerVideoAd]);

  const nextVideo = useCallback(async ({ fromEnd = false, completionRate = 1 } = {}) => {
    if (currentVideo?.id) {
      trackPlaybackEvent({
        platform: "video",
        targetId: currentVideo.id,
        event: fromEnd || completionRate >= 0.8 ? "complete" : "skip",
        completionRate,
      });
    }
    if (!queue.length) return;

    await maybeTriggerVideoAd();

    if (isShuffle && queue.length > 1) {
      let idx = currentIndex;
      while (idx === currentIndex) idx = Math.floor(Math.random() * queue.length);
      setCurrentIndex(idx);
      return;
    }

    if (currentIndex + 1 < queue.length) {
      setCurrentIndex(currentIndex + 1);
      return;
    }

    if (!autoPlay) return;

    let candidates = upNext;
    if (!candidates.length && currentVideo?.id) {
      try {
        candidates = await fetchVideoUpNext({
          seedIds: queue.slice(-3).map((q) => String(q.id)),
          excludeIds: watchedIdsRef.current,
          videoType: currentVideo.video_type || null,
          limit: 10,
        });
      } catch {
        candidates = [];
      }
    }

    if (candidates.length > 0) {
      const nextPick = candidates[0];
      setQueue((prev) => [...prev, nextPick]);
      setCurrentIndex(queue.length);
      setUpNext(candidates.slice(1));
    } else {
      setCurrentIndex(0);
    }
  }, [queue, currentIndex, isShuffle, autoPlay, upNext, currentVideo, maybeTriggerVideoAd]);

  const prevVideo = useCallback(() => {
    if (!queue.length) return;
    setCurrentIndex((i) => (i - 1 + queue.length) % queue.length);
  }, [queue.length]);

  const toggleLikeVideo = useCallback(async (videoId) => {
    const uid = getCurrentUserId();
    if (!uid) return { requiresLogin: true };
    const id = String(videoId);
    const res = await toggleMediaLike({ platform: "video", targetId: id });
    setLikedVideoIds((prev) => {
      const next = new Set(prev);
      if (res.liked) next.add(id);
      else next.delete(id);
      return next;
    });
    return res;
  }, []);

  return (
    <VideoPlayerContext.Provider
      value={{
        isOpen,
        isMinimized,
        queue,
        currentIndex,
        currentVideo,
        upNext,
        loadingUpNext,
        autoPlay,
        setAutoPlay,
        toggleAutoPlay: () => setAutoPlay((v) => !v),
        isLoopOne,
        setIsLoopOne,
        toggleLoopOne: () => setIsLoopOne((v) => !v),
        isShuffle,
        toggleShuffle: () => setIsShuffle((v) => !v),
        playbackRate,
        setPlaybackRate,
        likedVideoIds,
        isVideoLiked: (id) => likedVideoIds.has(String(id)),
        toggleLikeVideo,
        activeVideoAd,
        videoAdCountdown,
        finishVideoAd,
        openVideo,
        closeVideo,
        minimizeVideo,
        restoreVideo,
        jumpToVideo,
        nextVideo,
        prevVideo,
      }}
    >
      {children}
    </VideoPlayerContext.Provider>
  );
};
