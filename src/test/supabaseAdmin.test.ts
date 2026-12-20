import { afterEach, describe, expect, it, vi } from "vitest";

import { getServerEnv } from "@/lib/supabaseAdmin";

describe("getServerEnv", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("prioriza process.env sobre o ambiente do runtime", async () => {
    vi.stubEnv("APP_URL", "https://process.example");

    await expect(getServerEnv("APP_URL", { APP_URL: "https://runtime.example" })).resolves.toBe(
      "https://process.example",
    );
  });

  it("usa o ambiente do runtime quando process.env está vazio", async () => {
    vi.stubEnv("APP_URL", "");

    await expect(getServerEnv("APP_URL", { APP_URL: "https://runtime.example" })).resolves.toBe(
      "https://runtime.example",
    );
  });
});
