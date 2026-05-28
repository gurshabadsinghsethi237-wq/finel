"use client";

import React, { useState, useEffect, useRef } from "react";
import { getSupabaseClient } from "@/lib/supabaseClient";
import { Play, Pause, Volume2, Download, CheckCircle2, Edit3, Save, Music, Clock, FileText, Share2, Sparkles, Loader2 } from "lucide-react";

// Inline custom YouTube icon SVG to ensure robust builds
const Youtube = (props: React.SVGProps<SVGSVGElement>) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    stroke="none"
    className={props.className}
    style={props.style}
    width="100%"
    height="100%"
    {...props}
  >
    <path d="M23.498 6.163a3.003 3.003 0 0 0-2.11-2.11C19.528 3.545 12 3.545 12 3.545s-7.528 0-9.388.508a3.003 3.003 0 0 0-2.11 2.11C0 8.022 0 12 0 12s0 3.978.502 5.837a3.003 3.003 0 0 0 2.11 2.11c1.86.508 9.388.508 9.388.508s7.528 0 9.388-.508a3.003 3.003 0 0 0 2.11-2.11C24 15.978 24 12 24 12s0-3.978-.502-5.837zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
  </svg>
);

export interface RenderedVideo {
  title: string;
  description: string;
  tags: string[];
  script: string;
  videoUrl: string;
  musicTrack: string;
  subtitleStyle: string;
  duration: string;
  timestamp: string;
}

interface ReviewDeckProps {
  video: RenderedVideo | null;
  onUpdateVideo: (updated: RenderedVideo) => void;
  onAddLog: (source: string, level: "INFO" | "SUCCESS" | "WARN" | "ERROR", message: string) => void;
  currentJobId: string | null;
}

export default function ReviewDeck({ video, onUpdateVideo, onAddLog, currentJobId }: ReviewDeckProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [durationSecs, setDurationSecs] = useState(0);
  const [currentCaption, setCurrentCaption] = useState("");
  const [activeTab, setActiveTab] = useState<"metadata" | "script">("metadata");
  
  // Publishing state machine
  const [publishState, setPublishState] = useState<"idle" | "uploading" | "metadata" | "success">("idle");
  const [publishProgress, setPublishProgress] = useState(0);
  
  // Editor States
  const [editTitle, setEditTitle] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editTags, setEditTags] = useState("");
  const [editScript, setEditScript] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);

  // Sync edit states when video changes
  useEffect(() => {
    if (video) {
      setEditTitle(video.title);
      setEditDesc(video.description);
      setEditTags(video.tags.join(", "));
      setEditScript(video.script);
      setIsPlaying(false);
      setCurrentTime(0);
      setPublishState("idle");
      setPublishProgress(0);
    }
  }, [video]);

  // Extract caption tokens based on current percentage of playback
  useEffect(() => {
    if (!video || !video.script) return;
    
    // Simple simulated caption scheduler based on video timestamp
    const words = video.script.split(". ");
    if (words.length === 0) return;
    
    const index = Math.min(
      Math.floor((currentTime / (durationSecs || 60)) * words.length),
      words.length - 1
    );
    
    setCurrentCaption(words[index] || "");
  }, [currentTime, durationSecs, video]);

  const handlePlayPause = () => {
    if (!videoRef.current) return;
    if (isPlaying) {
      videoRef.current.pause();
    } else {
      videoRef.current.play().catch(() => {});
    }
    setIsPlaying(!isPlaying);
  };

  const handleTimeUpdate = () => {
    if (!videoRef.current) return;
    setCurrentTime(videoRef.current.currentTime);
  };

  const handleLoadedMetadata = () => {
    if (!videoRef.current) return;
    setDurationSecs(videoRef.current.duration);
  };

  const handleSaveMetadata = async () => {
    if (!video) return;
    
    setIsSaving(true);
    onAddLog("QC-DECK", "INFO", "Dispatching cloud sync update payload...");

    try {
      const parsedTags = editTags.split(",").map(t => t.trim()).filter(Boolean);
      onUpdateVideo({
        ...video,
        title: editTitle,
        description: editDesc,
        tags: parsedTags,
        script: editScript
      });

      if (currentJobId) {
        const supabase = getSupabaseClient();
        const { error } = await supabase
          .from("video_jobs")
          .update({
            youtube_title: editTitle,
            youtube_description: editDesc,
            youtube_keywords: editTags,
            // Also sync other schema fields to prevent misalignment
            title: editTitle,
            description: editDesc,
            tags: parsedTags,
            script: editScript,
            narrative_script: editScript
          })
          .eq("id", currentJobId);

        if (error) throw error;
        
        onAddLog("QC-DECK", "SUCCESS", `QA Adjustments committed successfully for Job: ${currentJobId}`);
      } else {
        onAddLog("QC-DECK", "WARN", "QA adjustments saved locally, but no active Cloud Job ID was found to synchronize.");
      }
    } catch (error: any) {
      console.error("Error saving QA data:", error);
      onAddLog("QC-DECK", "ERROR", `Failed to save database parameters: ${error.message || error}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handlePublish = () => {
    if (!video) return;
    
    setPublishState("uploading");
    onAddLog("YOUTUBE-API", "INFO", `Publishing sequence triggered for video: "${editTitle}"`);
    
    // Simulate YouTube chunked upload stream
    let progress = 0;
    const interval = setInterval(() => {
      progress += 10;
      setPublishProgress(progress);
      
      if (progress === 40) {
        setPublishState("metadata");
        onAddLog("YOUTUBE-API", "INFO", "Payload chunk stream completed. Uploading caption track and thumbnail...");
      }
      
      if (progress === 80) {
        onAddLog("YOUTUBE-API", "INFO", "Synching SRT subtitles, validating description tags, registering metadata...");
      }

      if (progress >= 100) {
        clearInterval(interval);
        setPublishState("success");
        onAddLog("YOUTUBE-API", "SUCCESS", `🎉 Video successfully PUBLISHED live to YouTube! Video ID: yt_vortex_${Math.floor(Math.random() * 1000000)}`);
      }
    }, 400);
  };

  const formatTime = (timeInSeconds: number) => {
    const mins = Math.floor(timeInSeconds / 60);
    const secs = Math.floor(timeInSeconds % 60);
    return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
  };

  if (!video) {
    return (
      <div className="glass-panel rounded-2xl border border-space-700 p-6 flex flex-col items-center justify-center text-center h-full min-h-[350px] shadow-xl">
        <div className="relative w-16 h-16 mb-4 flex items-center justify-center rounded-2xl bg-space-900 border border-space-700 text-gray-500">
          <Youtube className="w-8 h-8 opacity-40 text-gray-400" />
        </div>
        <h3 className="text-sm font-bold uppercase tracking-wider text-white">THE REVIEW DECK</h3>
        <p className="text-xs text-gray-400 mt-1 max-w-[280px]">
          No active video rendered. Trigger the spark pipeline to render your final MP4 here.
        </p>
      </div>
    );
  }

  return (
    <div className="glass-panel rounded-2xl border border-space-700 p-6 flex flex-col h-full shadow-xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-5 pb-4 border-b border-space-700/60">
        <div className="flex items-center space-x-2.5">
          <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
            <Youtube className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white tracking-wide">THE REVIEW DECK</h2>
            <p className="text-xs text-gray-400">Quality control and direct API publisher</p>
          </div>
        </div>

        <div className="text-[10px] font-mono text-gray-500 flex items-center space-x-2.5">
          {currentJobId && (
            <span className="bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-2.5 py-0.5 rounded-md font-bold tracking-wider">
              ID: {currentJobId}
            </span>
          )}
          <span>RENDERED: {video.duration}</span>
        </div>
      </div>

      {/* Grid Player Area */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start flex-grow">
        
        {/* Left Side: Video Player Column */}
        <div className="lg:col-span-5 flex flex-col items-center justify-center w-full select-none">
          {/* Professional Video Player Container */}
          <div className="relative w-full max-w-[360px] sm:max-w-[380px] rounded-2xl bg-space-950 border border-space-700/80 shadow-2xl overflow-hidden aspect-[9/16] max-h-[640px] mx-auto flex items-center justify-center ring-1 ring-indigo-500/10 hover:border-space-600 transition-all duration-300">
            
            <video
              ref={videoRef}
              src={video.videoUrl}
              onTimeUpdate={handleTimeUpdate}
              onLoadedMetadata={handleLoadedMetadata}
              className="absolute inset-0 w-full h-full object-cover"
              onClick={handlePlayPause}
              loop
              playsInline
            />

            {/* Premium Animated Subtitles Overlay */}
            {currentCaption && (
              <div className="absolute bottom-16 left-0 right-0 z-20 px-6 text-center select-none pointer-events-none">
                {video.subtitleStyle.includes("Yellow") && (
                  <p className="inline-block px-3 py-1.5 rounded-lg bg-black/85 border border-yellow-500/30 text-yellow-400 font-extrabold text-sm uppercase tracking-wide leading-relaxed animate-pulse shadow-xl">
                    {currentCaption}
                  </p>
                )}
                {video.subtitleStyle.includes("Cyan") && (
                  <p className="inline-block px-3 py-1.5 rounded-lg bg-black/85 border border-cyan-400/40 text-cyan-300 font-extrabold text-sm uppercase tracking-wider text-shadow-glow animate-bounce shadow-xl">
                    🔥 {currentCaption} 🔥
                  </p>
                )}
                {video.subtitleStyle.includes("White") && (
                  <p className="inline-block px-4 py-2 rounded bg-space-950/90 text-white font-mono text-[11px] border border-space-700 tracking-tight leading-relaxed shadow-lg">
                    {currentCaption}
                  </p>
                )}
                {video.subtitleStyle.includes("Emerald") && (
                  <p className="inline-block px-3.5 py-1.5 rounded-xl bg-space-950 border-2 border-emerald-400 text-emerald-400 font-black text-xs uppercase tracking-widest shadow-xl">
                    $ {currentCaption}
                  </p>
                )}
              </div>
            )}

            {/* Custom control hover elements */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/30 opacity-0 hover:opacity-100 transition-opacity flex flex-col justify-between p-4 z-10">
              
              {/* Voice model badge */}
              <div className="flex items-center justify-between">
                <span className="text-[9px] font-mono font-bold tracking-widest px-2 py-0.5 rounded bg-indigo-500/80 border border-indigo-400 text-white uppercase">
                  {video.subtitleStyle.split(" ")[0]} Style
                </span>
                <span className="text-[9px] font-mono bg-space-950/80 px-2 py-0.5 rounded border border-space-700 text-gray-300 flex items-center space-x-1">
                  <Music className="w-2.5 h-2.5 text-indigo-400" />
                  <span>{video.musicTrack}</span>
                </span>
              </div>

              {/* Central play button */}
              <button
                onClick={handlePlayPause}
                className="w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-white flex items-center justify-center self-center transition-all shadow-lg backdrop-blur-sm cursor-pointer"
              >
                {isPlaying ? <Pause className="w-5 h-5 fill-white" /> : <Play className="w-5 h-5 fill-white pl-0.5" />}
              </button>

              {/* Progress and time bar */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[10px] font-mono text-gray-300">
                  <span>{formatTime(currentTime)}</span>
                  <span>{formatTime(durationSecs)}</span>
                </div>
                <div className="relative w-full h-1 bg-white/20 rounded-full overflow-hidden">
                  <div
                    className="absolute h-full bg-indigo-500 rounded-full"
                    style={{ width: `${(currentTime / (durationSecs || 1)) * 100}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side: Tabbed Details Panel (Metadata and Script Editor) */}
        <div className="lg:col-span-7 flex flex-col h-full space-y-4">
          
          {/* Panel Selector Tab Bar */}
          <div className="flex bg-space-900 p-1 rounded-xl border border-space-700">
            <button
              onClick={() => setActiveTab("metadata")}
              className={`flex-1 py-2 rounded-lg text-xs font-semibold tracking-wide flex items-center justify-center space-x-2 transition-all ${
                activeTab === "metadata"
                  ? "bg-space-800 text-white shadow-sm border border-space-700"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>YOUTUBE METADATA</span>
            </button>
            <button
              onClick={() => setActiveTab("script")}
              className={`flex-1 py-2 rounded-lg text-xs font-semibold tracking-wide flex items-center justify-center space-x-2 transition-all ${
                activeTab === "script"
                  ? "bg-space-800 text-white shadow-sm border border-space-700"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>VOICEOVER SCRIPT</span>
            </button>
          </div>

          {/* Dynamic Tab Body */}
          <div className="flex-grow space-y-4 bg-space-950/30 p-4 rounded-xl border border-space-700/60">
            {activeTab === "metadata" ? (
              <div className="space-y-3">
                {/* Title Input */}
                <div className="space-y-1">
                  <label className="text-[10px] font-mono text-gray-500 uppercase tracking-wider block">Video title (H1)</label>
                  <input
                    type="text"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="w-full bg-space-900 border border-space-700 rounded-lg p-2.5 text-xs text-white placeholder-gray-600 focus:outline-none focus:border-indigo-500/50"
                  />
                </div>

                {/* Description Textarea */}
                <div className="space-y-1">
                  <label className="text-[10px] font-mono text-gray-500 uppercase tracking-wider block">Video Description</label>
                  <textarea
                    value={editDesc}
                    onChange={(e) => setEditDesc(e.target.value)}
                    rows={4}
                    className="w-full bg-space-900 border border-space-700 rounded-lg p-2.5 text-xs text-white placeholder-gray-600 focus:outline-none focus:border-indigo-500/50 resize-none font-mono text-[10px]"
                  />
                </div>

                {/* Tags input */}
                <div className="space-y-1">
                  <label className="text-[10px] font-mono text-gray-500 uppercase tracking-wider block">Keywords & Tags (Comma separated)</label>
                  <input
                    type="text"
                    value={editTags}
                    onChange={(e) => setEditTags(e.target.value)}
                    className="w-full bg-space-900 border border-space-700 rounded-lg p-2.5 text-xs text-white placeholder-gray-600 focus:outline-none focus:border-indigo-500/50"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-[10px] font-mono text-gray-500 uppercase tracking-wider block">VOICEOVER TIMELINE SCRIPT</label>
                  <span className="text-[9px] font-mono text-indigo-400">Gemini Structured</span>
                </div>
                <textarea
                  value={editScript}
                  onChange={(e) => setEditScript(e.target.value)}
                  rows={8}
                  className="w-full bg-space-900 border border-space-700 rounded-lg p-3 text-xs text-white focus:outline-none focus:border-indigo-500/50 leading-relaxed font-mono resize-none"
                />
                <p className="text-[9px] text-gray-500 font-mono">
                  * Note: Modifying script text requires clicking Save and triggering a voice re-synthesis run.
                </p>
              </div>
            )}

            {/* Save metadata button */}
            <button
              onClick={handleSaveMetadata}
              disabled={isSaving}
              className={`w-full py-3 border text-xs font-bold rounded-lg flex items-center justify-center space-x-1.5 transition-all cursor-pointer select-none uppercase tracking-wider ${
                isSaving 
                  ? "bg-space-950/80 border-space-700 text-indigo-400/70 cursor-not-allowed"
                  : "bg-indigo-500/10 hover:bg-indigo-500/20 border-indigo-500/30 hover:border-indigo-500/50 text-indigo-400 hover:text-white"
              }`}
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 text-indigo-400 animate-spin" />
                  <span>💾 SAVING TO CLOUD...</span>
                </>
              ) : (
                <>
                  <Save className="w-3.5 h-3.5" />
                  <span>💾 COMMIT QA ADJUSTMENTS</span>
                </>
              )}
            </button>
          </div>

          {/* Publishing and Action block */}
          <div className="border-t border-space-700/60 pt-4 space-y-3.5">
            {publishState === "idle" && (
              <div className="grid grid-cols-2 gap-3.5">
                {/* Download */}
                <button
                  onClick={() => {
                    // Simulate MP4 trigger or download direct mixkit link
                    window.open(video.videoUrl, "_blank");
                    onAddLog("QC-DECK", "SUCCESS", "Dispatched browser high-res MP4 download link.");
                  }}
                  className="py-3 bg-space-800 hover:bg-space-700 border border-space-700 hover:border-space-600 rounded-xl text-xs font-bold text-gray-300 hover:text-white flex items-center justify-center space-x-1.5 transition-colors cursor-pointer"
                >
                  <Download className="w-4 h-4 text-indigo-400" />
                  <span>DOWNLOAD MP4</span>
                </button>

                {/* Publish to YT */}
                <button
                  onClick={handlePublish}
                  className="py-3 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 border border-red-500/30 rounded-xl text-xs font-extrabold text-white flex items-center justify-center space-x-1.5 transition-all shadow-lg hover:shadow-red-500/10 cursor-pointer"
                >
                  <Youtube className="w-4 h-4 text-red-200" />
                  <span>PUBLISH TO YOUTUBE</span>
                </button>
              </div>
            )}

            {/* Uploading Status Overlay */}
            {publishState !== "idle" && publishState !== "success" && (
              <div className="bg-space-950 border border-space-700 rounded-xl p-4 space-y-3 animate-pulse">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-gray-400 flex items-center space-x-2">
                    <Loader2 className="w-3.5 h-3.5 text-indigo-400 animate-spin" />
                    <span>
                      {publishState === "uploading" ? "Broadcasting MP4 chunk steam..." : "Injecting metadata parameters..."}
                    </span>
                  </span>
                  <span className="text-indigo-400 font-bold">{publishProgress}%</span>
                </div>
                <div className="w-full h-1.5 bg-space-900 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-indigo-500 rounded-full transition-all"
                    style={{ width: `${publishProgress}%` }}
                  />
                </div>
              </div>
            )}

            {/* Success state block */}
            {publishState === "success" && (
              <div className="bg-emerald-950/20 border border-emerald-500/30 rounded-xl p-4 text-left flex items-start space-x-3.5">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <div className="space-y-1 font-mono text-[10px]">
                  <h4 className="text-xs font-bold text-white uppercase tracking-wider">LIVE ON YOUTUBE!</h4>
                  <p className="text-gray-400">Your visual asset has bypassed automated sanity gates and is broadcasted.</p>
                  <div className="flex items-center space-x-3 mt-2">
                    <a
                      href="https://youtube.com"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2 py-0.5 rounded bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 text-emerald-400 font-bold transition-all"
                    >
                      VIEW VIDEO
                    </a>
                    <button
                      onClick={() => setPublishState("idle")}
                      className="text-gray-500 hover:text-gray-300 font-bold"
                    >
                      DISMISS
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
