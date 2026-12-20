import { createClient } from "@supabase/supabase-js";

let cloudflareEnvPromise: Promise<Record<string, unknown> | undefined> | undefined;

async function cloudflareEnv(): Promise<Record<string, unknown> | undefined> {
  if (!cloudflareEnvPromise) {
    cloudflareEnvPromise = (async () => {
      try {
        const workersModule = "cloudflare:workers";
        const workers = await import(/* @vite-ignore */ workersModule);
        return workers.env;
      } catch {
        return undefined;
      }
    })();
  }
  return cloudflareEnvPromise;
}

export async function getServerEnv(key: string, runtimeEnv?: unknown): Promise<string | undefined> {
  if (typeof process !== "undefined") {
    const processValue = process.env[key];
    if (processValue) return processValue;
  }

  const workerValue = (await cloudflareEnv())?.[key];
  if (typeof workerValue === "string" && workerValue) return workerValue;

  if (typeof runtimeEnv === "object" && runtimeEnv !== null && key in runtimeEnv) {
    const runtimeValue = (runtimeEnv as Record<string, unknown>)[key];
    if (typeof runtimeValue === "string" && runtimeValue) return runtimeValue;
  }

  return undefined;
}

export async function createSupabaseAdmin(runtimeEnv?: unknown) {
  const [supabaseUrl, viteSupabaseUrl, secretKey] = await Promise.all([
    getServerEnv("SUPABASE_URL", runtimeEnv),
    getServerEnv("VITE_SUPABASE_URL", runtimeEnv),
    getServerEnv("SUPABASE_SECRET_KEY", runtimeEnv),
  ]);
  const url = supabaseUrl || viteSupabaseUrl;
  if (!url || !secretKey) {
    throw new Error("Supabase administrativo não configurado no ambiente do servidor.");
  }

  return createClient(url, secretKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
