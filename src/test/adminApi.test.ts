import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  createSupabaseAdmin: vi.fn(),
  email: "student@example.com",
}));

vi.mock("@/lib/supabaseAdmin", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/supabaseAdmin")>();
  return { ...actual, createSupabaseAdmin: mocks.createSupabaseAdmin };
});

import { handleAdminApi } from "@/lib/adminApi.server";

function criarAdminFake() {
  const query = {
    select: vi.fn(),
    eq: vi.fn(),
    ilike: vi.fn(),
  };
  query.select.mockReturnValue(query);
  query.eq.mockResolvedValue({ data: [], error: null });
  query.ilike.mockResolvedValue({ data: [], error: null });

  const admin = {
    auth: {
      getUser: vi.fn().mockImplementation(async () => ({
        data: { user: { id: "user-1", email: mocks.email } },
        error: null,
      })),
    },
    from: vi.fn().mockReturnValue(query),
  };
  mocks.createSupabaseAdmin.mockReturnValue(admin);
  return { admin };
}

function request(token?: string) {
  const headers = new Headers();
  if (token) headers.set("authorization", `Bearer ${token}`);
  return new Request("https://cursos.example/api/admin/matriculas?busca=aluno%40example.com", {
    headers,
  });
}

describe("API administrativa de matrículas", () => {
  beforeEach(() => {
    mocks.email = "student@example.com";
    mocks.createSupabaseAdmin.mockReset();
  });

  it("rejeita chamadas sem sessão com 401", async () => {
    const result = await handleAdminApi(request(), {});

    expect(result?.status).toBe(401);
    expect(mocks.createSupabaseAdmin).not.toHaveBeenCalled();
  });

  it("rejeita usuários autenticados que não são administradores com 403", async () => {
    const { admin } = criarAdminFake();

    const result = await handleAdminApi(request("valid-user-token"), {});

    expect(result?.status).toBe(403);
    expect(admin.from).not.toHaveBeenCalled();
  });

  it("autoriza o administrador ignorando diferenças entre maiúsculas e minúsculas", async () => {
    mocks.email = "Bruno1Wesley@Gmail.com";
    const { admin } = criarAdminFake();

    const result = await handleAdminApi(request("valid-user-token"), {
      ADMIN_EMAIL: "BRUNO1WESLEY@GMAIL.COM",
    });

    expect(result?.status).toBe(200);
    expect(admin.auth.getUser).toHaveBeenCalledWith("valid-user-token");
    expect(admin.from).toHaveBeenCalledWith("matriculas");
  });
});
