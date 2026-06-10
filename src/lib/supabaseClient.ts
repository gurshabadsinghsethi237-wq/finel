import { createClient } from "@supabase/supabase-js";

// Standard fallback placeholders
const DEFAULT_URL = "";
const DEFAULT_KEY = "";

let cachedClient: any = null;
let cachedUrl = "";
let cachedKey = "";

// Safe noop client when Supabase is not configured
const noopClient = {
  from: () => ({
    select: () => ({ limit: () => ({ single: () => Promise.resolve({ data: null, error: { message: "Supabase not configured" } }) }), eq: () => ({ single: () => Promise.resolve({ data: null, error: { message: "Supabase not configured" } }) }), in: () => ({ order: () => ({ limit: () => ({ single: () => Promise.resolve({ data: null, error: { message: "Supabase not configured" } }) }) }) }), single: () => Promise.resolve({ data: null, error: { message: "Supabase not configured" } }) }),
    update: () => ({ eq: () => Promise.resolve({ data: null, error: { message: "Supabase not configured" } }) }),
    insert: () => Promise.resolve({ data: null, error: { message: "Supabase not configured" } }),
  }),
  channel: () => ({ on: () => ({ subscribe: () => {} }), subscribe: () => {} }),
  removeChannel: () => {},
};

export function getSupabaseClient(customUrl?: string, customAnonKey?: string) {
  if (typeof window === "undefined") {
    const u = customUrl || DEFAULT_URL;
    const k = customAnonKey || DEFAULT_KEY;
    if (!u || !k) return noopClient as any;
    return createClient(u, k);
  }

  let localUrl = customUrl;
  let localKey = customAnonKey;

  if (!localUrl || !localKey) {
    try {
      const stored = localStorage.getItem("vortex_pipeline_config");
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed.supabaseUrl) localUrl = parsed.supabaseUrl;
        if (parsed.supabaseAnonKey) localKey = parsed.supabaseAnonKey;
      }
    } catch (e) {
      // ignore
    }
  }

  const url = localUrl || DEFAULT_URL;
  const key = localKey || DEFAULT_KEY;

  // Don't attempt to create a real client with empty credentials
  if (!url || !key) {
    return noopClient as any;
  }

  if (cachedClient && cachedUrl === url && cachedKey === key) {
    return cachedClient;
  }

  cachedUrl = url;
  cachedKey = key;
  cachedClient = createClient(url, key);
  return cachedClient;
}

export const supabase = getSupabaseClient();
