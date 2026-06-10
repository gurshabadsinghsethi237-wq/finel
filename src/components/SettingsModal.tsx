"use client";

import React, { useState, useEffect } from "react";
import { X, Server, Key, Shield, RefreshCw } from "lucide-react";

interface SettingsConfig {
  n8nResearchWebhookUrl: string;
  n8nWebhookUrl: string;
  n8nPublishWebhookUrl: string;
  supabaseUrl: string;
  supabaseAnonKey: string;
}

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (config: SettingsConfig) => void;
}

const DEFAULT_CONFIG: SettingsConfig = {
  n8nResearchWebhookUrl: "http://localhost:5678/webhook/research-trigger",
  n8nWebhookUrl: "http://localhost:5678/webhook/video-render-trigger",
  n8nPublishWebhookUrl: "http://localhost:5678/webhook/publish-trigger",
  supabaseUrl: "",
  supabaseAnonKey: ""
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-sm transition-all">
      <div className="bg-white w-full max-w-lg rounded-2xl border border-space-700 overflow-hidden shadow-2xl">
        
        {/* Header */}
        <div className="px-6 py-4 bg-space-900 border-b border-space-700/60 flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <div className="p-1.5 rounded-lg bg-brand-purple-bg text-brand-purple border border-brand-purple-border">
              <Shield className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-text-primary">Pipeline Configuration</h3>
              <p className="text-[11px] text-text-muted">Connect automation webhooks and database endpoints</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-space-800 text-text-muted hover:text-text-primary transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Form */}
        <form onSubmit={handleSave} className="p-6 space-y-4 text-sm">
          
          {showSavedToast ? (
            <div className="py-8 flex flex-col items-center justify-center text-center space-y-2 text-emerald-600">
              <span className="w-10 h-10 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center">
                <Check className="w-5 h-5" />
              </span>
              <p className="text-sm font-bold">Configuration Saved!</p>
              <p className="text-xs text-text-muted">Settings persisted in local storage.</p>
            </div>
          ) : (
            <>
              {/* n8n Research Webhook URL */}
              <div className="space-y-1.5">
                <label className="text-xs text-text-secondary font-medium flex items-center space-x-1.5">
                  <Server className="w-3.5 h-3.5 text-brand-purple" />
                  <span>n8n Research Webhook URL</span>
                </label>
                <input
                  type="url"
                  value={config.n8nResearchWebhookUrl || ""}
                  onChange={(e) => setConfig({ ...config, n8nResearchWebhookUrl: e.target.value })}
                  placeholder="http://localhost:5678/webhook/research..."
                  className="input-field"
                  required
                />
              </div>

              {/* n8n Render Webhook URL */}
              <div className="space-y-1.5">
                <label className="text-xs text-text-secondary font-medium flex items-center space-x-1.5">
                  <Server className="w-3.5 h-3.5 text-brand-purple" />
                  <span>n8n Render Webhook URL</span>
                </label>
                <input
                  type="url"
                  value={config.n8nWebhookUrl}
                  onChange={(e) => setConfig({ ...config, n8nWebhookUrl: e.target.value })}
                  placeholder="http://localhost:5678/webhook/video-render..."
                  className="input-field"
                  required
                />
              </div>

              {/* n8n Publish Webhook URL */}
              <div className="space-y-1.5">
                <label className="text-xs text-text-secondary font-medium flex items-center space-x-1.5">
                  <Server className="w-3.5 h-3.5 text-brand-purple" />
                  <span>n8n Publish Webhook URL</span>
                </label>
                <input
                  type="url"
                  value={config.n8nPublishWebhookUrl || ""}
                  onChange={(e) => setConfig({ ...config, n8nPublishWebhookUrl: e.target.value })}
                  placeholder="http://localhost:5678/webhook/publish-trigger"
                  className="input-field"
                  required
                />
              </div>

              {/* Supabase URL */}
              <div className="space-y-1.5">
                <label className="text-xs text-text-secondary font-medium flex items-center space-x-1.5">
                  <Server className="w-3.5 h-3.5 text-brand-purple" />
                  <span>Supabase Project URL</span>
                </label>
                <input
                  type="url"
                  value={config.supabaseUrl || ""}
                  onChange={(e) => setConfig({ ...config, supabaseUrl: e.target.value })}
                  placeholder="https://your-project.supabase.co"
                  className="input-field"
                  required
                />
              </div>

              {/* Supabase Anon Key */}
              <div className="space-y-1.5">
                <label className="text-xs text-text-secondary font-medium flex items-center space-x-1.5">
                  <Key className="w-3.5 h-3.5 text-brand-purple" />
                  <span>Supabase Anon Key</span>
                </label>
                <input
                  type="password"
                  value={config.supabaseAnonKey || ""}
                  onChange={(e) => setConfig({ ...config, supabaseAnonKey: e.target.value })}
                  placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                  className="input-field"
                  required
                />
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-between pt-4 border-t border-space-800 mt-6">
                <button
                  type="button"
                  onClick={handleReset}
                  className="flex items-center space-x-1.5 text-text-muted hover:text-text-primary font-medium text-xs transition-colors cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Reset Defaults</span>
                </button>
                
                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 rounded-xl border border-space-700 text-text-secondary hover:text-text-primary hover:border-space-600 transition-all cursor-pointer font-medium text-sm"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl bg-brand-purple hover:bg-brand-purple/90 text-white font-bold transition-all cursor-pointer text-sm shadow-md shadow-brand-purple/15"
                  >
                    Save Config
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
