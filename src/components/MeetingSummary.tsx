"use client";

import React, { useState } from "react";
import { FileText, ChevronDown, ChevronUp, ListChecks, ArrowRight, Sparkles } from "lucide-react";

interface MeetingSummaryProps {
  activeTab: "summary" | "transcript" | "notes" | "snippets";
  onTabChange: (tab: "summary" | "transcript" | "notes" | "snippets") => void;
}

export default function MeetingSummary({ activeTab, onTabChange }: MeetingSummaryProps) {
  const [overviewExpanded, setOverviewExpanded] = useState(true);
  const [keyPointsExpanded, setKeyPointsExpanded] = useState(true);

  const tabs = [
    { key: "summary" as const, label: "Summary" },
    { key: "transcript" as const, label: "Transcript" },
    { key: "notes" as const, label: "Notes" },
    { key: "snippets" as const, label: "Snippets" },
  ];

  return (
    <div className="flex flex-col h-full">
      {/* Tab Bar */}
      <div className="flex bg-space-900 p-1 rounded-xl mb-5 flex-shrink-0">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => onTabChange(tab.key)}
            className={`flex-1 py-2.5 px-3 text-sm font-medium transition-all cursor-pointer ${
              activeTab === tab.key
                ? "tab-active"
                : "tab-inactive"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto space-y-4 pr-1">
        {activeTab === "summary" && (
          <div className="space-y-4 animate-[fade-in_0.35s_ease-out_forwards]">
            {/* Overview Section */}
            <div className="card-flat p-4">
              <button
                onClick={() => setOverviewExpanded(!overviewExpanded)}
                className="w-full flex items-center justify-between cursor-pointer"
              >
                <div className="flex items-center space-x-2.5">
                  <div className="w-7 h-7 rounded-lg bg-brand-purple-bg flex items-center justify-center">
                    <Sparkles className="w-3.5 h-3.5 text-brand-purple" />
                  </div>
                  <h3 className="text-sm font-bold text-text-primary">Overview</h3>
                </div>
                {overviewExpanded ? (
                  <ChevronUp className="w-4 h-4 text-text-muted" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-text-muted" />
                )}
              </button>

              {overviewExpanded && (
                <p className="mt-3 text-sm text-text-secondary leading-relaxed">
                  The team discussed project progress, highlighting near-completion of backend and
                  frontend development. They addressed challenges in integrating a third-party API. Action
                  items include finalizing authentication, UI designs, and testing. Next step: mid-week
                  progress check-in.
                </p>
              )}
            </div>

            {/* Key Points Section */}
            <div className="card-flat p-4">
              <button
                onClick={() => setKeyPointsExpanded(!keyPointsExpanded)}
                className="w-full flex items-center justify-between cursor-pointer"
              >
                <div className="flex items-center space-x-2.5">
                  <div className="w-7 h-7 rounded-lg bg-brand-purple-bg flex items-center justify-center">
                    <ListChecks className="w-3.5 h-3.5 text-brand-purple" />
                  </div>
                  <h3 className="text-sm font-bold text-text-primary">Key points</h3>
                </div>
                {keyPointsExpanded ? (
                  <ChevronUp className="w-4 h-4 text-text-muted" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-text-muted" />
                )}
              </button>

              {keyPointsExpanded && (
                <div className="mt-4 grid grid-cols-2 gap-4">
                  {/* Project progress */}
                  <div>
                    <h4 className="text-xs font-bold text-text-primary mb-2.5">Project progress</h4>
                    <ul className="space-y-2 text-xs text-text-secondary leading-relaxed">
                      <li className="flex items-start space-x-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-brand-purple mt-1.5 flex-shrink-0"></span>
                        <span>Backend development progressing well, with significant contributions from Jane Smith.</span>
                      </li>
                      <li className="flex items-start space-x-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-brand-purple mt-1.5 flex-shrink-0"></span>
                        <span>Frontend dashboard redesign nearing completion, ready for testing.</span>
                      </li>
                      <li className="flex items-start space-x-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-brand-purple mt-1.5 flex-shrink-0"></span>
                        <span>Positive feedback received on UI designs by Sarah Lee.</span>
                      </li>
                    </ul>
                  </div>

                  {/* Challenges faced */}
                  <div>
                    <h4 className="text-xs font-bold text-text-primary mb-2.5">Challenges faced</h4>
                    <ul className="space-y-2 text-xs text-text-secondary leading-relaxed">
                      <li className="flex items-start space-x-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-brand-purple mt-1.5 flex-shrink-0"></span>
                        <span>Difficulty integrating a third-party API for geolocation services.</span>
                      </li>
                      <li className="flex items-start space-x-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-brand-purple mt-1.5 flex-shrink-0"></span>
                        <span>Discussion on potential solutions and collaborative efforts to overcome this obstacle.</span>
                      </li>
                    </ul>
                  </div>
                </div>
              )}
            </div>

            {/* Action Items + Next Steps Grid */}
            <div className="grid grid-cols-2 gap-4">
              {/* Action items */}
              <div className="card-flat p-4">
                <h4 className="text-xs font-bold text-text-primary mb-3">Action items</h4>
                <div className="space-y-3">
                  <div>
                    <div className="flex items-center space-x-2 mb-1.5">
                      <div className="avatar-ring bg-blue-500 w-6 h-6 text-[10px]">J</div>
                      <span className="text-xs font-semibold text-text-primary">Jane</span>
                      <span className="bg-blue-100 text-blue-600 text-[10px] font-bold px-1.5 py-0.5 rounded">1</span>
                    </div>
                    <ul className="ml-8 space-y-1">
                      <li className="text-xs text-text-secondary flex items-start space-x-1.5">
                        <span className="w-1 h-1 rounded-full bg-text-muted mt-1.5 flex-shrink-0"></span>
                        <span>Backend development tasks (authentication)</span>
                      </li>
                    </ul>
                  </div>
                  <div>
                    <div className="flex items-center space-x-2">
                      <div className="avatar-ring bg-green-500 w-6 h-6 text-[10px]">M</div>
                      <span className="text-xs font-semibold text-text-primary">Michael</span>
                      <span className="bg-green-100 text-green-600 text-[10px] font-bold px-1.5 py-0.5 rounded">1</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Next steps */}
              <div className="card-flat p-4">
                <h4 className="text-xs font-bold text-text-primary mb-3">Next steps</h4>
                <ul className="space-y-2 text-xs text-text-secondary leading-relaxed">
                  <li className="flex items-start space-x-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-brand-purple mt-1.5 flex-shrink-0"></span>
                    <span>Mid-week check-in scheduled to review progress and address any emerging issues.</span>
                  </li>
                  <li className="flex items-start space-x-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-brand-purple mt-1.5 flex-shrink-0"></span>
                    <span>Clear roadmap established for the week ahead, ensuring continued collaboration and project advancement.</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        )}

        {activeTab === "transcript" && (
          <div className="animate-[fade-in_0.35s_ease-out_forwards] space-y-3">
            <div className="card-flat p-4">
              <p className="text-xs text-text-muted uppercase tracking-wider font-semibold mb-3">Full Transcript</p>
              <div className="space-y-4">
                {[
                  { name: "John Doe", time: "0:00", text: "Good afternoon everyone. Let's get started with our weekly sync. I'd like to go around the room and get updates from each team." },
                  { name: "Jane Smith", time: "0:45", text: "Sure! The backend authentication module is about 90% complete. I've implemented the JWT token flow and we're just finishing up the refresh token logic." },
                  { name: "Alex Brown", time: "1:30", text: "On the QA front, I've been running integration tests on the API endpoints. Found a few edge cases with the geolocation service that need attention." },
                  { name: "Michael Johnson", time: "2:15", text: "The frontend dashboard redesign is coming along nicely. I've implemented the new card layout and the data visualization components are rendering correctly." },
                  { name: "Sarah Lee", time: "3:00", text: "The UI designs got positive feedback from the stakeholders. I've made some minor adjustments based on their comments about the color scheme." },
                ].map((entry, i) => (
                  <div key={i} className="flex space-x-3 group">
                    <span className="text-[10px] text-text-muted font-mono mt-0.5 w-8 flex-shrink-0">{entry.time}</span>
                    <div>
                      <span className="text-xs font-semibold text-brand-purple">{entry.name}</span>
                      <p className="text-xs text-text-secondary leading-relaxed mt-0.5">{entry.text}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === "notes" && (
          <div className="animate-[fade-in_0.35s_ease-out_forwards]">
            <div className="card-flat p-4 min-h-[300px]">
              <p className="text-xs text-text-muted uppercase tracking-wider font-semibold mb-3">Meeting Notes</p>
              <div className="text-sm text-text-secondary leading-relaxed space-y-2">
                <p>• Team alignment on Q3 objectives confirmed</p>
                <p>• Backend authentication nearing completion (JWT + refresh tokens)</p>
                <p>• Geolocation API integration blockers identified — need to evaluate alternative providers</p>
                <p>• Frontend dashboard redesign approved by stakeholders</p>
                <p>• Next check-in scheduled for Wednesday</p>
              </div>
            </div>
          </div>
        )}

        {activeTab === "snippets" && (
          <div className="animate-[fade-in_0.35s_ease-out_forwards]">
            <div className="card-flat p-4 min-h-[200px]">
              <p className="text-xs text-text-muted uppercase tracking-wider font-semibold mb-3">Saved Snippets</p>
              <div className="space-y-3">
                {[
                  { speaker: "Jane Smith", text: "The backend authentication module is about 90% complete.", time: "0:45" },
                  { speaker: "Alex Brown", text: "Found a few edge cases with the geolocation service that need attention.", time: "1:30" },
                ].map((snippet, i) => (
                  <div key={i} className="p-3 bg-brand-purple-bg rounded-lg border border-brand-purple-border">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-semibold text-brand-purple">{snippet.speaker}</span>
                      <span className="text-[10px] text-text-muted font-mono">{snippet.time}</span>
                    </div>
                    <p className="text-xs text-text-secondary leading-relaxed">"{snippet.text}"</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
