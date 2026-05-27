"use client";

import React from "react";
import { Cpu, Database, Settings, ShieldAlert, ToggleLeft, ToggleRight, Radio } from "lucide-react";

interface NavbarProps {
  onOpenSettings: () => void;
  n8nConnected: boolean;
  dbConnected: boolean;
  supabaseConnected: boolean;
}

export default function Navbar({
  onOpenSettings,
  n8nConnected,
  dbConnected,
  supabaseConnected,
}: NavbarProps) {
  return (
    <header className="glass-panel border-b border-space-700 sticky top-0 z-40 w-full px-6 py-4 flex items-center justify-between">
      {/* Brand logo */}
      <div className="flex items-center space-x-3">
        <div className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-500 text-white font-black shadow-lg shadow-indigo-500/20">
          <span className="text-xl italic font-serif">F</span>
          {/* Subtle animate-ping dot in the corner */}
          <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 border border-space-950">
            <span className="absolute inset-0 rounded-full bg-emerald-500 animate-ping opacity-75"></span>
          </span>
        </div>
        <div>
          <div className="flex items-center space-x-2">
            <span className="text-lg font-black tracking-wider bg-clip-text text-transparent bg-gradient-to-r from-white via-indigo-200 to-violet-300">
              FinelAI
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-widest px-1.5 py-0.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              v1.0
            </span>
          </div>
          <p className="text-[10px] text-gray-500 font-mono tracking-tight">AI VIDEO PIPELINE OS</p>
        </div>
      </div>

      {/* Network statuses & Environment indicators */}
      <div className="hidden md:flex items-center space-x-6 text-xs font-mono">
        <div className="flex items-center space-x-2">
          <span className="text-gray-500">n8n:</span>
          <span className={`flex items-center space-x-1.5 ${n8nConnected ? "text-emerald-400" : "text-amber-400"}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${n8nConnected ? "bg-emerald-400 animate-pulse" : "bg-amber-400"}`} />
            <span>{n8nConnected ? "CONNECTED" : "OFFLINE"}</span>
          </span>
        </div>

        <div className="flex items-center space-x-2">
          <span className="text-gray-500">SUPABASE:</span>
          <span className={`flex items-center space-x-1.5 ${supabaseConnected ? "text-emerald-400" : "text-amber-400"}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${supabaseConnected ? "bg-emerald-400 animate-pulse" : "bg-amber-400"}`} />
            <span>{supabaseConnected ? "ONLINE" : "OFFLINE"}</span>
          </span>
        </div>

        <div className="flex items-center space-x-2">
          <span className="text-gray-500">POSTGRES:</span>
          <span className={`flex items-center space-x-1.5 ${dbConnected ? "text-emerald-400" : "text-amber-400"}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${dbConnected ? "bg-emerald-400 animate-pulse" : "bg-amber-400"}`} />
            <span>{dbConnected ? "ONLINE" : "STANDBY"}</span>
          </span>
        </div>

        <div className="flex items-center space-x-2 border-l border-space-700 pl-6">
          <span className="text-gray-500 text-[10px]">TOTAL RUNS:</span>
          <span className="text-indigo-400 font-bold">142</span>
        </div>
      </div>

      {/* Control Actions (Live Mode Status, Settings Button) */}
      <div className="flex items-center space-x-4">
        {/* Static Live Mode Indicator */}
        <div className="flex items-center space-x-2 px-3 py-1.5 rounded-lg border bg-rose-500/10 border-rose-500/30 text-rose-400 text-xs font-semibold select-none">
          <Radio className="w-3.5 h-3.5 animate-pulse text-rose-400 shrink-0" />
          <span>LIVE PRODUCTION</span>
        </div>

        {/* Settings button */}
        <button
          onClick={onOpenSettings}
          className="p-2 rounded-lg bg-space-800 border border-space-700 text-gray-400 hover:text-white hover:border-space-600 transition-all cursor-pointer"
          title="Pipeline Config"
        >
          <Settings className="w-4.5 h-4.5" />
        </button>
      </div>
    </header>
  );
}
