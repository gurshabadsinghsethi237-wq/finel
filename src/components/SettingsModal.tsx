"use client";

import React, { useState, useEffect } from "react";
import { X, Server, Key, Play, Shield, RefreshCw } from "lucide-react";

interface SettingsConfig {
  n8nWebhookUrl: string;
  supabaseUrl: string;
  supabaseAnonKey: string;
}

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (config: SettingsConfig) => void;
}

const DEFAULT_CONFIG: SettingsConfig = {
  n8nWebhookUrl: "http://localhost:5678/webhook/video-render-trigger",
  supabaseUrl: "https://placeholder-url.supabase.co",
  supabaseAnonKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.placeholder-key"
};

export default function SettingsModal({ isOpen, onClose, onSave }: SettingsModalProps) {
  const [config, setConfig] = useState<SettingsConfig>(DEFAULT_CONFIG);
  const [showSavedToast, setShowSavedToast] = useState(false);

  // Load from localStorage on mount
  useEffect(() => {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("vortex_pipeline_config");
      if (stored) {
        try {
          setConfig(JSON.parse(stored));
        } catch (e) {
          // ignore
        }
      }
    }
  }, [isOpen]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    localStorage.setItem("vortex_pipeline_config", JSON.stringify(config));
    onSave(config);
    setShowSavedToast(true);
    setTimeout(() => {
      setShowSavedToast(false);
      onClose();
    }, 1200);
  };

  const handleReset = () => {
    setConfig(DEFAULT_CONFIG);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md transition-all">
      <div className="glass-panel w-full max-w-lg rounded-2xl border border-space-700 overflow-hidden shadow-2xl animate-float-slow">
        
        {/* Header */}
        <div className="px-6 py-4 bg-space-900 border-b border-space-700/60 flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <div className="p-1.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              <Shield className="w-4.5 h-4.5" />
            </div>
            <div>
              <h3 className="text-xs font-black uppercase tracking-widest text-white">PIPELINE CONTROL NODE</h3>
              <p className="text-[10px] text-gray-500 font-mono">Connect local automation webhooks and DB endpoints</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-space-800 text-gray-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Form */}
        <form onSubmit={handleSave} className="p-6 space-y-4 font-mono text-xs text-gray-300">
          
          {showSavedToast ? (
            <div className="py-8 flex flex-col items-center justify-center text-center space-y-2 text-emerald-400">
              <span className="w-8 h-8 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
                <Check className="w-4 h-4" />
              </span>
              <p className="text-xs font-bold uppercase tracking-wider">Parameters Committed!</p>
              <p className="text-[10px] text-gray-500">Persisted locally in the sandbox container.</p>
            </div>
          ) : (
            <>
              {/* n8n URL */}
              <div className="space-y-1.5">
                <label className="text-[10px] text-gray-400 flex items-center space-x-1.5">
                  <Server className="w-3.5 h-3.5 text-indigo-400" />
                  <span>n8n TRIGGER WEBHOOK URL</span>
                </label>
                <input
                  type="url"
                  value={config.n8nWebhookUrl}
                  onChange={(e) => setConfig({ ...config, n8nWebhookUrl: e.target.value })}
                  placeholder="http://localhost:5678/webhook/..."
                  className="w-full bg-space-950 border border-space-700 rounded-lg p-2.5 text-white focus:outline-none focus:border-indigo-500/50"
                  required
                />
              </div>

              {/* Supabase URL */}
              <div className="space-y-1.5">
                <label className="text-[10px] text-gray-400 flex items-center space-x-1.5">
                  <Server className="w-3.5 h-3.5 text-indigo-400" />
                  <span>SUPABASE PROJECT URL</span>
                </label>
                <input
                  type="url"
                  value={config.supabaseUrl || ""}
                  onChange={(e) => setConfig({ ...config, supabaseUrl: e.target.value })}
                  placeholder="https://your-project.supabase.co"
                  className="w-full bg-space-950 border border-space-700 rounded-lg p-2.5 text-white focus:outline-none focus:border-indigo-500/50"
                  required
                />
              </div>

              {/* Supabase Anon Key */}
              <div className="space-y-1.5">
                <label className="text-[10px] text-gray-400 flex items-center space-x-1.5">
                  <Key className="w-3.5 h-3.5 text-indigo-400" />
                  <span>SUPABASE ANON KEY</span>
                </label>
                <input
                  type="password"
                  value={config.supabaseAnonKey || ""}
                  onChange={(e) => setConfig({ ...config, supabaseAnonKey: e.target.value })}
                  placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.anon-key"
                  className="w-full bg-space-950 border border-space-700 rounded-lg p-2.5 text-white focus:outline-none focus:border-indigo-500/50"
                  required
                />
              </div>

              {/* Bottom footer button states */}
              <div className="flex items-center justify-between pt-4 border-t border-space-700/60 mt-6">
                <button
                  type="button"
                  onClick={handleReset}
                  className="flex items-center space-x-1 text-gray-500 hover:text-gray-300 font-bold transition-colors cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>RESET DEFAULTS</span>
                </button>
                
                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 rounded-lg bg-space-850 border border-space-700 hover:border-space-600 text-gray-400 hover:text-white transition-all cursor-pointer font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-black transition-all cursor-pointer"
                  >
                    SAVE CONFIG
                  </button>
                </div>
              </div>
            </>
          )}

        </form>

      </div>
    </div>
  );
}

// Simple internal checkmark SVG inside settings modal
function Check(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={3}
      stroke="currentColor"
      className="w-4 h-4"
      {...props}
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
    </svg>
  );
}
