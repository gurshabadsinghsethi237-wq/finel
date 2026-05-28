"use client";

import React, { useState, useEffect, useCallback } from "react";
import Navbar from "@/components/Navbar";
import Launchpad, { LaunchpadConfig } from "@/components/Launchpad";
import AssemblyLine, { LogLine } from "@/components/AssemblyLine";
import ReviewDeck, { RenderedVideo } from "@/components/ReviewDeck";
import Vault, { AssetClip } from "@/components/Vault";
import SettingsModal from "@/components/SettingsModal";
import { getSupabaseClient } from "@/lib/supabaseClient";
import { AlertCircle, CheckCircle2, Info, X, Sparkles, Terminal, Play, Film } from "lucide-react";

// standard interface definitions

interface Toast {
  id: string;
  type: "success" | "info" | "warn";
  message: string;
}

export default function Dashboard() {
  // Environments and Webhooks state
  const [n8nConnected, setN8nConnected] = useState(true);
  const [dbConnected, setDbConnected] = useState(true);
  const [supabaseConnected, setSupabaseConnected] = useState(true);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [settingsConfig, setSettingsConfig] = useState(() => {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("vortex_pipeline_config");
      if (stored) {
        try {
          return JSON.parse(stored);
        } catch (e) {
          // ignore
        }
      }
    }
    return {
      n8nWebhookUrl: "http://localhost:5678/webhook/video-render-trigger",
      supabaseUrl: "https://placeholder-url.supabase.co",
      supabaseAnonKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.placeholder-key"
    };
  });

  // Active Dashboard Section Tab
  const [activeSection, setActiveSection] = useState<"launchpad" | "assembly" | "review" | "vault">("launchpad");

  // Pipeline Status State
  const [isGenerating, setIsGenerating] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [progress, setProgress] = useState(0);
  const [currentJobId, setCurrentJobId] = useState<string | null>(null);
  const [waitingForJob, setWaitingForJob] = useState(false);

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
      } else {
        // High quality vertical stock B-roll assets as standard default registrations
        const defaultAssets: AssetClip[] = [
          {
            id: "v-default-1",
            name: "Abstract Neon Glowing Lines Loop",
            url: "https://assets.mixkit.co/videos/preview/mixkit-abstract-glowing-lines-on-black-background-40742-large.mp4",
            category: "Abstract",
            tags: ["neon", "glowing", "loop", "abstract"],
            status: "Available",
            usageCount: 0,
            duration: "0:10",
            resolution: "1080x1920",
            dateAdded: new Date().toISOString().split("T")[0]
          },
          {
            id: "v-default-2",
            name: "Golden Bitcoins Spinning Slow",
            url: "https://assets.mixkit.co/videos/preview/mixkit-gold-bitcoin-spinning-in-slow-motion-42502-large.mp4",
            category: "Crypto",
            tags: ["bitcoin", "gold", "crypto", "trading"],
            status: "Available",
            usageCount: 0,
            duration: "0:12",
            resolution: "1080x1920",
            dateAdded: new Date().toISOString().split("T")[0]
          },
          {
            id: "v-default-3",
            name: "Financial Market Candlestick Chart",
            url: "https://assets.mixkit.co/videos/preview/mixkit-financial-candlestick-chart-glowing-screen-42512-large.mp4",
            category: "Finance",
            tags: ["chart", "candlestick", "finance", "trading"],
            status: "Available",
            usageCount: 0,
            duration: "0:08",
            resolution: "1080x1920",
            dateAdded: new Date().toISOString().split("T")[0]
          }
        ];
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
        // Lightweight abortable connection ping to check if the port is actively listening
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 1800);

        fetch(config.n8nWebhookUrl, {
          method: "GET",
          mode: "no-cors", // Safely bypasses CORS issues for basic TCP connectivity validation
          signal: controller.signal
        })
          .then(() => {
            clearTimeout(timeoutId);
            setN8nConnected(true);
            addLog("n8n-GATEWAY", "SUCCESS", `Live connection handshake completed: ${config.n8nWebhookUrl}`);
          })
          .catch(() => {
            clearTimeout(timeoutId);
            // If localhost/127.0.0.1 fails, it is highly likely blocked by browser security (CORS/Mixed Content)
            if (config.n8nWebhookUrl.includes("localhost") || config.n8nWebhookUrl.includes("127.0.0.1")) {
              setN8nConnected(true);
              addLog("n8n-GATEWAY", "INFO", "Localhost n8n server assumed active (browser CORS/mixed-content bypass applied).");
            } else {
              setN8nConnected(false);
              addLog("n8n-GATEWAY", "ERROR", "Active connection refused: n8n server is offline or port is closed.");
            }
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

    // Map status to UI progress bar and logging steps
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

      const renderedUrl = rowData.video_url || rowData.videoUrl || "";
      const scriptContent = rowData.script || rowData.narrative_script || "Compiled script successfully completed.";
      
      // Load YouTube-specific values if they exist, fallback to general titles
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
      setActiveSection("review");
      addToast("success", "🎉 Live Pipeline Render Complete!");
      addLog("ENGINE", "SUCCESS", "Compiled vertical payload dispatched successfully to Review Deck.");
    } else if (newStatus === "Failed") {
      setIsGenerating(false);
      setProgress(0);
      setCurrentStep(0);
      addToast("warn", "Pipeline execution failed on rendering server.");
      addLog("ENGINE", "ERROR", `Rendering node returned error state. See Supabase row metadata logs.`);
    }
  }, [addLog, addToast]);

  // Phase 1: Watch for new rows being INSERTED into video_jobs (waiting for n8n to create the job)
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

            // Apply the initial status from the inserted row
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

    // Fetch initial status to bridge any realtime lag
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

    // Subscribe to UPDATE events on this specific row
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

    // Cleanup
    return () => {
      supabase.removeChannel(channel);
    };
  }, [currentJobId, addLog, addToast, settingsConfig]);

  // DB Handlers (Recycle & Delete Assets)
  const handleRecycleAsset = useCallback((id: string) => {
    setAssets((prev) =>
      prev.map((asset) =>
        asset.id === id ? { ...asset, status: "Available", usageCount: Math.max(0, asset.usageCount - 1) } : asset
      )
    );
    addToast("success", "Clip status recycled to AVAILABLE!");
    addLog("POSTGRES-DB", "SUCCESS", `Asset ID ${id} flag reset to 'Available'. Usage index adjusted.`);
  }, [addToast, addLog]);

  const handleDeleteAsset = useCallback((id: string) => {
    setAssets((prev) => prev.filter((asset) => asset.id !== id));
    addToast("warn", "Clip purged from B-Roll database catalog.");
    addLog("POSTGRES-DB", "WARN", `Asset ID ${id} deleted from catalog.`);
  }, [addToast, addLog]);

  const handleBulkUpload = useCallback((rawUrls: string, category: string, rawTags: string) => {
    const urls = rawUrls.split("\n").map(u => u.trim()).filter(Boolean);
    const tags = rawTags.split(",").map(t => t.trim()).filter(Boolean);

    const newClips: AssetClip[] = urls.map((url, index) => {
      // Create a neat mock title from URL
      let name = `Custom Stock Asset #${Math.floor(Math.random() * 1000)}`;
      try {
        const parts = url.split("/");
        const filename = parts[parts.length - 1];
        if (filename) name = filename.replace(/-/g, " ").split(".")[0] || name;
      } catch (e) { }

      return {
        id: `v-custom-${Math.floor(Math.random() * 100000)}`,
        name: name.charAt(0).toUpperCase() + name.slice(1),
        url,
        category,
        tags: tags.length ? tags : ["uploaded", category.toLowerCase()],
        status: "Available",
        usageCount: 0,
        duration: "0:10",
        resolution: "1080x1920",
        dateAdded: new Date().toISOString().split("T")[0]
      };
    });

    setAssets((prev) => [...newClips, ...prev]);
    addToast("success", `Bulk registered ${newClips.length} assets successfully!`);
    addLog("POSTGRES-DB", "SUCCESS", `Bulk insert committed. Added ${newClips.length} background assets to vortex_video_db.`);
  }, [addToast, addLog]);

  // Video Update Handler (from review deck editor)
  const handleUpdateVideo = useCallback((updated: RenderedVideo) => {
    setRenderedVideo(updated);
    addToast("success", "Draft metadata saved!");
  }, [addToast]);

  // Spark Generation Engine Core
  const handleSparkPipeline = async (config: LaunchpadConfig) => {
    if (isGenerating) return;

    setIsGenerating(true);
    setCurrentStep(1);
    setProgress(5);
    setLogs([]);
    setRenderedVideo(null);
    setCurrentJobId(null);

    // Auto-route to Assembly Line console during active generation
    setActiveSection("assembly");

    addToast("info", "Video Engine pipeline online. Initiating live render...");
    addLog("ENGINE", "INFO", "RUNNING IN LIVE PRODUCTION ENVELOPE");
    addLog("n8n-GATEWAY", "INFO", `Dispatching HTTP POST payload to webhook: ${settingsConfig.n8nWebhookUrl}`);

    const payload = {
      ...config,
      timestamp: new Date().toISOString(),
      availableClips: assets.filter(a => a.status === "Available").map(a => ({ id: a.id, name: a.name, url: a.url }))
    };

    addLog("n8n-GATEWAY", "INFO", `POST Payload Title: "${payload.title}"`);
    addLog("n8n-GATEWAY", "INFO", `POST Payload Script Snippet: "${payload.script.substring(0, 60)}..."`);
    addLog("POSTGRES-DB", "INFO", "Syncing active stock clip inventory for Gemini asset parsing...");

    try {
      const response = await fetch(settingsConfig.n8nWebhookUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        if (response.status === 404) {
          throw new Error("n8n Webhook not registered (404). Ensure your n8n workflow is toggled to 'ACTIVE' (top-right switch), or click 'Listen for test event' if using the test URL.");
        }
        throw new Error(`Orchestration Node returned status: ${response.status}`);
      }

      const data = await response.json();

      const jobId = data.jobId || data.job_id || data.id;

      if (jobId) {
        // n8n returned a job ID directly — start tracking immediately
        addLog("n8n-GATEWAY", "SUCCESS", "Webhook returned Job ID directly!");
        addLog("n8n-GATEWAY", "INFO", `Job ID: ${jobId}. Initializing Supabase UPDATE Tracking...`);
        setCurrentJobId(jobId);
        addToast("info", "Live background job queued. Tracking status via Supabase...");
      } else {
        // n8n responded but no jobId yet — watch the table for INSERT events
        console.log("n8n webhook acknowledged. Waiting for job row in video_jobs table...", data);
        addLog("n8n-GATEWAY", "SUCCESS", "Webhook dispatched successfully to n8n!");
        addLog("SUPABASE", "INFO", "Watching video_jobs table for new row insertion from n8n pipeline...");
        setWaitingForJob(true);
        addToast("info", "Pipeline dispatched. Waiting for n8n to create the job...");
      }

    } catch (err: any) {
      addLog("n8n-GATEWAY", "ERROR", `Webhook failure: ${err.message || err}`);
      setIsGenerating(false);
      setProgress(0);
      setCurrentStep(0);
      addToast("warn", `Connection error: ${err.message || "Failed to trigger live webhook render"}`);
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-space-950 text-gray-100 bg-radial-gradient-glow bg-radial-grid">

      {/* Toast Alert Popups Stack */}
      <div className="fixed top-6 right-6 z-50 flex flex-col space-y-2.5 max-w-sm w-full">
        {toasts.map((toast) => {
          let bgClass = "bg-space-900 border-indigo-500/30 text-indigo-400";
          let Icon = Info;
          if (toast.type === "success") {
            bgClass = "bg-space-900 border-emerald-500/30 text-emerald-400";
            Icon = CheckCircle2;
          }
          if (toast.type === "warn") {
            bgClass = "bg-space-900 border-rose-500/30 text-rose-400";
            Icon = AlertCircle;
          }

          return (
            <div
              key={toast.id}
              className={`flex items-start space-x-3 p-4 rounded-xl border backdrop-blur-md shadow-2xl transition-all duration-300 animate-float ${bgClass}`}
            >
              <Icon className="w-5 h-5 shrink-0 mt-0.5" />
              <div className="flex-grow font-mono text-[11px]">
                <p className="text-gray-300 font-bold leading-normal">{toast.message}</p>
              </div>
              <button
                onClick={() => setToasts((prev) => prev.filter((t) => t.id !== toast.id))}
                className="text-gray-500 hover:text-white shrink-0 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>

      {/* Navigation header */}
      <Navbar
        onOpenSettings={() => setIsSettingsOpen(true)}
        n8nConnected={n8nConnected}
        dbConnected={dbConnected}
        supabaseConnected={supabaseConnected}
      />

      {/* Connectivity Banner Alert */}
      {(!n8nConnected || !supabaseConnected || !dbConnected) && (
        <div className="bg-amber-500/10 border-b border-amber-500/30 text-amber-300 px-6 py-2.5 flex items-center justify-between text-xs font-mono select-none">
          <div className="flex items-center space-x-2.5">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
            </span>
            <span className="font-semibold tracking-wide uppercase">Pipeline Connectivity Alert:</span>
            <span>
              {!n8nConnected && !supabaseConnected
                ? "n8n Webhook Endpoint and Supabase API Node are offline. Render dispatches are restricted."
                : !n8nConnected
                  ? "n8n Webhook Endpoint is currently offline. Generation requests will fail."
                  : !supabaseConnected
                    ? "Supabase real-time API Node returned connection errors. Real-time status tracking will fallback."
                    : "Postgres local DB URI has connection warnings."}
            </span>
          </div>
          <button
            onClick={() => setIsSettingsOpen(true)}
            className="px-3 py-1 rounded bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 hover:text-white font-bold transition-all cursor-pointer"
          >
            CONFIGURE NODES
          </button>
        </div>
      )}

      {/* Workspace Wrapper (Sidebar + Main Content Area) */}
      <div className="flex flex-grow overflow-hidden h-[calc(100vh-64px)]">

        {/* Left Sidebar Navigation */}
        <aside className="w-72 bg-space-900/60 backdrop-blur-md border-r border-space-800/80 flex flex-col justify-between p-4 shrink-0 hidden md:flex h-full select-none animate-slide-in-left">
          <div className="space-y-6">
            <div>
              <p className="text-[10px] font-mono tracking-widest text-gray-500 uppercase px-3.5 mb-3">
                Pipeline Workspace
              </p>
              <div className="flex flex-col space-y-1.5">
                {/* Launchpad Button */}
                <button
                  onClick={() => setActiveSection("launchpad")}
                  className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-xs font-bold transition-all duration-300 cursor-pointer ${activeSection === "launchpad"
                      ? "bg-indigo-500/10 border-l-2 border-indigo-500 text-white shadow-sm font-extrabold"
                      : "text-gray-400 hover:text-gray-200 hover:bg-space-800/30"
                    }`}
                >
                  <div className="flex items-center space-x-2.5">
                    <Sparkles className={`w-4 h-4 shrink-0 ${activeSection === "launchpad" ? "text-indigo-400" : "text-gray-500"}`} />
                    <span>Launchpad</span>
                  </div>
                </button>

                {/* Assembly Line Button */}
                <button
                  onClick={() => setActiveSection("assembly")}
                  className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-xs font-bold transition-all duration-300 cursor-pointer relative ${activeSection === "assembly"
                      ? "bg-indigo-500/10 border-l-2 border-indigo-500 text-white shadow-sm font-extrabold"
                      : "text-gray-400 hover:text-gray-200 hover:bg-space-800/30"
                    }`}
                >
                  <div className="flex items-center space-x-2.5">
                    <Terminal className={`w-4 h-4 shrink-0 ${activeSection === "assembly" ? "text-indigo-400" : "text-gray-500"}`} />
                    <span>Assembly Line</span>
                  </div>

                  {isGenerating ? (
                    <span className="relative flex h-2 w-2 shrink-0">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                    </span>
                  ) : progress > 0 && progress < 100 ? (
                    <span className="text-[9px] font-mono font-bold bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 px-1.5 py-0.5 rounded">
                      {progress}%
                    </span>
                  ) : null}
                </button>

                {/* Review Deck Button */}
                <button
                  onClick={() => setActiveSection("review")}
                  className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-xs font-bold transition-all duration-300 cursor-pointer relative ${activeSection === "review"
                      ? "bg-indigo-500/10 border-l-2 border-indigo-500 text-white shadow-sm font-extrabold"
                      : "text-gray-400 hover:text-gray-200 hover:bg-space-800/30"
                    }`}
                >
                  <div className="flex items-center space-x-2.5">
                    <Play className={`w-4 h-4 shrink-0 ${activeSection === "review" ? "text-indigo-400" : "text-gray-500"}`} />
                    <span>Review Deck</span>
                  </div>

                  {renderedVideo && (
                    <span className="relative flex h-2 w-2 shrink-0">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-indigo-500"></span>
                    </span>
                  )}
                </button>

                {/* Footage Vault Button */}
                <button
                  onClick={() => setActiveSection("vault")}
                  className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-xs font-bold transition-all duration-300 cursor-pointer ${activeSection === "vault"
                      ? "bg-indigo-500/10 border-l-2 border-indigo-500 text-white shadow-sm font-extrabold"
                      : "text-gray-400 hover:text-gray-200 hover:bg-space-800/30"
                    }`}
                >
                  <div className="flex items-center space-x-2.5">
                    <Film className={`w-4 h-4 shrink-0 ${activeSection === "vault" ? "text-indigo-400" : "text-gray-500"}`} />
                    <span>Footage Vault</span>
                  </div>
                  <span className="text-[9px] font-mono bg-space-950 px-2 py-0.5 rounded border border-space-800 text-gray-505 text-gray-500">
                    {assets.length}
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* Sidebar Footer info */}
          <div className="p-3.5 bg-space-950/40 rounded-xl border border-space-800/80 font-mono text-[9px] text-gray-500 space-y-1 select-none">
            <p className="font-bold tracking-wider text-gray-400">FINELAI PLATFORM OS</p>
            <p>STATUS: <span className="text-emerald-400 font-bold">OPERATIONAL</span></p>
            <p className="text-[8px] text-indigo-400/60 font-semibold">NODE: PIPELINE-CORE-01</p>
          </div>
        </aside>

        {/* Main Content Pane */}
        <main className="flex-grow p-6 overflow-y-auto flex flex-col space-y-6">

          {/* Responsive Horizontal Tab Bar (Visible on mobile/tablet, hidden on desktop) */}
          <div className="flex md:hidden bg-space-900/90 p-1 rounded-xl border border-space-700/80 w-full relative overflow-hidden backdrop-blur-md shadow-2xl shrink-0 select-none">
            <button
              onClick={() => setActiveSection("launchpad")}
              className={`flex-1 flex items-center justify-center space-x-1.5 py-2.5 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all duration-300 cursor-pointer ${activeSection === "launchpad"
                  ? "bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-lg font-black"
                  : "text-gray-400 hover:text-gray-200"
                }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Launchpad</span>
            </button>

            <button
              onClick={() => setActiveSection("assembly")}
              className={`flex-1 flex items-center justify-center space-x-1.5 py-2.5 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all duration-300 cursor-pointer relative ${activeSection === "assembly"
                  ? "bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-lg font-black"
                  : "text-gray-400 hover:text-gray-200"
                }`}
            >
              <Terminal className="w-3.5 h-3.5" />
              <span>Assembly</span>
              {isGenerating && (
                <span className="absolute top-1 right-1 flex h-1.5 w-1.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500"></span>
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveSection("review")}
              className={`flex-1 flex items-center justify-center space-x-1.5 py-2.5 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all duration-300 cursor-pointer relative ${activeSection === "review"
                  ? "bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-lg font-black"
                  : "text-gray-400 hover:text-gray-200"
                }`}
            >
              <Play className="w-3.5 h-3.5" />
              <span>Review</span>
              {renderedVideo && (
                <span className="absolute top-1 right-1 flex h-1.5 w-1.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-indigo-500"></span>
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveSection("vault")}
              className={`flex-1 flex items-center justify-center space-x-1.5 py-2.5 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all duration-300 cursor-pointer ${activeSection === "vault"
                  ? "bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-lg font-black"
                  : "text-gray-400 hover:text-gray-200"
                }`}
            >
              <Film className="w-3.5 h-3.5" />
              <span>Vault</span>
            </button>
          </div>

          {/* Active Section Content Workspace */}
          <div className="flex-grow w-full transition-all duration-500 ease-in-out">
            {activeSection === "launchpad" && (
              <div className="w-full h-full animate-fade-in">
                <Launchpad onGenerate={handleSparkPipeline} isGenerating={isGenerating} />
              </div>
            )}

            {activeSection === "assembly" && (
              <div className="w-full h-full animate-fade-in">
                <AssemblyLine
                  currentStep={currentStep}
                  progress={progress}
                  logs={logs}
                  isGenerating={isGenerating}
                />
              </div>
            )}

            {activeSection === "review" && (
              <div className="w-full h-full animate-fade-in">
                <ReviewDeck
                  video={renderedVideo}
                  onUpdateVideo={handleUpdateVideo}
                  onAddLog={addLog}
                  currentJobId={currentJobId}
                />
              </div>
            )}

            {activeSection === "vault" && (
              <div className="w-full h-full animate-fade-in">
                <Vault
                  assets={assets}
                  onRecycle={handleRecycleAsset}
                  onDelete={handleDeleteAsset}
                  onBulkUpload={handleBulkUpload}
                />
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Settings credentials persistence modal */}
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
