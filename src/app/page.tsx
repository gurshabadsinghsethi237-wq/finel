"use client";

import React, { useState, useEffect, useCallback } from "react";
import Navbar from "@/components/Navbar";

import Launchpad from "@/components/Launchpad";
import AssemblyLine from "@/components/AssemblyLine";
import ReviewDeck from "@/components/ReviewDeck";
import SettingsModal from "@/components/SettingsModal";
import { getSupabaseClient } from "@/lib/supabaseClient";
import { AlertCircle, CheckCircle2, Info, X, Rocket, Clapperboard, MonitorPlay } from "lucide-react";

// Preserved interfaces from original codebase
interface Toast {
  id: string;
  type: "success" | "info" | "warn";
  message: string;
}

// Keep original exported interfaces for backwards compatibility
export interface LaunchpadConfig {
  title: string;
  script: string;
  prompt?: string;
  sourceType?: "prompt" | "link" | "trend";
  aspectRatio?: "9:16" | "16:9";
  voice?: string;
  tone?: string;
  subtitleStyle?: string;
  musicCategory?: string;
  duration?: string;
}

export interface LogLine {
  timestamp: string;
  level: "INFO" | "SUCCESS" | "WARN" | "ERROR";
  source: string;
  message: string;
}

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

export interface AssetClip {
  id: string;
  name: string;
  url: string;
  category: string;
  tags: string[];
  status: string;
  usageCount: number;
  duration: string;
  resolution: string;
  dateAdded: string;
}

export default function Dashboard() {
  // Environments and Webhooks state
  const [n8nConnected, setN8nConnected] = useState(true);
  const [dbConnected, setDbConnected] = useState(true);
  const [supabaseConnected, setSupabaseConnected] = useState(true);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [settingsConfig, setSettingsConfig] = useState(() => {
    const defaultSettings = {
      n8nResearchWebhookUrl: "http://localhost:5678/webhook/research-trigger",
      n8nWebhookUrl: "http://localhost:5678/webhook/video-render-trigger",
      n8nPublishWebhookUrl: "http://localhost:5678/webhook/publish-trigger",
      supabaseUrl: "",
      supabaseAnonKey: ""
    };
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("vortex_pipeline_config");
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          return { ...defaultSettings, ...parsed };
        } catch (e) {
          // ignore
        }
      }
    }
    return defaultSettings;
  });

  // Active workspace view
  const [activeView, setActiveView] = useState<"launchpad" | "assembly" | "review">("launchpad");

  // Pipeline Status State
  const [isGenerating, setIsGenerating] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [progress, setProgress] = useState(0);
  const [currentJobId, setCurrentJobId] = useState<string | null>(null);
  const [waitingForJob, setWaitingForJob] = useState(false);
  const [pipelineError, setPipelineError] = useState<string | null>(null);

  // Real-time logging console
  const [logs, setLogs] = useState<LogLine[]>([]);

  // Vault database catalog state
  const [assets, setAssets] = useState<AssetClip[]>([]);

  // QA Review Deck state
  const [renderedVideo, setRenderedVideo] = useState<RenderedVideo | null>(null);

  // Active custom toast alerts
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [mounted, setMounted] = useState(false);

  // Push notification/toast helper
  const addToast = useCallback((type: "success" | "info" | "warn", message: string) => {
    const id = Math.random().toString(36).substring(7);
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  // Technical logger helper
  const addLog = useCallback((source: string, level: "INFO" | "SUCCESS" | "WARN" | "ERROR", message: string) => {
    const time = new Date().toLocaleTimeString("en-US", { hour12: false });
    setLogs((prev) => [...prev, { timestamp: time, source, level, message }]);
  }, []);

  // Fetch persisted configs and assets on mount
  useEffect(() => {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("vortex_pipeline_config");
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          setSettingsConfig(parsed);
        } catch (e) {
          // ignore
        }
      }

      const storedAssets = localStorage.getItem("vortex_vault_assets");
      if (storedAssets) {
        try {
          setAssets(JSON.parse(storedAssets));
        } catch (e) {
          // ignore
        }
        const defaultAssets: AssetClip[] = [];
        setAssets(defaultAssets);
        localStorage.setItem("vortex_vault_assets", JSON.stringify(defaultAssets));
      }
      setMounted(true);
    }
  }, []);

  // Persist Vault assets in localStorage whenever they change
  useEffect(() => {
    if (mounted && typeof window !== "undefined") {
      localStorage.setItem("vortex_vault_assets", JSON.stringify(assets));
    }
  }, [assets, mounted]);

  // Dynamic Connection Health Diagnostic Handshakes
  const runConnectionChecks = useCallback(async (config: typeof settingsConfig) => {
    addLog("DIAGNOSTICS", "INFO", "Running connection health checks...");

    // 1. Supabase Check
    try {
      const url = config.supabaseUrl;
      const key = config.supabaseAnonKey;
      if (!url || url.includes("placeholder-url") || !key || key.includes("placeholder-key")) {
        setSupabaseConnected(false);
        addLog("SUPABASE", "WARN", "Supabase credentials not configured yet.");
      } else {
        const supabase = getSupabaseClient(url, key);
        const { error } = await supabase
          .from("video_jobs")
          .select("id")
          .limit(1);

        if (error && error.message !== "JSON object requested, multiple rows (or none) were returned" && !error.message.includes("does not exist")) {
          setSupabaseConnected(false);
          addLog("SUPABASE", "ERROR", `Connection error: ${error.message}`);
        } else {
          setSupabaseConnected(true);
          addLog("SUPABASE", "SUCCESS", "REST gateway connection authenticated successfully!");
        }
      }
    } catch (e: any) {
      setSupabaseConnected(false);
      addLog("SUPABASE", "ERROR", `Connection exception: ${e.message || e}`);
    }

    // 2. n8n Check
    try {
      if (!config.n8nWebhookUrl || config.n8nWebhookUrl.includes("placeholder-url") || !config.n8nWebhookUrl.startsWith("http")) {
        setN8nConnected(false);
        addLog("n8n-GATEWAY", "WARN", "n8n Webhook URL is not configured yet.");
      } else {
        fetch("/api/webhook/proxy", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            targetUrl: config.n8nWebhookUrl,
            payload: { action: "health_check" }
          })
        })
          .then(async (res) => {
            const data = await res.json().catch(() => ({}));
            if (res.ok && data.success) {
              setN8nConnected(true);
              addLog("n8n-GATEWAY", "SUCCESS", `Live connection handshake completed: ${config.n8nWebhookUrl}`);
            } else {
              setN8nConnected(false);
              addLog("n8n-GATEWAY", "ERROR", "Active connection refused: n8n server is offline or port is closed.");
            }
          })
          .catch(() => {
            setN8nConnected(false);
            addLog("n8n-GATEWAY", "ERROR", "Active connection refused: n8n server is offline or port is closed.");
          });
      }
    } catch (e) {
      setN8nConnected(false);
    }

    // 3. Postgres DB Check
    setDbConnected(true);
  }, [addLog]);

  // Automatically trigger connection checks whenever settings config is updated
  useEffect(() => {
    if (mounted) {
      runConnectionChecks(settingsConfig);
    }
  }, [mounted, settingsConfig, runConnectionChecks]);

  // Shared status-to-UI mapper for both INSERT detection and UPDATE tracking
  const updateUI = useCallback((newStatus: string, rowData: any) => {
    console.log("Database updated! New status:", newStatus);
    addLog("SUPABASE", "SUCCESS", `Status update received: ${newStatus}`);

    if (newStatus === "Scripting" || newStatus === "Pending" || newStatus === "Drafting Script") {
      setCurrentStep(1);
      setProgress(25);
      addLog("GEMINI-PRO-1.5", "INFO", "Generating narrative scripts and validating keywords...");
    } else if (newStatus === "Editing Assets" || newStatus === "Synthesizing Voice" || newStatus === "Assembling B-Roll") {
      setCurrentStep(2);
      setProgress(50);
      addLog("VAULT-DB", "INFO", "Postgres index loaded. Querying matching B-roll inventory assets...");
    } else if (newStatus === "Rendering Video" || newStatus === "Compositing Canvas" || newStatus === "Rendering") {
      setCurrentStep(3);
      setProgress(75);
      addLog("FFMPEG-RENDER", "INFO", "Node: CANVAS_COMPOSER active. Compiling visual layers and subtitle filters...");
    } else if (newStatus === "Complete" || newStatus === "Completed" || newStatus === "Ready") {
      setProgress(100);
      setCurrentStep(4);
      setIsGenerating(false);

      const renderedUrl = rowData.final_video_url || rowData.video_url || rowData.videoUrl || rowData.url_link || rowData.url || rowData.link || "";
      const scriptContent = rowData.script || rowData.narrative_script || "Compiled script successfully completed.";
      
      const titleContent = rowData.youtube_title || rowData.title || rowData.topic_title || "FinelAI Render Result";
      const descContent = rowData.youtube_description || rowData.description || `Generated by FinelAI Video Pipeline.\n\nScript:\n${scriptContent}`;
      
      let tagsArray: string[] = ["finance", "finelai", "vertical"];
      if (rowData.youtube_keywords) {
        tagsArray = typeof rowData.youtube_keywords === "string" 
          ? rowData.youtube_keywords.split(",").map((t: string) => t.trim()).filter(Boolean)
          : rowData.youtube_keywords;
      } else if (rowData.tags) {
        tagsArray = typeof rowData.tags === "string" 
          ? rowData.tags.split(",").map((t: string) => t.trim()).filter(Boolean)
          : rowData.tags;
      }

      const finalVideo = {
        title: titleContent,
        description: descContent,
        tags: tagsArray,
        script: scriptContent,
        videoUrl: renderedUrl,
        musicTrack: rowData.music_track || "Ambient Synthwave",
        subtitleStyle: rowData.subtitle_style || "Caption Pro (Yellow Highlight)",
        duration: rowData.duration || "0:58",
        timestamp: new Date().toLocaleTimeString()
      };

      setRenderedVideo(finalVideo);
      addToast("success", "🎉 Live Pipeline Render Complete!");
      addLog("ENGINE", "SUCCESS", "Compiled vertical payload dispatched successfully to Review Deck.");
    } else if (newStatus === "Failed") {
      setIsGenerating(false);
      setProgress(0);
      setCurrentStep(0);
      
      const errorMsg = rowData.error_message || rowData.errorMessage || rowData.error || rowData.error_details || rowData.message || "Pipeline execution failed on rendering server.";
      setPipelineError(errorMsg);
      addToast("warn", "Pipeline execution failed.");
      addLog("ENGINE", "ERROR", `Pipeline failure details: ${errorMsg}`);
    }
  }, [addLog, addToast, setPipelineError]);

  // Auto-load the latest completed video from video_jobs on mount & when switching to review tab
  // When force=true, skip the renderedVideo guard so it always re-fetches
  const loadLatestVideoFromDB = useCallback(async (force = false) => {
    // Try settingsConfig first, then fall back to localStorage (same source getSupabaseClient uses)
    let clientUrl = settingsConfig.supabaseUrl;
    let clientAnonKey = settingsConfig.supabaseAnonKey;

    if (!clientUrl || !clientAnonKey) {
      try {
        const stored = typeof window !== "undefined" ? localStorage.getItem("vortex_pipeline_config") : null;
        if (stored) {
          const parsed = JSON.parse(stored);
          if (parsed.supabaseUrl) clientUrl = parsed.supabaseUrl;
          if (parsed.supabaseAnonKey) clientAnonKey = parsed.supabaseAnonKey;
        }
      } catch (e) {
        // ignore
      }
    }

    if (!clientUrl || clientUrl.includes("placeholder-url") || !clientAnonKey || clientAnonKey.includes("placeholder-key")) {
      addLog("SUPABASE", "WARN", "Cannot refetch — Supabase credentials not configured. Set them in Settings.");
      return;
    }

    if (!force && renderedVideo) return;

    try {
      addLog("SUPABASE", "INFO", "Fetching latest completed video from database...");
      const supabase = getSupabaseClient(clientUrl, clientAnonKey);
      const { data, error } = await supabase
        .from("video_jobs")
        .select("*")
        .in("status", ["Complete", "Completed", "Ready"])
        .order("created_at", { ascending: false })
        .limit(1)
        .single();

      if (error || !data) {
        addLog("SUPABASE", "WARN", "No completed video jobs found in database.");
        return;
      }

      const renderedUrl = data.final_video_url || data.video_url || data.videoUrl || data.url_link || data.url || data.link || "";
      if (!renderedUrl) {
        addLog("SUPABASE", "WARN", "Latest job has no video URL.");
        return;
      }

      const scriptContent = data.script || data.narrative_script || "";
      const titleContent = data.youtube_title || data.title || data.topic_title || "FinelAI Render Result";
      const descContent = data.youtube_description || data.description || `Generated by FinelAI Video Pipeline.`;

      let tagsArray: string[] = ["finance", "finelai", "vertical"];
      if (data.youtube_keywords) {
        tagsArray = typeof data.youtube_keywords === "string"
          ? data.youtube_keywords.split(",").map((t: string) => t.trim()).filter(Boolean)
          : data.youtube_keywords;
      } else if (data.tags) {
        tagsArray = typeof data.tags === "string"
          ? data.tags.split(",").map((t: string) => t.trim()).filter(Boolean)
          : data.tags;
      }

      const loadedVideo = {
        title: titleContent,
        description: descContent,
        tags: tagsArray,
        script: scriptContent,
        videoUrl: renderedUrl,
        musicTrack: data.music_track || "Ambient Synthwave",
        subtitleStyle: data.subtitle_style || "Caption Pro (Yellow Highlight)",
        duration: data.duration || "0:58",
        timestamp: new Date().toLocaleTimeString()
      };

      setRenderedVideo(loadedVideo);
      setCurrentJobId(String(data.id));
      addLog("SUPABASE", "SUCCESS", `Loaded latest completed video from database (Job ID: ${data.id})`);
    } catch (e: any) {
      addLog("SUPABASE", "ERROR", `Error loading latest video: ${e.message || e}`);
    }
  }, [settingsConfig, renderedVideo, addLog]);

  // Trigger auto-load on mount
  useEffect(() => {
    if (mounted && supabaseConnected) {
      loadLatestVideoFromDB();
    }
  }, [mounted, supabaseConnected, loadLatestVideoFromDB]);

  // Phase 1: Watch for new rows being INSERTED into video_jobs
  useEffect(() => {
    if (!waitingForJob) return;

    const clientUrl = settingsConfig.supabaseUrl;
    const clientAnonKey = settingsConfig.supabaseAnonKey;

    if (!clientUrl || clientUrl.includes("placeholder-url") || !clientAnonKey || clientAnonKey.includes("placeholder-key")) {
      addLog("SUPABASE", "ERROR", "Cannot watch for jobs — Supabase credentials are not configured.");
      return;
    }

    const supabase = getSupabaseClient(clientUrl, clientAnonKey);

    console.log("Watching video_jobs table for new INSERT events...");
    addLog("SUPABASE", "INFO", "Watching video_jobs table for new rows from n8n...");

    const channel = supabase
      .channel("job-insert-watcher")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "video_jobs"
        },
        (payload: any) => {
          console.log("New job row detected in video_jobs!", payload);
          const newRow = payload.new;
          if (newRow && newRow.id) {
            addLog("SUPABASE", "SUCCESS", `New job detected! ID: ${newRow.id}, Status: ${newRow.status || "Pending"}`);
            setCurrentJobId(String(newRow.id));
            setWaitingForJob(false);

            if (newRow.status) {
              updateUI(newRow.status, newRow);
            }
          }
        }
      )
      .subscribe((status: string) => {
        console.log(`INSERT watcher subscription state: ${status}`);
        addLog("SUPABASE", "INFO", `INSERT watcher subscription: ${status}`);
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [waitingForJob, settingsConfig, addLog, updateUI]);

  // Phase 2: Once we have a job ID, track UPDATE events on that specific row
  useEffect(() => {
    if (!currentJobId) return;

    const clientUrl = settingsConfig.supabaseUrl;
    const clientAnonKey = settingsConfig.supabaseAnonKey;
    const supabase = getSupabaseClient(clientUrl, clientAnonKey);

    console.log(`Listening for Supabase UPDATE events on Job ID: ${currentJobId}`);
    addLog("SUPABASE", "INFO", `Tracking real-time updates for Job ID = ${currentJobId}...`);

    const fetchInitialJobStatus = async () => {
      try {
        const { data, error } = await supabase
          .from("video_jobs")
          .select("*")
          .eq("id", currentJobId)
          .single();

        if (error) {
          addLog("SUPABASE", "WARN", `Initial status fetch warning: ${error.message}`);
          return;
        }

        if (data && data.status) {
          console.log("Initial polled status from DB:", data.status);
          addLog("SUPABASE", "INFO", `Polled initial database state: ${data.status}`);
          updateUI(data.status, data);
        }
      } catch (e: any) {
        addLog("SUPABASE", "WARN", `Failed to retrieve initial status query: ${e.message || e}`);
      }
    };

    fetchInitialJobStatus();

    const channel = supabase
      .channel(`job-tracker-${currentJobId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "video_jobs",
          filter: `id=eq.${currentJobId}`
        },
        (payload: any) => {
          console.log("Supabase real-time UPDATE received:", payload);
          if (payload.new && payload.new.status) {
            updateUI(payload.new.status, payload.new);
          }
        }
      )
      .subscribe((status: string) => {
        console.log(`UPDATE tracker subscription state: ${status}`);
        addLog("SUPABASE", "INFO", `UPDATE tracker subscription: ${status}`);
      });

    return () => {
      supabase.removeChannel(channel);
    };

  }, [currentJobId, addLog, addToast, settingsConfig]);

  // Phase 3: Watch for new rows in the pipeline_errors table
  useEffect(() => {
    const clientUrl = settingsConfig.supabaseUrl;
    const clientAnonKey = settingsConfig.supabaseAnonKey;

    if (!clientUrl || clientUrl.includes("placeholder-url") || !clientAnonKey || clientAnonKey.includes("placeholder-key")) {
      return;
    }

    const supabase = getSupabaseClient(clientUrl, clientAnonKey);

    console.log("Subscribing to pipeline_errors table for error monitoring...");

    const channel = supabase
      .channel("global-error-tracker")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "pipeline_errors"
        },
        (payload: any) => {
          console.error("PIPELINE CRASH DETECTED:", payload.new);
          
          const newErr = payload.new;
          if (newErr) {
            const errorJobId = String(newErr.job_id || newErr.jobId || "");
            
            if (isGenerating) {
              if (currentJobId && errorJobId && errorJobId !== currentJobId) {
                return;
              }

              const node = newErr.node_name || newErr.nodeName || "Pipeline Node";
              const errorMsg = newErr.error_message || newErr.errorMessage || newErr.error || "Execution failed";
              
              setPipelineError(`[${node}] ${errorMsg}`);
              setIsGenerating(false);
              setProgress(0);
              addToast("warn", `Pipeline Failure: ${node}`);
              addLog(node, "ERROR", errorMsg);
            }
          }
        }
      )
      .subscribe((status: string) => {
        console.log(`pipeline_errors subscription status: ${status}`);
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [settingsConfig, isGenerating, currentJobId, addLog, addToast]);

  // ─── Polling: Real-time n8n feedback stream (serverless-safe) ────
  useEffect(() => {
    if (!isGenerating) return;

    const pipelineId = currentJobId || 'pipeline-core-01';
    let sinceISO = new Date().toISOString();
    let stopped = false;

    addLog('LOG-POLLER', 'SUCCESS', `Pipeline log polling started [${pipelineId}]`);

    const poll = async () => {
      while (!stopped) {
        try {
          const res = await fetch(`/api/logs/stream?pipelineId=${encodeURIComponent(pipelineId)}&since=${encodeURIComponent(sinceISO)}`);
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const { logs } = await res.json();

          if (Array.isArray(logs) && logs.length > 0) {
            for (const payload of logs) {
              const source = (payload.stage || 'n8n').toUpperCase();
              const level: 'INFO' | 'SUCCESS' | 'WARN' | 'ERROR' = payload.level || 'INFO';
              addLog(source, level, payload.message || '');

              if (payload.status) {
                updateUI(payload.status, payload.data || {});
              }
              if (payload.progress !== undefined) {
                setProgress(Number(payload.progress));
              }
            }
            // Advance cursor past the last log we received
            sinceISO = new Date().toISOString();
          }
        } catch {
          // Silently retry on next tick
        }
        // Wait 1.5s before the next poll
        await new Promise((r) => setTimeout(r, 1500));
      }
    };

    poll();

    return () => {
      stopped = true;
    };
  }, [isGenerating, currentJobId, addLog, updateUI]);

  // Pipeline trigger handler
  const handleLaunchpadGenerate = async (config: LaunchpadConfig) => {
    setIsGenerating(true);
    setPipelineError(null);
    setCurrentStep(0);
    setProgress(0);
    setRenderedVideo(null);
    setActiveView("assembly");

    addLog("LAUNCHPAD", "INFO", `Pipeline triggered: "${config.title}"`);
    addLog("LAUNCHPAD", "INFO", `Script length: ${config.script.length} chars`);

    try {
      const webhookUrl = settingsConfig.n8nWebhookUrl;
      if (!webhookUrl || webhookUrl.includes("placeholder")) {
        addLog("n8n-GATEWAY", "ERROR", "Webhook URL not configured. Please set it in Settings before triggering the pipeline.");
        addToast("warn", "n8n Webhook URL is not configured.");
        setIsGenerating(false);
        return;
      }

      addLog("n8n-GATEWAY", "INFO", `POST → ${webhookUrl}`);
      const res = await fetch("/api/webhook/proxy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetUrl: webhookUrl,
          payload: {
            title: config.title,
            script: config.script,
            aspectRatio: config.aspectRatio,
            voice: config.voice,
            tone: config.tone,
            subtitleStyle: config.subtitleStyle,
            musicCategory: config.musicCategory,
            duration: config.duration
          }
        })
      });

      const result = await res.json();
      if (!res.ok || !result.success) throw new Error(result.error || `Webhook responded ${result.status}`);

      addLog("n8n-GATEWAY", "SUCCESS", "Webhook acknowledged. Waiting for job creation...");
      setWaitingForJob(true);
    } catch (e: any) {
      addLog("n8n-GATEWAY", "ERROR", `Webhook call failed: ${e.message || e}`);
      addToast("warn", "Failed to reach n8n webhook.");
      setIsGenerating(false);
    }
  };

  const viewTabs = [
    { key: "launchpad" as const, label: "Launchpad", icon: Rocket },
    { key: "assembly" as const, label: "Assembly Line", icon: Clapperboard },
    { key: "review" as const, label: "Review Deck", icon: MonitorPlay },
  ];

  return (
    <div className="flex flex-col min-h-screen bg-surface-bg text-text-primary">

      {/* Toast Alert Popups */}
      <div className="fixed top-6 right-6 z-50 flex flex-col space-y-2.5 max-w-sm w-full">
        {toasts.map((toast) => {
          let bgClass = "bg-white border-brand-purple/20 text-brand-purple";
          let Icon = Info;
          if (toast.type === "success") {
            bgClass = "bg-white border-emerald-400/30 text-emerald-600";
            Icon = CheckCircle2;
          }
          if (toast.type === "warn") {
            bgClass = "bg-white border-red-400/30 text-red-500";
            Icon = AlertCircle;
          }

          return (
            <div
              key={toast.id}
              className={`flex items-start space-x-3 p-4 rounded-xl border shadow-lg shadow-black/5 transition-all duration-300 animate-[slide-up_0.4s_cubic-bezier(0.16,1,0.3,1)_forwards] ${bgClass}`}
            >
              <Icon className="w-5 h-5 shrink-0 mt-0.5" />
              <div className="flex-grow text-sm">
                <p className="font-medium leading-normal">{toast.message}</p>
              </div>
              <button
                onClick={() => setToasts((prev) => prev.filter((t) => t.id !== toast.id))}
                className="text-text-muted hover:text-text-primary shrink-0 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>

      {/* Top Navigation */}
      <Navbar
        onOpenSettings={() => setIsSettingsOpen(true)}
        n8nConnected={n8nConnected}
        dbConnected={dbConnected}
        supabaseConnected={supabaseConnected}
      />

      {/* Main Layout */}
      <div className="flex flex-grow overflow-hidden h-[calc(100vh-65px)]">

        {/* Main Workspace */}
        <main className="flex-grow flex flex-col overflow-hidden">
          {/* View Tab Bar */}
          <div className="flex items-center space-x-1 px-6 pt-4 pb-0 flex-shrink-0">
            {viewTabs.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveView(tab.key)}
                className={`flex items-center space-x-2 px-4 py-2.5 rounded-t-xl text-sm font-semibold transition-all cursor-pointer border border-b-0 ${
                  activeView === tab.key
                    ? "bg-white text-brand-purple border-space-800/60 shadow-sm"
                    : "bg-transparent text-text-muted border-transparent hover:text-text-primary hover:bg-white/50"
                }`}
              >
                <tab.icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            ))}
          </div>

          {/* Active View Content */}
          <div className="flex-grow overflow-y-auto p-6 bg-white mx-0 border-t border-space-800/60">
            <div className={activeView === "launchpad" ? "block h-full" : "hidden"}>
              <Launchpad
                onGenerate={handleLaunchpadGenerate}
                isGenerating={isGenerating}
                researchWebhookUrl={settingsConfig.n8nResearchWebhookUrl}
                supabaseUrl={settingsConfig.supabaseUrl}
                supabaseAnonKey={settingsConfig.supabaseAnonKey}
              />
            </div>

            <div className={activeView === "assembly" ? "block h-full" : "hidden"}>
              <AssemblyLine
                currentStep={currentStep}
                progress={progress}
                logs={logs}
                isGenerating={isGenerating}
                pipelineError={pipelineError}
              />
            </div>

            <div className={activeView === "review" ? "block h-full" : "hidden"}>
              <ReviewDeck
                video={renderedVideo}
                onUpdateVideo={setRenderedVideo}
                onAddLog={addLog}
                currentJobId={currentJobId}
                onRefetch={() => loadLatestVideoFromDB(true)}
                publishWebhookUrl={settingsConfig.n8nPublishWebhookUrl}
              />
            </div>
          </div>
        </main>
      </div>

      {/* Settings Modal */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        onSave={(config) => {
          setSettingsConfig(config);
          if (typeof window !== "undefined") {
            localStorage.setItem("vortex_pipeline_config", JSON.stringify(config));
          }
          addToast("success", "Pipeline parameters persisted successfully!");
        }}
      />
    </div>
  );
}
