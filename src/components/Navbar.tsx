"use client";

import React from "react";
import { Settings } from "lucide-react";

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
    <header className="bg-white border-b border-space-800/60 sticky top-0 z-40 w-full px-6 py-4 flex items-center justify-between">
      <h1 className="text-xl font-bold text-text-primary tracking-tight">FinelAI Play</h1>
      <button
        onClick={onOpenSettings}
        className="p-2 rounded-lg hover:bg-space-900 text-text-muted hover:text-text-primary transition-all cursor-pointer flex items-center space-x-1.5 border border-transparent hover:border-space-800"
        title="Settings"
      >
        <Settings className="w-4.5 h-4.5 animate-[spin_10s_linear_infinite]" />
        <span className="text-xs font-semibold">Settings</span>
      </button>
    </header>
  );
}
