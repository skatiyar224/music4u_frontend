import React, { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import YTOverlayPlayer from "./YTOverlayPlayer";
import { useVideoPlayer } from "../context/VideoPlayerContext";

const YTPlayerPage = () => {
  const navigate = useNavigate();
  const { state } = useLocation();
  const { openVideo, currentVideo, closeVideo } = useVideoPlayer();

  useEffect(() => {
    const queue = state?.queue || [];
    const startIndex = state?.startIndex || 0;
    if (queue.length) {
      openVideo(queue[startIndex] || queue[0], queue, startIndex);
    }
  }, [state]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!currentVideo && !(state?.queue?.length)) {
    return (
      <div className="min-h-screen flex items-center justify-center text-white">
        No video selected
      </div>
    );
  }

  return (
    <YTOverlayPlayer
      open={true}
      onClose={() => {
        closeVideo();
        navigate(-1);
      }}
    />
  );
};

export default YTPlayerPage;
