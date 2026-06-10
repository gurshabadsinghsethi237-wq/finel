"use client";

import React, { useState, useEffect, useRef } from "react";
import { getSupabaseClient } from "@/lib/supabaseClient";
import { Play, Pause, Volume2, Download, CheckCircle2, Edit3, Save, Music, Clock, FileText, Share2, Sparkles, Loader2, RefreshCw } from "lucide-react";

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
  onRefetch?: () => Promise<void> | void;
  publishWebhookUrl?: string;
}

export default function ReviewDeck({ video, onUpdateVideo, onAddLog, currentJobId, onRefetch, publishWebhookUrl }: ReviewDeckProps) {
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
  const [isRefetching, setIsRefetching] = useState(false);

  // Video player states
  const [videoError, setVideoError] = useState(false);
  const [videoLoading, setVideoLoading] = useState(true);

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
      setVideoError(false);
      setVideoLoading(!!video.videoUrl);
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
    if (!videoRef.current || videoError) return;
    if (isPlaying) {
      videoRef.current.pause();
    } else {
      videoRef.current.play().catch(() => {});
    }
    setIsPlaying(!isPlaying);
  };

  const handleVideoError = () => {
    setVideoError(true);
    setVideoLoading(false);
    onAddLog("QC-DECK", "ERROR", `Failed to load video from URL: ${video?.videoUrl || "N/A"}`);
  };

  const handleCanPlay = () => {
    setVideoLoading(false);
    setVideoError(false);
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

  const handlePublish = async () => {
    if (!video) return;
    
    setPublishState("uploading");
    setPublishProgress(10);
    onAddLog("YOUTUBE-API", "INFO", `Publishing sequence triggered for video: "${editTitle}"`);
    
    try {
      if (currentJobId) {
        setPublishProgress(40);
        onAddLog("YOUTUBE-API", "INFO", "Dispatching publishing state update to Supabase...");
        
        const supabase = getSupabaseClient();
        const parsedTags = editTags.split(",").map(t => t.trim()).filter(Boolean);
        const { error } = await supabase
          .from("video_jobs")
          .update({
            status: "Publishing",
            youtube_title: editTitle,
            youtube_description: editDesc,
            youtube_keywords: editTags,
            topic_title: editTitle,
            narrative_script: editScript
          })
          .eq("id", currentJobId);

        if (error) throw error;
        
        setPublishProgress(60);
        
        if (!publishWebhookUrl || publishWebhookUrl.includes("placeholder")) {
          throw new Error("No publish webhook URL configured. Please set it in Settings.");
        }

        onAddLog("YOUTUBE-API", "INFO", `Triggering publish webhook at ${publishWebhookUrl}...`);
        
        const res = await fetch("/api/webhook/proxy", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            targetUrl: publishWebhookUrl,
            payload: {
              db_row_id: currentJobId,
              youtube_title: editTitle,
              youtube_description: editDesc,
              youtube_keywords: editTags,
              videoUrl: video.videoUrl
            }
          })
        });

        const result = await res.json();
        if (!res.ok || !result.success) {
          throw new Error(result.error || `Webhook responded with status ${result.status}`);
        }

        setPublishProgress(80);
        onAddLog("YOUTUBE-API", "INFO", "Webhook triggered successfully. Video is publishing.");
        
        setPublishProgress(100);
        setPublishState("success");
        onAddLog("YOUTUBE-API", "SUCCESS", `🎉 Video successfully SUBMITTED for publishing! Job ID: ${currentJobId}`);
      } else {
        throw new Error("No active Cloud Job ID was found to publish.");
      }
    } catch (error: any) {
      setPublishState("idle");
      setPublishProgress(0);
      const msg = error.message || error;
      onAddLog("YOUTUBE-API", "ERROR", `Publishing failed: ${msg}`);
      alert(`Publishing failed: ${msg}`);
    }
  };

  const formatTime = (timeInSeconds: number) => {
    const mins = Math.floor(timeInSeconds / 60);
    const secs = Math.floor(timeInSeconds % 60);
    return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
  };

  const handleRefetch = async () => {
    if (!onRefetch || isRefetching) return;
    setIsRefetching(true);
    onAddLog("QC-DECK", "INFO", "Refetching latest video from database...");
    try {
      await onRefetch();
    } finally {
      setIsRefetching(false);
    }
  };

  if (!video) {
    return (
      <div className="card-flat rounded-2xl p-10 flex flex-col items-center justify-center text-center h-full min-h-[350px]">
        <div className="relative w-16 h-16 mb-4 flex items-center justify-center rounded-2xl bg-brand-purple-bg border border-brand-purple-border">
          <Youtube className="w-8 h-8 opacity-50 text-brand-purple" />
        </div>
        <h3 className="text-sm font-bold uppercase tracking-wider text-text-primary">The Review Deck</h3>
        <p className="text-xs text-text-muted mt-1 max-w-[280px]">
          No active video rendered. Trigger the spark pipeline from the Launchpad to render your final MP4 here.
        </p>
        {onRefetch && (
          <button
            onClick={handleRefetch}
            disabled={isRefetching}
            className="mt-4 px-4 py-2 rounded-xl text-xs font-bold flex items-center space-x-1.5 bg-brand-purple-bg text-brand-purple hover:bg-brand-purple hover:text-white border border-brand-purple-border transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefetching ? "animate-spin" : ""}`} />
            <span>{isRefetching ? "Fetching..." : "Fetch Latest Video"}</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-space-800/50 flex-shrink-0">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-brand-purple-bg flex items-center justify-center border border-brand-purple-border">
            <Youtube className="w-5 h-5 text-brand-purple" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-text-primary tracking-tight">The Review Deck</h2>
            <p className="text-xs text-text-muted">Quality control & direct API publisher</p>
          </div>
        </div>

        <div className="text-[10px] font-mono text-text-muted flex items-center space-x-2.5">
          {currentJobId && (
            <span className="bg-brand-purple-bg text-brand-purple border border-brand-purple-border px-2.5 py-0.5 rounded-md font-bold tracking-wider">
              ID: {currentJobId}
            </span>
          )}
          <span>RENDERED: {video.duration}</span>
          {onRefetch && (
            <button
              onClick={handleRefetch}
              disabled={isRefetching}
              title="Refetch latest video from database"
              className="p-1.5 rounded-lg bg-brand-purple-bg hover:bg-brand-purple hover:text-white text-brand-purple border border-brand-purple-border transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefetching ? "animate-spin" : ""}`} />
            </button>
          )}
        </div>
      </div>

      {/* Grid Player Area */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start flex-grow">
        
        {/* Left Side: Video Player Column */}
        <div className="lg:col-span-5 flex flex-col items-center justify-center w-full select-none">
          {/* Professional Video Player Container */}
          <div className="relative w-full max-w-[360px] sm:max-w-[380px] rounded-2xl bg-black border border-space-700/80 shadow-xl overflow-hidden aspect-[9/16] max-h-[640px] mx-auto flex items-center justify-center hover:border-space-600 transition-all duration-300">
            
            <video
              key={video.videoUrl}
              ref={videoRef}
              src={video.videoUrl}
              onTimeUpdate={handleTimeUpdate}
              onLoadedMetadata={handleLoadedMetadata}
              onError={handleVideoError}
              onCanPlay={handleCanPlay}
              className="absolute inset-0 w-full h-full object-cover"
              onClick={handlePlayPause}
              loop
              playsInline
              preload="auto"
              crossOrigin="anonymous"
            />

            {/* Loading overlay */}
            {videoLoading && !videoError && (
              <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-black/90">
                <Loader2 className="w-8 h-8 text-brand-purple animate-spin mb-3" />
                <p className="text-[10px] font-mono text-gray-300 tracking-wider uppercase">Loading video...</p>
              </div>
            )}

            {/* Error overlay */}
            {videoError && (
              <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-black/95 p-6 text-center">
                <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 mb-3">
                  <Play className="w-6 h-6 text-red-400" />
                </div>
                <p className="text-xs font-bold text-white mb-1">VIDEO UNAVAILABLE</p>
                <p className="text-[10px] font-mono text-gray-400 max-w-[240px] leading-relaxed">
                  The video URL could not be loaded. It may still be rendering or the link has expired.
                </p>
                <p className="text-[9px] font-mono text-gray-500 mt-2 break-all max-w-[280px]">
                  {video.videoUrl || "No URL provided"}
                </p>
              </div>
            )}



            {/* Custom control hover elements */}
            <div 
              className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/30 opacity-0 hover:opacity-100 transition-opacity flex flex-col justify-end p-4 z-10 cursor-pointer"
              onClick={handlePlayPause}
            >
              


              {/* Central play button */}
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handlePlayPause();
                  }}
                  className="w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-white flex items-center justify-center transition-all shadow-lg backdrop-blur-sm cursor-pointer pointer-events-auto"
                >
                  {isPlaying ? <Pause className="w-5 h-5 fill-white" /> : <Play className="w-5 h-5 fill-white pl-0.5" />}
                </button>
              </div>

              {/* Progress and time bar */}
              <div className="space-y-2 relative z-20">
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
          <div className="flex bg-space-900 p-1 rounded-xl">
            <button
              onClick={() => setActiveTab("metadata")}
              className={`flex-1 py-2 rounded-lg text-xs font-semibold tracking-wide flex items-center justify-center space-x-2 transition-all cursor-pointer ${
                activeTab === "metadata"
                  ? "tab-active"
                  : "tab-inactive"
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>YouTube Metadata</span>
            </button>
            <button
              onClick={() => setActiveTab("script")}
              className={`flex-1 py-2 rounded-lg text-xs font-semibold tracking-wide flex items-center justify-center space-x-2 transition-all cursor-pointer ${
                activeTab === "script"
                  ? "tab-active"
                  : "tab-inactive"
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Voiceover Script</span>
            </button>
          </div>

          {/* Dynamic Tab Body */}
          <div className="flex-grow space-y-4 p-4 rounded-xl card-flat">
            {activeTab === "metadata" ? (
              <div className="space-y-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-semibold text-text-muted uppercase tracking-wider block">Video title (H1)</label>
                  <input
                    type="text"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="input-field text-xs font-semibold"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-semibold text-text-muted uppercase tracking-wider block">Video Description</label>
                  <textarea
                    value={editDesc}
                    onChange={(e) => setEditDesc(e.target.value)}
                    rows={4}
                    className="input-field text-xs resize-none"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-[10px] font-semibold text-text-muted uppercase tracking-wider block">Voiceover Timeline Script</label>
                  <span className="text-[9px] font-semibold text-brand-purple">Gemini Structured</span>
                </div>
                <textarea
                  value={editScript}
                  onChange={(e) => setEditScript(e.target.value)}
                  rows={8}
                  className="input-field text-xs leading-relaxed font-mono resize-none"
                />
                <p className="text-[9px] text-text-muted">
                  * Note: Modifying script text requires clicking Save and triggering a voice re-synthesis run.
                </p>
              </div>
            )}

            {/* Save metadata button */}
            <button
              onClick={handleSaveMetadata}
              disabled={isSaving}
              className={`w-full py-3 rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 transition-all cursor-pointer ${
                isSaving 
                  ? "bg-space-900 text-text-muted cursor-not-allowed"
                  : "bg-brand-purple-bg text-brand-purple hover:bg-brand-purple hover:text-white border border-brand-purple-border"
              }`}
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Saving to Cloud...</span>
                </>
              ) : (
                <>
                  <Save className="w-3.5 h-3.5" />
                  <span>Commit QA Adjustments</span>
                </>
              )}
            </button>
          </div>

          {/* Publishing and Action block */}
          {/* Publish Actions */}
          <div className="border-t border-space-800/50 pt-4 space-y-3.5">
            {publishState === "idle" && (
              <div className="space-y-3">
                <button
                  onClick={handlePublish}
                  className="w-full py-3 bg-brand-purple text-white rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 transition-all shadow-md shadow-brand-purple/15 hover:bg-brand-purple/90 cursor-pointer"
                >
                  <Youtube className="w-4 h-4" />
                  <span>Approve & Publish</span>
                </button>
              </div>
            )}

            {publishState !== "idle" && publishState !== "success" && (
              <div className="card-flat p-4 space-y-3 animate-pulse">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-text-muted flex items-center space-x-2">
                    <Loader2 className="w-3.5 h-3.5 text-brand-purple animate-spin" />
                    <span>
                      {publishState === "uploading" ? "Broadcasting MP4 chunk stream..." : "Injecting metadata parameters..."}
                    </span>
                  </span>
                  <span className="text-brand-purple font-bold">{publishProgress}%</span>
                </div>
                <div className="w-full h-1.5 bg-space-900 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-brand-purple rounded-full transition-all"
                    style={{ width: `${publishProgress}%` }}
                  />
                </div>
              </div>
            )}

            {publishState === "success" && (
              <div className="bg-green-50 border border-green-200 rounded-xl p-4 text-left flex items-start space-x-3.5">
                <CheckCircle2 className="w-5 h-5 text-green-600 shrink-0 mt-0.5" />
                <div className="space-y-1 text-[11px]">
                  <h4 className="text-xs font-bold text-text-primary">Live on YouTube!</h4>
                  <p className="text-text-muted">Your video has been submitted for publishing.</p>
                  <div className="flex items-center space-x-3 mt-2">
                    <a
                      href="https://youtube.com"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1 rounded-lg bg-green-100 hover:bg-green-200 text-green-700 font-bold transition-all text-[10px]"
                    >
                      View Video
                    </a>
                    <button
                      onClick={() => setPublishState("idle")}
                      className="text-text-muted hover:text-text-primary font-bold text-[10px] cursor-pointer"
                    >
                      Dismiss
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
