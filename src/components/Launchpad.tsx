"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  Sparkles, Type, AlignLeft, TrendingUp, Loader2, Globe,
  Newspaper, Search, CheckCircle2, ChevronRight, Wand2,
  Clock, Zap
} from "lucide-react";
import { getSupabaseClient } from "@/lib/supabaseClient";

const YoutubeIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="currentColor" stroke="none" width="1em" height="1em" {...props}>
    <path d="M23.498 6.163a3.003 3.003 0 0 0-2.11-2.11C19.528 3.545 12 3.545 12 3.545s-7.528 0-9.388.508a3.003 3.003 0 0 0-2.11 2.11C0 8.022 0 12 0 12s0 3.978.502 5.837a3.003 3.003 0 0 0 2.11 2.11c1.86.508 9.388.508 9.388.508s7.528 0 9.388-.508a3.003 3.003 0 0 0 2.11-2.11C24 15.978 24 12 24 12s0-3.978-.502-5.837zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
  </svg>
);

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

interface LaunchpadProps {
  onGenerate: (config: LaunchpadConfig) => void;
  isGenerating: boolean;
  researchWebhookUrl?: string;
  supabaseUrl?: string;
  supabaseAnonKey?: string;
}

export default function Launchpad({ onGenerate, isGenerating, researchWebhookUrl, supabaseUrl, supabaseAnonKey }: LaunchpadProps) {
  const [title, setTitle] = useState("");
  const [script, setScript] = useState("");
  const [researchPrompt, setResearchPrompt] = useState("");
  const [isScanning, setIsScanning] = useState(false);
  const [scanComplete, setScanComplete] = useState(false);
  const [drafts, setDrafts] = useState<any[]>([]);
  const [selectedDraftId, setSelectedDraftId] = useState<string | null>(null);
  const [scanElapsed, setScanElapsed] = useState(0);
  const scanTimerRef = useRef<NodeJS.Timeout | null>(null);
  const scanAbortRef = useRef(false);

  // Elapsed timer — counts from the real start time stored in localStorage
  useEffect(() => {
    if (isScanning) {
      const stored = localStorage.getItem("launchpad_scan_start");
      const startMs = stored ? new Date(stored).getTime() : Date.now();
      setScanElapsed(Math.floor((Date.now() - startMs) / 1000));
      scanTimerRef.current = setInterval(() => {
        setScanElapsed(Math.floor((Date.now() - startMs) / 1000));
      }, 1000);
    } else {
      if (scanTimerRef.current) clearInterval(scanTimerRef.current);
    }
    return () => { if (scanTimerRef.current) clearInterval(scanTimerRef.current); };
  }, [isScanning]);

  // Shared polling logic — used by both fresh scans and resume-on-mount
  const pollForDrafts = async (scanStartTime: string): Promise<boolean> => {
    if (!supabaseUrl || !supabaseAnonKey) return false;
    const supabase = getSupabaseClient(supabaseUrl, supabaseAnonKey);
    let attempts = 0;
    const maxAttempts = 300;
    scanAbortRef.current = false;

    while (attempts < maxAttempts && !scanAbortRef.current) {
      await new Promise((r) => setTimeout(r, 1000));
      const { data } = await supabase
        .from("research_drafts")
        .select("*")
        .eq("status", "NEEDS_REVIEW")
        .gte("created_at", scanStartTime)
        .order("created_at", { ascending: false })
        .limit(3);

      if (data && data.length === 3) {
        setDrafts(data);
        setSelectedDraftId(data[0].id);
        setTitle(data[0].topic_title || "New Generated Video Topic");
        setScript(data[0].narrative_script || "");
        setScanComplete(true);
        localStorage.removeItem("launchpad_scan_start");
        return true;
      }
      attempts++;
    }
    return false;
  };

  // Resume polling on mount if a scan was in progress before refresh
  useEffect(() => {
    const savedStart = localStorage.getItem("launchpad_scan_start");
    if (!savedStart || !supabaseUrl || !supabaseAnonKey) return;

    // Check if the scan is too old (> 6 minutes = expired)
    const elapsed = Date.now() - new Date(savedStart).getTime();
    if (elapsed > 6 * 60 * 1000) {
      localStorage.removeItem("launchpad_scan_start");
      return;
    }

    // Resume scanning
    setIsScanning(true);
    setScanComplete(false);
    setDrafts([]);

    (async () => {
      try {
        const found = await pollForDrafts(savedStart);
        if (!found) {
          localStorage.removeItem("launchpad_scan_start");
        }
      } catch {
        localStorage.removeItem("launchpad_scan_start");
      } finally {
        setIsScanning(false);
      }
    })();

    return () => { scanAbortRef.current = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [supabaseUrl, supabaseAnonKey]);

  const fmt = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, "0")}`;

  const handleScanTrends = async () => {
    setIsScanning(true);
    setScanComplete(false);
    setDrafts([]);
    setSelectedDraftId(null);
    try {
      if (!researchWebhookUrl) throw new Error("Research Webhook URL is not configured.");
      const scanStartTime = new Date().toISOString();

      // Persist scan start so we can resume after refresh
      localStorage.setItem("launchpad_scan_start", scanStartTime);

      const response = await fetch("/api/webhook/proxy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetUrl: researchWebhookUrl,
          payload: { action: "scan_trends", timestamp: scanStartTime, ...(researchPrompt.trim() ? { prompt: researchPrompt.trim() } : {}) }
        })
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error || "Failed to trigger research pipeline.");

      if (supabaseUrl && supabaseAnonKey) {
        const found = await pollForDrafts(scanStartTime);
        if (!found) {
          localStorage.removeItem("launchpad_scan_start");
          throw new Error("Timeout waiting for AI proposal from n8n.");
        }
      } else {
        localStorage.removeItem("launchpad_scan_start");
        throw new Error("Supabase credentials missing.");
      }
    } catch (error) {
      console.error("Research Webhook Error:", error);
      localStorage.removeItem("launchpad_scan_start");
      alert(error instanceof Error ? error.message : "Error triggering research");
    } finally {
      setIsScanning(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !script.trim()) return;
    onGenerate({
      title: title.trim(), script: script.trim(), prompt: title.trim(),
      sourceType: "prompt", aspectRatio: "9:16", voice: "Adam (Deep Finance)",
      tone: "Dark FinTech (Serious)", subtitleStyle: "Caption Pro (Yellow Highlight)",
      musicCategory: "Ambient Synthwave", duration: "60s"
    });
  };

  const wordCount = script.trim() ? script.trim().split(/\s+/).length : 0;
  const estReadTime = Math.max(1, Math.ceil(wordCount / 150));

  return (
    <div className="flex flex-col h-full">

      {/* ── Top Bar ── */}
      <div className="flex items-center justify-between pb-5 border-b border-space-800/50 flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center"
            style={{ background: "linear-gradient(135deg, #7c3aed 0%, #a78bfa 100%)" }}>
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-text-primary tracking-tight">The Launchpad</h1>
            <p className="text-[11px] text-text-muted">Research trends, refine your script, launch the pipeline</p>
          </div>
        </div>
        {script.trim() && (
          <div className="flex items-center gap-2 text-[10px] text-text-muted">
            <span className="flex items-center gap-1 px-2 py-1 rounded-md bg-space-900/80 border border-space-800/40">
              <Type className="w-3 h-3" /> {wordCount} words
            </span>
            <span className="flex items-center gap-1 px-2 py-1 rounded-md bg-space-900/80 border border-space-800/40">
              <Clock className="w-3 h-3" /> ~{estReadTime} min
            </span>
          </div>
        )}
      </div>

      {/* ── Research Prompt Row ── */}
      <div className="py-4 border-b border-space-800/30 flex-shrink-0">
        <div className="flex items-start gap-3">
          <div className="flex-grow space-y-1.5">
            <label className="text-[11px] font-semibold text-text-secondary flex items-center gap-1.5">
              <Search className="w-3 h-3 text-brand-purple" />
              Research Prompt
              <span className="text-text-muted font-normal">(optional)</span>
            </label>
            <div className="flex gap-2.5">
              <textarea
                value={researchPrompt}
                onChange={(e) => setResearchPrompt(e.target.value)}
                placeholder="Guide the AI: e.g. 'Focus on Canadian housing market' or 'Find crypto regulation news'…"
                className="input-field text-[13px] resize-none leading-relaxed flex-grow"
                rows={2}
                disabled={isScanning || isGenerating}
              />
              <button
                onClick={handleScanTrends}
                disabled={isScanning || isGenerating}
                className="self-end flex items-center gap-2 px-5 py-2.5 rounded-xl text-[13px] font-semibold transition-all cursor-pointer flex-shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
                style={
                  isScanning
                    ? { background: "#f3f0ff", color: "#7c3aed", border: "1px solid #e4dcf7" }
                    : { background: "linear-gradient(135deg, #7c3aed 0%, #6d28d9 100%)", color: "white", boxShadow: "0 4px 14px rgba(124,58,237,0.25)" }
                }
              >
                {isScanning ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Researching…</span>
                    <span className="text-[10px] opacity-70 tabular-nums">{fmt(scanElapsed)}</span>
                  </>
                ) : (
                  <>
                    <TrendingUp className="w-4 h-4" />
                    <span>Find Trends</span>
                  </>
                )}
              </button>
            </div>
            <p className="text-[10px] text-text-muted">
              {researchPrompt.trim() ? "✦ AI will prioritize your direction" : "Leave empty — AI auto-discovers the best trending topics"}
            </p>
          </div>
        </div>
      </div>

      {/* ── Scanning State ── */}
      {isScanning && (
        <div className="py-3 border-b border-brand-purple-border flex-shrink-0" style={{ background: "linear-gradient(90deg, rgba(124,58,237,0.03) 0%, rgba(167,139,250,0.06) 100%)" }}>
          <div className="flex items-center gap-3">
            <Loader2 className="w-4 h-4 text-brand-purple animate-spin flex-shrink-0" />
            <p className="text-[12px] font-medium text-text-primary flex-grow">
              {researchPrompt.trim()
                ? <>Researching: <span className="text-brand-purple">&ldquo;{researchPrompt.trim().slice(0, 80)}{researchPrompt.trim().length > 80 ? "…" : ""}&rdquo;</span></>
                : "Scanning trending topics across multiple sources…"}
            </p>
            <div className="flex items-center gap-2">
              {[
                { icon: Globe, label: "Trends" },
                { icon: Newspaper, label: "News" },
                { icon: YoutubeIcon, label: "YouTube" }
              ].map(({ icon: Icon, label }) => (
                <span key={label} className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-brand-purple-bg text-[9px] font-semibold text-brand-purple">
                  <Icon className="w-2.5 h-2.5" /> {label}
                </span>
              ))}
            </div>
            <span className="text-[10px] text-text-muted tabular-nums flex-shrink-0">{fmt(scanElapsed)}</span>
          </div>
        </div>
      )}

      {/* ── Draft Options ── */}
      {scanComplete && !isScanning && drafts.length === 3 && (
        <div className="py-3 border-b border-space-800/30 flex-shrink-0" style={{ animation: "slide-up 0.4s cubic-bezier(0.16,1,0.3,1) forwards" }}>
          <div className="flex items-center gap-2 mb-2.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
            <span className="text-[11px] font-semibold text-text-primary">Select a topic</span>
            <span className="text-[10px] text-text-muted">— click to load into editor</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {drafts.map((draft, idx) => {
              const sel = selectedDraftId === draft.id;
              return (
                <button key={draft.id || idx} type="button"
                  onClick={() => { setSelectedDraftId(draft.id); setTitle(draft.topic_title || ""); setScript(draft.narrative_script || ""); }}
                  className="group p-3 rounded-xl border text-left transition-all duration-150"
                  style={sel
                    ? { background: "#f8f5ff", borderColor: "#7c3aed", boxShadow: "inset 0 0 0 1px rgba(124,58,237,0.15)" }
                    : { background: "white", borderColor: "#ece8f5" }
                  }
                >
                  <div className="flex items-center gap-1.5 mb-1.5">
                    <span className="w-4 h-4 rounded text-[9px] flex items-center justify-center font-bold"
                      style={sel ? { background: "#7c3aed", color: "white" } : { background: "#f1eef8", color: "#9e9bb0" }}>
                      {idx + 1}
                    </span>
                    {sel && <CheckCircle2 className="w-3 h-3 text-brand-purple ml-auto" />}
                  </div>
                  <h3 className="text-[11px] font-bold line-clamp-2 leading-snug" style={{ color: sel ? "#7c3aed" : "#1e1b2e" }}>
                    {draft.topic_title}
                  </h3>
                  <p className="text-[10px] mt-1 line-clamp-2 leading-relaxed text-text-muted">{draft.narrative_script}</p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Script Editor (40vh) ── */}
      <form onSubmit={handleSubmit} className="flex flex-col flex-grow pt-4 min-h-0">
        {/* Title */}
        <div className="space-y-1.5 flex-shrink-0 mb-3">
          <label className="text-[11px] font-semibold text-text-secondary flex items-center gap-1.5">
            <Type className="w-3 h-3 text-brand-purple" />
            Video Title
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ex: The Future of Quantum Encryption in Retail Banking…"
            className="input-field text-[13px] font-semibold"
            disabled={isGenerating}
            required
          />
        </div>

        {/* Script — pinned to 40vh */}
        <div className="space-y-1.5 flex flex-col mb-3" style={{ height: "40vh" }}>
          <label className="text-[11px] font-semibold text-text-secondary flex items-center gap-1.5 flex-shrink-0">
            <AlignLeft className="w-3 h-3 text-brand-purple" />
            Narrative Script
          </label>
          <textarea
            value={script}
            onChange={(e) => setScript(e.target.value)}
            placeholder="Write or edit the full narrator script here. Each sentence will compile into synchronized subtitle captions over the video…"
            className="input-field text-[13px] flex-grow resize-none leading-relaxed"
            disabled={isGenerating}
            required
          />
          <div className="flex justify-between items-center text-[10px] text-text-muted px-0.5 flex-shrink-0">
            <span>Each period (.) auto-segments captions</span>
            <span className="tabular-nums">{script.length} chars</span>
          </div>
        </div>

        {/* Launch Button */}
        <button
          type="submit"
          disabled={isGenerating || !title.trim() || !script.trim()}
          className="w-full py-3.5 rounded-xl text-[13px] font-bold flex items-center justify-center gap-2.5 transition-all cursor-pointer flex-shrink-0 disabled:opacity-40 disabled:cursor-not-allowed"
          style={
            isGenerating
              ? { background: "#f1eef8", color: "#9e9bb0", border: "1px solid #e8e4f2" }
              : { background: "linear-gradient(135deg, #7c3aed 0%, #6d28d9 100%)", color: "white", boxShadow: "0 4px 16px rgba(124,58,237,0.25)" }
          }
        >
          {isGenerating ? (
            <><Loader2 className="w-4 h-4 animate-spin" /><span>Pipeline Operating…</span></>
          ) : (
            <><Zap className="w-4 h-4" /><span>Launch Render Pipeline</span><ChevronRight className="w-4 h-4 opacity-60" /></>
          )}
        </button>
      </form>
    </div>
  );
}
