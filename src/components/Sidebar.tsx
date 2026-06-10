"use client";

import React from "react";
import { MessageCircle, Home, Bookmark, FileText, List, Layers, Settings, HelpCircle, ChevronRight } from "lucide-react";

interface SidebarProps {
  onOpenSettings: () => void;
}

export default function Sidebar({ onOpenSettings }: SidebarProps) {
  const topIcons = [
    { icon: MessageCircle, label: "Chat", active: false, color: "bg-gradient-to-br from-purple-500 to-violet-500" },
    { icon: Home, label: "Home", active: true },
    { icon: Bookmark, label: "Bookmarks", active: false },
    { icon: FileText, label: "Documents", active: false },
    { icon: List, label: "Tasks", active: false },
    { icon: Layers, label: "Library", active: false },
  ];

  return (
    <aside className="w-14 bg-white border-r border-space-800/60 flex flex-col items-center justify-between py-4 flex-shrink-0 h-full">
      {/* Top Section */}
      <div className="flex flex-col items-center space-y-1.5">
        {/* Logo */}
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-purple-600 to-violet-500 flex items-center justify-center mb-4 shadow-md shadow-purple-500/15">
          <MessageCircle className="w-4.5 h-4.5 text-white" />
        </div>

        {/* Expand toggle */}
        <button className="w-8 h-8 rounded-lg flex items-center justify-center text-text-muted hover:text-brand-purple hover:bg-brand-purple-bg transition-all cursor-pointer mb-2">
          <ChevronRight className="w-3.5 h-3.5" />
        </button>

        {/* Nav icons */}
        {topIcons.slice(1).map((item, i) => (
          <button
            key={i}
            className={`sidebar-icon ${item.active ? "active" : ""}`}
            title={item.label}
          >
            <item.icon className="w-[18px] h-[18px]" />
          </button>
        ))}
      </div>

      {/* Bottom Section */}
      <div className="flex flex-col items-center space-y-1.5">
        <button className="sidebar-icon" title="Help" >
          <HelpCircle className="w-[18px] h-[18px]" />
        </button>
        <button className="sidebar-icon" title="Settings" onClick={onOpenSettings}>
          <Settings className="w-[18px] h-[18px]" />
        </button>
      </div>
    </aside>
  );
}
