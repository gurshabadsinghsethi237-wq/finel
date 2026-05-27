"use client";

import React, { useEffect, useRef } from "react";
import { Terminal, CheckCircle2, Play, Circle, Loader2, Sparkles, Server } from "lucide-react";

export interface LogLine {
  timestamp: string;
  level: "INFO" | "SUCCESS" | "WARN" | "ERROR";
  source: string;
  message: string;
}

interface AssemblyLineProps {
  currentStep: number; // 0: Idle, 1: Scripting, 2: Editing Assets, 3: Rendering Video, 4: Complete
  progress: number; // 0 - 100
  logs: LogLine[];
  isGenerating: boolean;
}

export default function AssemblyLine({ currentStep, progress, logs, isGenerating }: AssemblyLineProps) {
  const terminalEndRef = useRef<HTMLDivElement>(null);

  // Auto scroll logs
  useEffect(() => {
    if (terminalEndRef.current) {
      terminalEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [logs]);

  const steps = [
    { id: 1, name: "Scripting", desc: "Gemini narrative generation", phase: 1 },
    { id: 2, name: "Editing Assets", desc: "Postgres B-roll search", phase: 2 },
    { id: 3, name: "Rendering Video", desc: "FFmpeg pipeline compile", phase: 3 },
    { id: 4, name: "Complete", desc: "Final vertical render ready", phase: 4 },
  ];

  return (
    <div className="glass-panel rounded-2xl border border-space-700 p-6 flex flex-col h-full shadow-xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center space-x-2.5">
          <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <Server className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white tracking-wide">THE ASSEMBLY LINE</h2>
            <p className="text-xs text-gray-400">Automated rendering pipeline status</p>
          </div>
        </div>
        
        {isGenerating && (
          <div className="flex items-center space-x-1.5 px-2.5 py-1 rounded bg-indigo-500/10 border border-indigo-500/20 text-[10px] text-indigo-300 font-mono animate-pulse">
            <span>PIPELINE RUNNING</span>
          </div>
        )}
      </div>

      {/* Progress metrics */}
      <div className="grid grid-cols-3 gap-4 mb-6 bg-space-900/60 rounded-xl border border-space-700/80 p-4">
        <div>
          <p className="text-[10px] font-mono text-gray-500 uppercase tracking-widest">Global Progress</p>
          <p className="text-xl font-black text-white mt-0.5 tracking-tight">
            {progress}%
          </p>
        </div>
        <div>
          <p className="text-[10px] font-mono text-gray-500 uppercase tracking-widest">Active Station</p>
          <p className="text-xs font-bold text-indigo-300 mt-1 line-clamp-1">
            {currentStep === 0 && "System Idle"}
            {currentStep === 1 && "Scripting [Gemini]"}
            {currentStep === 2 && "Editing Assets [Database]"}
            {currentStep === 3 && "Rendering Video [Server]"}
            {currentStep === 4 && "Complete - QC Review"}
          </p>
        </div>
        <div>
          <p className="text-[10px] font-mono text-gray-500 uppercase tracking-widest">Engine Pipeline</p>
          <p className="text-xs font-bold text-emerald-400 mt-1 flex items-center space-x-1">
            <span className={`w-1.5 h-1.5 rounded-full bg-emerald-400 ${isGenerating ? "animate-ping" : ""}`}></span>
            <span>{isGenerating ? "Active Rendering" : "Operational"}</span>
          </p>
        </div>
      </div>

      {/* Master Progress Bar */}
      <div className="relative w-full h-2.5 bg-space-900 rounded-full mb-6 border border-space-700/60 overflow-hidden">
        <div
          className="absolute top-0 left-0 h-full bg-gradient-to-r from-indigo-500 via-violet-500 to-emerald-400 rounded-full transition-all duration-500 ease-out shadow-lg"
          style={{ width: `${progress}%` }}
        />
        {/* Glow behind the progress bar */}
        <div
          className="absolute top-0 left-0 h-full bg-indigo-500 filter blur-sm opacity-50 rounded-full transition-all duration-500 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 flex-grow items-stretch">
        
        {/* Left Column: Progress timeline & Stepper */}
        <div className="lg:col-span-5 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            {steps.map((step) => {
              const isDone = currentStep > step.phase || (currentStep === 4 && step.phase === 4);
              const isActive = currentStep === step.phase;
              const isPending = currentStep < step.phase;

              return (
                <div
                  key={step.id}
                  className={`flex items-center justify-between p-3.5 rounded-xl border transition-all ${
                    isActive
                      ? "bg-indigo-500/10 border-indigo-500/40 text-white shadow-md shadow-indigo-500/5"
                      : isDone
                      ? "bg-space-900/60 border-emerald-500/20 text-gray-300"
                      : "bg-space-900/20 border-space-800 text-gray-600"
                  }`}
                >
                  <div className="flex items-center space-x-3.5">
                    {/* Step Indicator Icons */}
                    <div>
                      {isDone ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                      ) : isActive ? (
                        <Loader2 className="w-5 h-5 text-indigo-400 animate-spin" />
                      ) : (
                        <Circle className="w-5 h-5 text-space-700" />
                      )}
                    </div>
                    
                    <div>
                      <h3 className={`text-xs font-bold ${isActive ? "text-white" : isDone ? "text-gray-200" : "text-gray-500"}`}>
                        {step.name}
                      </h3>
                      <p className="text-[10px] text-gray-500 font-mono mt-0.5">{step.desc}</p>
                    </div>
                  </div>

                  <div className="text-[10px] font-mono">
                    {isDone && <span className="text-emerald-400 font-semibold">DONE</span>}
                    {isActive && <span className="text-indigo-400 font-bold animate-pulse">PROCESSING</span>}
                    {isPending && <span className="text-gray-600">WAITING</span>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Technical Logs Console Terminal */}
        <div className="lg:col-span-7 flex flex-col h-full min-h-[360px]">
          <div className="flex-grow flex flex-col bg-space-950 border border-space-700/80 rounded-xl overflow-hidden font-mono text-xs h-full">
            {/* Terminal Header */}
            <div className="bg-space-900 px-4 py-2.5 border-b border-space-700/60 flex items-center justify-between text-gray-400 text-[10px]">
              <div className="flex items-center space-x-2">
                <Terminal className="w-3.5 h-3.5 text-indigo-400" />
                <span className="font-bold tracking-wider uppercase text-gray-300">CONSOLE OUT // LOG_STREAM</span>
              </div>
              <span className="text-[9px] text-gray-500">n8n_agent_pipe</span>
            </div>

            {/* Terminal logs list */}
            <div className="flex-grow p-4 overflow-y-auto space-y-2 max-h-[380px] select-text h-[380px]">
              {logs.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-16 text-gray-600">
                  <Terminal className="w-8 h-8 mb-2 opacity-30 text-gray-500" />
                  <p className="text-[10px] uppercase tracking-widest font-bold">PIPELINE STANDBY</p>
                  <p className="text-[9px] mt-1 font-mono">Run launchpad trigger to pipe logs.</p>
                </div>
              ) : (
                logs.map((log, idx) => {
                  let levelColor = "text-gray-400";
                  if (log.level === "SUCCESS") levelColor = "text-emerald-400 font-semibold";
                  if (log.level === "WARN") levelColor = "text-amber-400";
                  if (log.level === "ERROR") levelColor = "text-rose-500 font-bold";

                  let sourceColor = "text-indigo-400";
                  if (log.source.includes("GEMINI")) sourceColor = "text-violet-400";
                  if (log.source.includes("FFMPEG")) sourceColor = "text-cyan-400";
                  if (log.source.includes("ELEVEN")) sourceColor = "text-teal-400";

                  return (
                    <div key={idx} className="leading-5 hover:bg-space-900/40 px-1 rounded transition-colors text-[11px]">
                      <span className="text-gray-600 mr-2">[{log.timestamp}]</span>
                      <span className={`${sourceColor} font-semibold mr-1.5`}>{log.source}:</span>
                      <span className={`${levelColor} mr-1.5`}>[{log.level}]</span>
                      <span className="text-gray-300">{log.message}</span>
                    </div>
                  );
                })
              )}
              <div ref={terminalEndRef} />
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
