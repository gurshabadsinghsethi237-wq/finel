"use client";

import React, { useState } from "react";
import { Sparkles, Type, AlignLeft, TrendingUp, Loader2, Globe, Newspaper } from "lucide-react";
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
  const [isScanning, setIsScanning] = useState(false);
  const [scanComplete, setScanComplete] = useState(false);
  const [drafts, setDrafts] = useState<any[]>([]);
  const [selectedDraftId, setSelectedDraftId] = useState<string | null>(null);

  const handleScanTrends = async () => {
    setIsScanning(true);
    setScanComplete(false);

    try {
      if (!researchWebhookUrl) {
        throw new Error("Research Webhook URL is not configured. Please check your settings.");
      }

      const scanStartTime = new Date().toISOString();

      const response = await fetch("/api/webhook/proxy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetUrl: researchWebhookUrl,
          payload: { action: "scan_trends", timestamp: scanStartTime }
        })
      });

      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.error || "Failed to trigger research pipeline.");
      }

      // Wait until the table is filled with the content
      if (supabaseUrl && supabaseAnonKey) {
        const supabase = getSupabaseClient(supabaseUrl, supabaseAnonKey);
        
        let attempts = 0;
        const maxAttempts = 120; // 2 minutes max polling for slow AI generation
        let draftFound = false;

        while (attempts < maxAttempts && !draftFound) {
          await new Promise((resolve) => setTimeout(resolve, 1000)); // wait 1 sec

          const { data, error } = await supabase
            .from('research_drafts')
            .select('*')
            .eq('status', 'NEEDS_REVIEW')
            .gte('created_at', scanStartTime)
            .order('created_at', { ascending: false })
            .limit(3);

          // Only proceed if n8n has generated exactly 3 options
          if (data && data.length === 3) {
            setDrafts(data);
            setSelectedDraftId(data[0].id); // Auto-select the first one
            setTitle(data[0].topic_title || "New Generated Video Topic");
            setScript(data[0].narrative_script || "");
            draftFound = true;
            setScanComplete(true);
          }
          
          attempts++;
        }

        if (!draftFound) {
          throw new Error("Timeout waiting for AI proposal from n8n.");
        }
      } else {
        throw new Error("Supabase credentials missing. Cannot fetch draft.");
      }
      
    } catch (error) {
      console.error("Research Webhook Error:", error);
      alert(error instanceof Error ? error.message : "Error triggering research");
    } finally {
      setIsScanning(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim() || !script.trim()) return;

    onGenerate({
      title: title.trim(),
      script: script.trim(),
      prompt: title.trim(),
      sourceType: "prompt",
      aspectRatio: "9:16",
      voice: "Adam (Deep Finance)",
      tone: "Dark FinTech (Serious)",
      subtitleStyle: "Caption Pro (Yellow Highlight)",
      musicCategory: "Ambient Synthwave",
      duration: "60s"
    });
  };

  return (
    <div className="flex flex-col h-full space-y-5">
      {/* Header Row */}
      <div className="flex items-center justify-between flex-shrink-0">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-brand-purple-bg flex items-center justify-center">
            <Sparkles className="w-5 h-5 text-brand-purple" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-text-primary tracking-tight">The Launchpad</h2>
            <p className="text-xs text-text-muted">AI-powered content proposal & script editor</p>
          </div>
        </div>

        {/* Scan Trends Button */}
        <button
          onClick={handleScanTrends}
          disabled={isScanning || isGenerating}
          className={`flex items-center space-x-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
            isScanning
              ? "bg-brand-purple-bg text-brand-purple border border-brand-purple-border cursor-wait"
              : "bg-brand-purple text-white hover:bg-brand-purple/90 shadow-md shadow-brand-purple/15"
          }`}
        >
          {isScanning ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Scanning…</span>
            </>
          ) : (
            <>
              <TrendingUp className="w-4 h-4" />
              <span>Scan Today's Trends</span>
            </>
          )}
        </button>
      </div>

      {/* AI Scanning Status Card */}
      {isScanning && (
        <div className="card-flat p-4 border-brand-purple-border bg-brand-purple-bg/50 animate-pulse flex-shrink-0">
          <div className="flex items-center space-x-3">
            <Loader2 className="w-5 h-5 text-brand-purple animate-spin flex-shrink-0" />
            <div>
              <p className="text-sm font-semibold text-text-primary">AI is researching trending topics…</p>
              <p className="text-xs text-text-muted mt-0.5">Scanning Google Trends, Google News, and YouTube for Canadian Finance trends</p>
            </div>
          </div>
          <div className="flex items-center space-x-4 mt-3 ml-8">
            <span className="flex items-center space-x-1.5 text-[10px] text-text-muted">
              <Globe className="w-3 h-3 text-brand-purple" />
              <span>Google Trends</span>
            </span>
            <span className="flex items-center space-x-1.5 text-[10px] text-text-muted">
              <Newspaper className="w-3 h-3 text-brand-purple" />
              <span>Google News</span>
            </span>
            <span className="flex items-center space-x-1.5 text-[10px] text-text-muted">
              <YoutubeIcon className="w-3 h-3 text-brand-purple" />
              <span>YouTube Trending</span>
            </span>
          </div>
        </div>
      )}

      {/* Scan Complete Banner */}
      {scanComplete && !isScanning && (
        <div className="card-flat p-3 border-green-200 bg-green-50 flex items-center space-x-3 flex-shrink-0">
          <div className="w-7 h-7 rounded-lg bg-green-100 flex items-center justify-center flex-shrink-0">
            <Sparkles className="w-3.5 h-3.5 text-green-600" />
          </div>
          <p className="text-xs text-green-700 font-medium">
            AI research complete — 3 topics generated. Select your preferred angle below.
          </p>
        </div>
      )}

      {/* Draft Selection */}
      {drafts.length === 3 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 flex-shrink-0">
          {drafts.map((draft, idx) => (
            <button
              key={draft.id || idx}
              type="button"
              onClick={() => {
                setSelectedDraftId(draft.id);
                setTitle(draft.topic_title || "New Generated Video Topic");
                setScript(draft.narrative_script || "");
              }}
              className={`p-3 rounded-xl border text-left transition-all ${
                selectedDraftId === draft.id
                  ? "bg-brand-purple-bg border-brand-purple text-brand-purple shadow-sm shadow-brand-purple/10"
                  : "bg-white border-space-700 text-text-secondary hover:border-space-600 hover:bg-space-900/50"
              }`}
            >
              <div className="flex items-center space-x-1.5 mb-1.5">
                <span className={`w-4 h-4 rounded-full text-[9px] flex items-center justify-center font-bold ${
                  selectedDraftId === draft.id ? "bg-brand-purple text-white" : "bg-space-700 text-text-muted"
                }`}>
                  {idx + 1}
                </span>
                <span className="text-[10px] uppercase font-bold tracking-wider opacity-60">Option</span>
              </div>
              <h3 className={`text-xs font-bold line-clamp-2 leading-tight ${selectedDraftId === draft.id ? "text-brand-purple" : "text-text-primary"}`}>
                {draft.topic_title}
              </h3>
              <p className="text-[10px] mt-1.5 line-clamp-2 opacity-80 leading-relaxed">
                {draft.narrative_script}
              </p>
            </button>
          ))}
        </div>
      )}

      {/* Main Form */}
      <form onSubmit={handleSubmit} className="flex flex-col flex-grow space-y-4 min-h-0">
        {/* Title Input */}
        <div className="space-y-1.5 flex-shrink-0">
          <label className="text-xs font-semibold text-text-secondary flex items-center space-x-1.5">
            <Type className="w-3.5 h-3.5 text-brand-purple" />
            <span>Video Title Suggestion</span>
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ex: The Future of Quantum Encryption in Retail Banking..."
            className="input-field text-sm font-semibold"
            disabled={isGenerating}
            required
          />
        </div>

        {/* Script Textarea */}
        <div className="space-y-1.5 flex-grow flex flex-col min-h-0">
          <label className="text-xs font-semibold text-text-secondary flex items-center space-x-1.5">
            <AlignLeft className="w-3.5 h-3.5 text-brand-purple" />
            <span>Direct Narrative Script</span>
          </label>
          <textarea
            value={script}
            onChange={(e) => setScript(e.target.value)}
            placeholder="Enter the full narrator script here. Each sentence will automatically compile into synchronized subtitle captions overlaying the visual assets..."
            className="input-field text-sm flex-grow resize-none leading-relaxed min-h-[200px]"
            disabled={isGenerating}
            required
          />
          <div className="flex justify-between items-center text-[10px] text-text-muted px-1">
            <span>* Each full-stop period (.) segments the captions</span>
            <span>{script.length} chars</span>
          </div>
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={isGenerating}
          className={`w-full py-4 rounded-xl text-sm font-bold flex items-center justify-center space-x-2.5 transition-all cursor-pointer flex-shrink-0 ${
            isGenerating
              ? "bg-space-900 border border-space-700 text-text-muted cursor-not-allowed"
              : "bg-brand-purple text-white hover:bg-brand-purple/90 shadow-lg shadow-brand-purple/20"
          }`}
        >
          {isGenerating ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Pipeline Operating…</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              <span>Approve & Spark Render Pipeline</span>
            </>
          )}
        </button>
      </form>
    </div>
  );
}
