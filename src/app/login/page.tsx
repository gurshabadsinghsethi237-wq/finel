"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Sparkles, KeyRound, User, Loader2, AlertCircle } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ username, password }),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        router.push("/");
        router.refresh(); // Ensure middleware picks up the new cookie
      } else {
        setError(data.error || "Login failed. Please try again.");
      }
    } catch (err) {
      setError("An unexpected error occurred. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-surface-bg text-text-primary items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl shadow-black/5 overflow-hidden border border-space-800">
        
        {/* Header */}
        <div className="p-8 text-center border-b border-space-800/60 bg-space-900/10">
          <div className="w-16 h-16 rounded-2xl bg-brand-purple/10 flex items-center justify-center mx-auto mb-4">
            <Sparkles className="w-8 h-8 text-brand-purple" />
          </div>
          <h1 className="text-2xl font-extrabold text-text-primary tracking-tight">FinelAI Control Center</h1>
          <p className="text-sm text-text-muted mt-2">Secure access for pipeline operations</p>
        </div>

        {/* Login Form */}
        <div className="p-8">
          {error && (
            <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-100 flex items-start space-x-3 text-red-600 animate-[slide-up_0.3s_ease-out]">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <p className="text-sm font-medium">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-text-secondary uppercase tracking-wider flex items-center space-x-2">
                <User className="w-3.5 h-3.5" />
                <span>Admin ID</span>
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="input-field w-full px-4 py-3 rounded-xl border border-space-800 focus:ring-2 focus:ring-brand-purple/20 focus:border-brand-purple outline-none transition-all"
                placeholder="Enter admin ID"
                required
                disabled={isLoading}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-text-secondary uppercase tracking-wider flex items-center space-x-2">
                <KeyRound className="w-3.5 h-3.5" />
                <span>Password</span>
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input-field w-full px-4 py-3 rounded-xl border border-space-800 focus:ring-2 focus:ring-brand-purple/20 focus:border-brand-purple outline-none transition-all"
                placeholder="••••••••"
                required
                disabled={isLoading}
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className={`w-full mt-4 py-3.5 rounded-xl text-sm font-bold flex items-center justify-center space-x-2 transition-all ${
                isLoading
                  ? "bg-space-800 text-text-muted cursor-not-allowed"
                  : "bg-brand-purple text-white hover:bg-brand-purple/90 shadow-lg shadow-brand-purple/25"
              }`}
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Authenticating...</span>
                </>
              ) : (
                <span>Access Pipeline</span>
              )}
            </button>
          </form>
        </div>
      </div>
      
      <p className="text-xs text-text-muted mt-8 font-medium">
        &copy; {new Date().getFullYear()} FinelAI Video Engine. All rights reserved.
      </p>
    </div>
  );
}
