"use client";

import React, { useState } from "react";
import { Sparkles, Type, AlignLeft } from "lucide-react";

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
}

export default function Launchpad({ onGenerate, isGenerating }: LaunchpadProps) {
  const [title, setTitle] = useState("");
  const [script, setScript] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim() || !script.trim()) return;

    onGenerate({
      title: title.trim(),
      script: script.trim(),
      prompt: title.trim(), // fallback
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
    <div className="glass-panel rounded-2xl border border-space-700 p-6 flex flex-col h-full shadow-xl">
      {/* Header */}
      <div className="flex items-center space-x-2.5 mb-6 select-none">
        <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
          <Sparkles className="w-5 h-5 animate-pulse" />
        </div>
        <div>
          <h2 className="text-base font-bold text-white tracking-wide">THE LAUNCHPAD</h2>
          <p className="text-xs text-gray-400">Add script and title for direct render compile</p>
        </div>
      </div>

      {/* Main input form */}
      <form onSubmit={handleSubmit} className="flex flex-col flex-grow justify-between space-y-6">
        <div className="flex flex-col space-y-5 flex-grow">
          
          {/* Title Input field */}
          <div className="space-y-2">
            <label className="text-[10px] font-mono text-gray-400 uppercase tracking-wider flex items-center space-x-1.5 select-none">
              <Type className="w-3.5 h-3.5 text-indigo-400" />
              <span>Video Title Suggestion</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: The Future of Quantum Encryption in Retail Banking..."
              className="w-full bg-space-900 border border-space-700 rounded-xl py-3 px-4 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/30 transition-all font-semibold"
              disabled={isGenerating}
              required
            />
          </div>

          {/* Script Textarea field */}
          <div className="space-y-2 flex-grow flex flex-col">
            <label className="text-[10px] font-mono text-gray-400 uppercase tracking-wider flex items-center space-x-1.5 select-none">
              <AlignLeft className="w-3.5 h-3.5 text-indigo-400" />
              <span>Direct Narrative Script</span>
            </label>
            <textarea
              value={script}
              onChange={(e) => setScript(e.target.value)}
              placeholder="Ex: Enter the full narrator script here. Each sentence will automatically compile into synchronized subtitle captions overlaying the visual assets..."
              className="w-full flex-grow min-h-[300px] h-full bg-space-900 border border-space-700 rounded-xl p-4 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/30 transition-all resize-none font-mono leading-relaxed"
              disabled={isGenerating}
              required
            />
            <div className="flex justify-between items-center text-[9px] font-mono text-gray-500 px-1 select-none">
              <span>* Each full-stop period (.) segments the captions</span>
              <span>{script.length} chars</span>
            </div>
          </div>

        </div>

        {/* Compile Trigger Button */}
        <button
          type="submit"
          disabled={isGenerating}
          className={`relative w-full py-4 rounded-xl text-xs font-extrabold uppercase tracking-widest text-white shadow-xl flex items-center justify-center space-x-2 border transition-all select-none ${
            isGenerating
              ? "bg-space-800 border-space-700 text-gray-500 cursor-not-allowed"
              : "bg-gradient-to-r from-indigo-600 via-violet-600 to-indigo-600 hover:from-indigo-500 hover:to-violet-500 border-indigo-500/40 hover:shadow-indigo-500/25 cursor-pointer neon-glow-indigo"
          }`}
        >
          {isGenerating ? (
            <>
              <span className="w-4.5 h-4.5 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin"></span>
              <span className="animate-pulse tracking-wide">PIPELINE OPERATING...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4 text-indigo-200" />
              <span>SPARK RENDER PIPELINE</span>
            </>
          )}
        </button>
      </form>
    </div>
  );
}
