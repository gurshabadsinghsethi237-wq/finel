"use client";

import React, { useEffect, useRef } from "react";
import { Terminal, CheckCircle2, Circle, Loader2, Server, AlertCircle } from "lucide-react";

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
  pipelineError?: string | null;
}

export default function AssemblyLine({ currentStep, progress, logs, isGenerating, pipelineError }: AssemblyLineProps) {
  const terminalEndRef = useRef<HTMLDivElement>(null);

  // Auto scroll logs
  useEffect(() => {
    if (terminalEndRef.current) {
      terminalEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [logs]);

  const steps = [
    { id: 1, name: "Scripting", desc: "Gemini narrative generation", phase: 1 },
    { id: 2, name: "Editing Assets", desc: "Pexels API B-roll search", phase: 2 },
    { id: 3, name: "Rendering Video", desc: "FFmpeg pipeline compile", phase: 3 },
    { id: 4, name: "Complete", desc: "Final vertical render ready", phase: 4 },
  ];

  return (
    <div className="flex flex-col h-full space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between flex-shrink-0">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-green-50 flex items-center justify-center border border-green-200">
            <Server className="w-5 h-5 text-green-600" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-text-primary tracking-tight">The Assembly Line</h2>
            <p className="text-xs text-text-muted">Automated rendering pipeline status</p>
          </div>
        </div>
        
        {isGenerating && (
          <div className="flex items-center space-x-2 px-3 py-1.5 rounded-lg bg-brand-purple-bg border border-brand-purple-border">
            <Loader2 className="w-3.5 h-3.5 text-brand-purple animate-spin" />
            <span className="text-xs font-semibold text-brand-purple">Pipeline Running</span>
          </div>
        )}
      </div>

      {/* Progress Metrics Row */}
      <div className="grid grid-cols-3 gap-4 flex-shrink-0">
        <div className="card-flat p-4">
          <p className="text-[10px] font-semibold text-text-muted uppercase tracking-wider">Global Progress</p>
          <p className="text-2xl font-black text-text-primary mt-1 tracking-tight">
            {progress}%
          </p>
        </div>
        <div className="card-flat p-4">
          <p className="text-[10px] font-semibold text-text-muted uppercase tracking-wider">Active Station</p>
          <p className="text-xs font-bold text-brand-purple mt-2 line-clamp-1">
            {currentStep === 0 && "System Idle"}
            {currentStep === 1 && "Scripting [Gemini]"}
            {currentStep === 2 && "Editing Assets [Pexels]"}
            {currentStep === 3 && "Rendering Video [FFmpeg]"}
            {currentStep === 4 && "Complete — QC Review"}
          </p>
        </div>
        <div className="card-flat p-4">
          <p className="text-[10px] font-semibold text-text-muted uppercase tracking-wider">Engine Pipeline</p>
          {pipelineError ? (
            <p className="text-xs font-bold text-red-500 mt-2 flex items-center space-x-1.5">
              <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></span>
              <span>Failure Logged</span>
            </p>
          ) : (
            <p className="text-xs font-bold text-green-600 mt-2 flex items-center space-x-1.5">
              <span className={`w-2 h-2 rounded-full bg-green-500 ${isGenerating ? "animate-ping" : ""}`}></span>
              <span>{isGenerating ? "Active Rendering" : "Operational"}</span>
            </p>
          )}
        </div>
      </div>

      {/* Master Progress Bar */}
      <div className="relative w-full h-2.5 bg-space-900 rounded-full overflow-hidden border border-space-700/60 flex-shrink-0">
        <div
          className="absolute top-0 left-0 h-full bg-gradient-to-r from-brand-purple via-purple-400 to-green-500 rounded-full transition-all duration-700 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Content Grid: Steps + Logs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 flex-grow min-h-0">
        
        {/* Left Column: Stepper */}
        <div className="lg:col-span-5 flex flex-col space-y-2.5">
          {steps.map((step) => {
            const isDone = currentStep > step.phase || (currentStep === 4 && step.phase === 4);
            const isActive = currentStep === step.phase;
            const isPending = currentStep < step.phase;
            const isFailed = !!pipelineError && isActive;

            return (
              <div
                key={step.id}
                className={`flex items-center justify-between p-3.5 rounded-xl border transition-all ${
                  isFailed
                    ? "bg-red-50 border-red-200 text-red-600 animate-pulse"
                    : isActive
                    ? "bg-brand-purple-bg border-brand-purple-border text-text-primary shadow-sm shadow-brand-purple/5"
                    : isDone
                    ? "bg-green-50 border-green-200 text-text-secondary"
                    : "bg-space-900/40 border-space-700 text-text-muted"
                }`}
              >
                <div className="flex items-center space-x-3.5">
                  <div>
                    {isFailed ? (
                      <AlertCircle className="w-5 h-5 text-red-500 animate-bounce" />
                    ) : isDone ? (
                      <CheckCircle2 className="w-5 h-5 text-green-500" />
                    ) : isActive ? (
                      <Loader2 className="w-5 h-5 text-brand-purple animate-spin" />
                    ) : (
                      <Circle className="w-5 h-5 text-space-700" />
                    )}
                  </div>
                  
                  <div>
                    <h3 className={`text-xs font-bold ${isFailed ? "text-red-600" : isActive ? "text-text-primary" : isDone ? "text-green-700" : "text-text-muted"}`}>
                      {step.name}
                    </h3>
                    <p className="text-[10px] text-text-muted mt-0.5">{step.desc}</p>
                  </div>
                </div>

                <div className="text-[10px] font-semibold">
                  {isFailed && <span className="text-red-500 font-extrabold">FAILED</span>}
                  {!isFailed && isDone && <span className="text-green-600">DONE</span>}
                  {!isFailed && isActive && <span className="text-brand-purple animate-pulse">PROCESSING</span>}
                  {!isFailed && isPending && <span className="text-text-muted">WAITING</span>}
                </div>
              </div>
            );
          })}
        </div>

        {/* Right Column: Console Log */}
        <div className="lg:col-span-7 flex flex-col min-h-[300px]">
          <div className="flex-grow flex flex-col card-flat overflow-hidden font-mono text-xs">
            {/* Terminal Header */}
            <div className="bg-space-900 px-4 py-2.5 border-b border-space-700 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Terminal className="w-3.5 h-3.5 text-brand-purple" />
                <span className="font-bold tracking-wider uppercase text-text-secondary text-[10px]">Console Log Stream</span>
              </div>
              <span className="text-[9px] text-text-muted">n8n_agent_pipe</span>
            </div>

            {/* Log entries */}
            <div className="flex-grow p-4 overflow-y-auto space-y-1.5 bg-white max-h-[380px]">
              {logs.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-16 text-text-muted">
                  <Terminal className="w-8 h-8 mb-2 opacity-30" />
                  <p className="text-[10px] uppercase tracking-widest font-bold">Pipeline Standby</p>
                  <p className="text-[9px] mt-1">Run launchpad trigger to pipe logs.</p>
                </div>
              ) : (
                logs.map((log, idx) => {
                  let levelColor = "text-text-secondary";
                  if (log.level === "SUCCESS") levelColor = "text-green-600 font-semibold";
                  if (log.level === "WARN") levelColor = "text-amber-600";
                  if (log.level === "ERROR") levelColor = "text-red-500 font-bold";

                  let sourceColor = "text-brand-purple";
                  if (log.source.includes("GEMINI")) sourceColor = "text-violet-500";
                  if (log.source.includes("FFMPEG")) sourceColor = "text-cyan-600";
                  if (log.source.includes("ELEVEN")) sourceColor = "text-teal-600";

                  return (
                    <div key={idx} className="leading-5 hover:bg-space-900/30 px-1 rounded transition-colors text-[11px]">
                      <span className="text-text-muted mr-2">[{log.timestamp}]</span>
                      <span className={`${sourceColor} font-semibold mr-1.5`}>{log.source}:</span>
                      <span className={`${levelColor} mr-1.5`}>[{log.level}]</span>
                      <span className="text-text-secondary">{log.message}</span>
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
