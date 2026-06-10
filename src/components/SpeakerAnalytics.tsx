"use client";

import React, { useState } from "react";
import { Users, Wand2, Hash } from "lucide-react";

interface ParticipantData {
  name: string;
  role: string;
  initials: string;
  color: string;
  wpm: number;
  talkTime: string;
  talkPercent: number;
  listenPercent: number;
}

const participantsData: ParticipantData[] = [
  {
    name: "John Doe",
    role: "Team Leader",
    initials: "JD",
    color: "#3b82f6",
    wpm: 182,
    talkTime: "28m",
    talkPercent: 47,
    listenPercent: 53,
  },
  {
    name: "Alex Brown",
    role: "QA Engineer",
    initials: "AB",
    color: "#10b981",
    wpm: 194,
    talkTime: "15m",
    talkPercent: 25,
    listenPercent: 75,
  },
  {
    name: "Michael Johnson",
    role: "Frontend Developer",
    initials: "MJ",
    color: "#f59e0b",
    wpm: 172,
    talkTime: "6m",
    talkPercent: 10,
    listenPercent: 90,
  },
  {
    name: "Jane Smith",
    role: "Backend Developer",
    initials: "JS",
    color: "#ec4899",
    wpm: 165,
    talkTime: "8m",
    talkPercent: 13,
    listenPercent: 87,
  },
  {
    name: "Sarah Lee",
    role: "UI Designer",
    initials: "SL",
    color: "#8b5cf6",
    wpm: 158,
    talkTime: "3m",
    talkPercent: 5,
    listenPercent: 95,
  },
];

export default function SpeakerAnalytics() {
  const [activeFilter, setActiveFilter] = useState<"speakers" | "aifilters" | "topics">("speakers");

  const filterTabs = [
    { key: "speakers" as const, label: "Speakers", icon: Users },
    { key: "aifilters" as const, label: "AI Filters", icon: Wand2 },
    { key: "topics" as const, label: "Topics", icon: Hash },
  ];

  return (
    <div className="card-flat overflow-hidden flex flex-col flex-1">
      {/* Filter Tabs */}
      <div className="flex border-b border-space-800 flex-shrink-0">
        {filterTabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveFilter(tab.key)}
            className={`flex-1 py-3 text-sm font-medium flex items-center justify-center space-x-2 transition-all cursor-pointer border-b-2 ${
              activeFilter === tab.key
                ? "text-brand-purple border-brand-purple"
                : "text-text-muted border-transparent hover:text-text-primary hover:bg-space-900/50"
            }`}
          >
            <tab.icon className="w-4 h-4" />
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        {activeFilter === "speakers" && (
          <div>
            {/* Table Header */}
            <div className="flex items-center px-4 py-2.5 border-b border-space-800 bg-space-900/40">
              <span className="text-[10px] font-semibold text-text-muted uppercase tracking-wider flex-1">
                Participants <span className="text-text-muted ml-1">{participantsData.length}</span>
              </span>
              <span className="text-[10px] font-semibold text-text-muted uppercase tracking-wider w-14 text-center">WPM</span>
              <span className="text-[10px] font-semibold text-text-muted uppercase tracking-wider w-16 text-center">Talk time</span>
              <span className="text-[10px] font-semibold text-text-muted uppercase tracking-wider w-14 text-center">Talk %</span>
              <span className="text-[10px] font-semibold text-text-muted uppercase tracking-wider w-28 text-center">Listen %</span>
            </div>

            {/* Rows */}
            {participantsData.map((p, i) => (
              <div
                key={i}
                className="flex items-center px-4 py-3 border-b border-space-800/60 hover:bg-space-900/30 transition-colors"
              >
                {/* Name & role */}
                <div className="flex items-center space-x-3 flex-1 min-w-0">
                  <div
                    className="avatar-ring flex-shrink-0"
                    style={{ backgroundColor: p.color }}
                  >
                    {p.initials}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-text-primary truncate">{p.name}</p>
                    <p className="text-[10px] text-text-muted truncate">{p.role}</p>
                  </div>
                </div>

                {/* WPM */}
                <span className="text-xs font-medium text-text-secondary w-14 text-center">{p.wpm}</span>

                {/* Talk time */}
                <span className="text-xs font-medium text-text-secondary w-16 text-center">{p.talkTime}</span>

                {/* Talk % */}
                <span className="text-xs font-semibold text-text-primary w-14 text-center">{p.talkPercent}%</span>

                {/* Listen % / Talk-listen bar */}
                <div className="w-28 flex items-center space-x-2">
                  <div className="flex-1 talk-bar bg-space-800">
                    <div
                      className="talk-bar-segment"
                      style={{
                        width: `${p.talkPercent}%`,
                        backgroundColor: p.color,
                      }}
                    />
                    <div
                      className="talk-bar-segment bg-space-700"
                      style={{
                        width: `${p.listenPercent}%`,
                      }}
                    />
                  </div>
                  <span className="text-[10px] text-text-muted font-medium w-8 text-right">{p.listenPercent}%</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeFilter === "aifilters" && (
          <div className="p-4 space-y-3 animate-[fade-in_0.35s_ease-out_forwards]">
            <p className="text-xs text-text-muted uppercase tracking-wider font-semibold">AI-Detected Insights</p>
            {[
              { label: "Key Decisions", count: 3, color: "#7c3aed" },
              { label: "Action Items", count: 5, color: "#3b82f6" },
              { label: "Questions Raised", count: 2, color: "#f59e0b" },
              { label: "Blockers", count: 1, color: "#ef4444" },
            ].map((item, i) => (
              <div key={i} className="flex items-center justify-between py-2.5 border-b border-space-800/60 last:border-0">
                <div className="flex items-center space-x-2.5">
                  <div className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }}></div>
                  <span className="text-sm text-text-secondary">{item.label}</span>
                </div>
                <span className="text-xs font-bold text-text-primary bg-space-900 px-2.5 py-1 rounded-md">{item.count}</span>
              </div>
            ))}
          </div>
        )}

        {activeFilter === "topics" && (
          <div className="p-4 space-y-3 animate-[fade-in_0.35s_ease-out_forwards]">
            <p className="text-xs text-text-muted uppercase tracking-wider font-semibold">Discussion Topics</p>
            {[
              { label: "Backend Authentication", duration: "12m", percent: 35 },
              { label: "API Integration Issues", duration: "8m", percent: 22 },
              { label: "Frontend Redesign", duration: "10m", percent: 28 },
              { label: "Testing & QA", duration: "5m", percent: 15 },
            ].map((topic, i) => (
              <div key={i} className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-text-primary font-medium">{topic.label}</span>
                  <span className="text-xs text-text-muted">{topic.duration}</span>
                </div>
                <div className="w-full h-1.5 bg-space-800 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full bg-brand-purple"
                    style={{ width: `${topic.percent}%`, opacity: 0.7 + (topic.percent / 100) * 0.3 }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
