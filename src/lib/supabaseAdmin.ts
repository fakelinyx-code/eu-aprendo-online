import { createClient } from "@supabase/supabase-js";

export function readServerEnv(name: string, runtimeEnv?: unknown): string | undefined {
  if (typeof runtimeEnv === "object" && runtimeEnv !== null && name in runtimeEnv) {
    const value = (runtimeEnv as Record<string, unknown>)[name];
    if (typeof value === "string" && value) return value;
  }

  if (typeof process !== "undefined") {
    const value = process.env[name];
    if (value) return value;
  }

  return undefined;
}

export function createSupabaseAdmin(runtimeEnv?: unknown) {
  const url = readServerEnv("VITE_SUPABASE_URL", runtimeEnv);
  const secretKey = readServerEnv("SUPABASE_SECRET_KEY", runtimeEnv);
  if (!url || !secretKey) {
    throw new Error("Supabase administrativo não configurado no ambiente do servidor.");
  }

  return createClient(url, secretKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
