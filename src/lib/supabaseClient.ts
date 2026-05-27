import { createClient } from "@supabase/supabase-js";

// Standard fallback placeholders
const DEFAULT_URL = "https://placeholder-url.supabase.co";
const DEFAULT_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.placeholder-key";

let cachedClient: any = null;
let cachedUrl = "";
let cachedKey = "";

export function getSupabaseClient(customUrl?: string, customAnonKey?: string) {
  if (typeof window === "undefined") {
    return createClient(customUrl || DEFAULT_URL, customAnonKey || DEFAULT_KEY);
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

  if (cachedClient && cachedUrl === url && cachedKey === key) {
    return cachedClient;
  }

  cachedUrl = url;
  cachedKey = key;
  cachedClient = createClient(url, key);
  return cachedClient;
}

export const supabase = getSupabaseClient();
