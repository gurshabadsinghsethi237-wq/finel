"use client";

import React from "react";
import { Settings, LogOut } from "lucide-react";
import { useRouter } from "next/navigation";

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
  const router = useRouter();

  const handleLogout = async () => {
    try {
      const res = await fetch("/api/auth/logout", { method: "POST" });
      if (res.ok) {
        router.push("/login");
        router.refresh();
      }
    } catch (e) {
      console.error("Logout failed", e);
    }
  };

  return (
    <header className="bg-white border-b border-space-800/60 sticky top-0 z-40 w-full px-6 py-4 flex items-center justify-between">
      <h1 className="text-xl font-bold text-text-primary tracking-tight">FinelAI Play</h1>
      <div className="flex items-center space-x-3">
        <button
          onClick={onOpenSettings}
          className="p-2 rounded-lg hover:bg-space-900 text-text-muted hover:text-text-primary transition-all cursor-pointer flex items-center space-x-1.5 border border-transparent hover:border-space-800"
          title="Settings"
        >
          <Settings className="w-4.5 h-4.5 animate-[spin_10s_linear_infinite]" />
          <span className="text-xs font-semibold">Settings</span>
        </button>
        
        <div className="w-px h-5 bg-space-800"></div>

        <button
          onClick={handleLogout}
          className="p-2 rounded-lg hover:bg-red-50 text-text-muted hover:text-red-500 transition-all cursor-pointer flex items-center space-x-1.5 border border-transparent hover:border-red-100"
          title="Logout"
        >
          <LogOut className="w-4.5 h-4.5" />
          <span className="text-xs font-semibold">Logout</span>
        </button>
      </div>
    </header>
  );
}
