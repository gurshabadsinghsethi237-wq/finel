"use client";

import React, { useState, useRef } from "react";
import { Volume2, Play, Pause, SkipBack, SkipForward, Settings, Bookmark, Smartphone, Monitor } from "lucide-react";

export default function VideoGrid() {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [totalTime, setTotalTime] = useState(0);
  const [isPortrait, setIsPortrait] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  const formatTime = (s: number) => {
    if (isNaN(s)) return "0:00";
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return `${m}:${sec < 10 ? "0" : ""}${sec}`;
  };

  const togglePlay = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
      } else {
        videoRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  const handleTimeUpdate = () => {
    if (videoRef.current) {
      setCurrentTime(videoRef.current.currentTime);
    }
  };

  const handleLoadedMetadata = () => {
    if (videoRef.current) {
      setTotalTime(videoRef.current.duration);
    }
  };

  // Generate random waveform bars based on a seed so they don't jump, but it's just visual
  const [waveformBars] = useState(() => Array.from({ length: 80 }, () => Math.random() * 100));

  return (
    <div className="flex flex-col h-full space-y-4">
      {/* Video Player - Single */}
      <div 
        className={`relative bg-black rounded-xl overflow-hidden shadow-lg flex-shrink-0 cursor-pointer mx-auto transition-all duration-300 ${
          isPortrait ? 'w-[320px] max-w-full aspect-[9/16]' : 'w-full aspect-video'
        }`} 
        onClick={togglePlay}
      >
        <video 
          ref={videoRef}
          className="w-full h-full object-contain"
          src="https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4"
          onTimeUpdate={handleTimeUpdate}
          onLoadedMetadata={handleLoadedMetadata}
          onEnded={() => setIsPlaying(false)}
        />
      </div>

      {/* Audio Player / Timeline */}
      <div className="card-flat p-3 flex-shrink-0">
        {/* Waveform visualization */}
        <div className="flex items-end justify-center space-x-[2px] h-8 mb-2.5 px-1">
          {waveformBars.map((h, i) => {
            const position = i / waveformBars.length;
            const isBefore = totalTime > 0 && position < (currentTime / totalTime);
            return (
              <div
                key={i}
                className="waveform-bar flex-shrink-0"
                style={{
                  height: `${Math.max(6, h * 0.3)}px`,
                  backgroundColor: isBefore ? "#7c3aed" : (position < 0.3 ? "#ef4444" : position < 0.6 ? "#f59e0b" : position < 0.8 ? "#10b981" : "#3b82f6"),
                  opacity: isBefore ? 1 : 0.35,
                }}
              />
            );
          })}
        </div>

        {/* Time indicators */}
        <div className="flex items-center justify-between text-[10px] text-text-muted font-mono mb-2.5 px-1">
          <span>{formatTime(currentTime)}</span>
          <span>{formatTime(totalTime)}</span>
        </div>

        {/* Transport controls */}
        <div className="flex items-center justify-center space-x-4">
          <button className="w-8 h-8 rounded-full flex items-center justify-center text-text-muted hover:text-text-primary hover:bg-space-900 transition-all cursor-pointer">
            <Volume2 className="w-4 h-4" />
          </button>
          <span className="text-[11px] font-semibold text-text-secondary bg-space-900 px-2 py-1 rounded-md">1x</span>
          <button 
            onClick={() => {
              if (videoRef.current) {
                videoRef.current.currentTime = Math.max(0, videoRef.current.currentTime - 10);
              }
            }}
            className="w-8 h-8 rounded-full flex items-center justify-center text-text-muted hover:text-text-primary hover:bg-space-900 transition-all cursor-pointer"
          >
            <SkipBack className="w-4 h-4" />
          </button>
          <button
            onClick={togglePlay}
            className="w-10 h-10 rounded-full bg-brand-purple text-white flex items-center justify-center hover:bg-brand-purple/90 transition-all shadow-md shadow-brand-purple/20 cursor-pointer"
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
          </button>
          <button 
            onClick={() => {
              if (videoRef.current) {
                videoRef.current.currentTime = Math.min(videoRef.current.duration, videoRef.current.currentTime + 10);
              }
            }}
            className="w-8 h-8 rounded-full flex items-center justify-center text-text-muted hover:text-text-primary hover:bg-space-900 transition-all cursor-pointer"
          >
            <SkipForward className="w-4 h-4" />
          </button>
          <button 
            onClick={() => setIsPortrait(!isPortrait)}
            title={isPortrait ? "Switch to Landscape" : "Switch to Portrait"}
            className="w-8 h-8 rounded-full flex items-center justify-center text-text-muted hover:text-text-primary hover:bg-space-900 transition-all cursor-pointer"
          >
            {isPortrait ? <Monitor className="w-4 h-4" /> : <Smartphone className="w-4 h-4" />}
          </button>
          <button className="w-8 h-8 rounded-full flex items-center justify-center text-text-muted hover:text-text-primary hover:bg-space-900 transition-all cursor-pointer">
            <Settings className="w-4 h-4" />
          </button>
          <button className="w-8 h-8 rounded-full flex items-center justify-center text-text-muted hover:text-text-primary hover:bg-space-900 transition-all cursor-pointer">
            <Bookmark className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
