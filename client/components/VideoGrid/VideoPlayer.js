"use client";
import React, { useEffect, useRef } from "react";

const VideoPlayer = ({ stream, muted = false, username }) => {
  const videoRef = useRef();

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  return (
    <div className="relative rounded-xl overflow-hidden bg-gray-800 aspect-video shadow-lg">
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted={muted}
        className="w-full h-full object-cover transform scale-x-[-1]"
      />
      <div className="absolute bottom-2 left-2 bg-black/50 px-2 py-1 rounded text-sm font-medium">
        {username || "Participant"}
      </div>
    </div>
  );
};

export default VideoPlayer;
