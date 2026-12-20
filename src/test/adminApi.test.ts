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

function criarAdminFake(
  matriculasAtuais: unknown[] = [],
  usuarios: Array<{ id: string; email: string }> = [
    { id: "student-1", email: "student@example.com" },
  ],
) {
  let revoking = false;
  const query = {
    select: vi.fn(),
    eq: vi.fn(),
    in: vi.fn(),
    ilike: vi.fn(),
    order: vi.fn(),
    limit: vi.fn(),
    update: vi.fn(),
    upsert: vi.fn(),
    then: (
      aceitar: (value: { data: unknown[]; error: null }) => unknown,
      rejeitar?: (reason: unknown) => unknown,
    ) =>
      Promise.resolve({
        data: revoking ? [{ id: "matricula-1" }] : matriculasAtuais,
        error: null,
      }).then(aceitar, rejeitar),
  };
  query.select.mockReturnValue(query);
  query.eq.mockReturnValue(query);
  query.in.mockReturnValue(query);
  query.ilike.mockReturnValue(query);
  query.order.mockReturnValue(query);
  query.limit.mockReturnValue(query);
  query.update.mockImplementation(() => {
    revoking = true;
    return query;
  });
  query.upsert.mockResolvedValue({ error: null });

  const admin = {
    auth: {
      getUser: vi.fn().mockImplementation(async () => ({
        data: { user: { id: "user-1", email: mocks.email } },
        error: null,
      })),
      admin: {
        listUsers: vi.fn().mockResolvedValue({
          data: { users: usuarios },
          error: null,
        }),
        createUser: vi.fn().mockResolvedValue({
          data: { user: { id: "created-student", email: "new@example.com" } },
          error: null,
        }),
      },
    },
    from: vi.fn().mockReturnValue(query),
  };
  mocks.createSupabaseAdmin.mockReturnValue(admin);
  return { admin, query };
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

  it("lista e salva os preços com autorização administrativa", async () => {
    mocks.email = "bruno1wesley@gmail.com";
    const { admin, query } = criarAdminFake();

    const lista = await handleAdminApi(
      new Request("https://cursos.example/api/admin/cursos-config", {
        headers: { authorization: "Bearer valid-user-token" },
      }),
      {},
    );
    expect(lista?.status).toBe(200);
    const body = await lista?.json();
    expect(body.cursos).toHaveLength(22);
    expect(body.cursos[0]).toEqual(
      expect.objectContaining({ curso_id: "excel-do-zero", gratuito: false }),
    );

    const salvo = await handleAdminApi(
      new Request("https://cursos.example/api/admin/cursos-config", {
        method: "PUT",
        headers: {
          authorization: "Bearer valid-user-token",
          "content-type": "application/json",
        },
        body: JSON.stringify({ curso_id: "excel-do-zero", preco: 10, gratuito: true }),
      }),
      {},
    );
    expect(salvo?.status).toBe(200);
    expect(admin.from).toHaveBeenCalledWith("cursos_config");
    expect(query.upsert).toHaveBeenCalledWith(
      { curso_id: "excel-do-zero", preco: 10, gratuito: true },
      { onConflict: "curso_id" },
    );
  });

  it("libera todos os cursos para o e-mail normalizado do aluno", async () => {
    mocks.email = "bruno1wesley@gmail.com";
    const { admin, query } = criarAdminFake();
    const result = await handleAdminApi(
      new Request("https://cursos.example/api/admin/matriculas", {
        method: "POST",
        headers: {
          authorization: "Bearer valid-user-token",
          "content-type": "application/json",
        },
        body: JSON.stringify({ email: "  STUDENT@example.com ", curso_id: "todos" }),
      }),
      {},
    );

    expect(result?.status).toBe(200);
    expect(await result?.json()).toEqual({ liberadas: 22, email: "student@example.com" });
    expect(admin.auth.admin.listUsers).toHaveBeenCalledWith({ page: 1, perPage: 1000 });
    expect(query.upsert).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({
          user_id: "student-1",
          user_email: "student@example.com",
          curso_id: "excel-do-zero",
          status: "pago",
        }),
      ]),
      { onConflict: "user_id,curso_id" },
    );
    expect(query.upsert.mock.calls[0]?.[0]).toHaveLength(22);
    expect(query.upsert.mock.calls[0]?.[0]?.[0]).toEqual(
      expect.objectContaining({ valor: 0, mp_payment_id: null }),
    );
  });

  it("preserva os dados do recibo ao liberar acesso a uma matrícula já paga", async () => {
    mocks.email = "bruno1wesley@gmail.com";
    const { query } = criarAdminFake([
      {
        curso_id: "excel-do-zero",
        status: "pago",
        valor: 48.5,
        mp_payment_id: "mp-123",
      },
    ]);
    const result = await handleAdminApi(
      new Request("https://cursos.example/api/admin/matriculas", {
        method: "POST",
        headers: {
          authorization: "Bearer valid-user-token",
          "content-type": "application/json",
        },
        body: JSON.stringify({ email: "student@example.com", curso_id: "excel-do-zero" }),
      }),
      {},
    );

    expect(result?.status).toBe(200);
    expect(query.upsert).toHaveBeenCalledWith(
      [
        expect.objectContaining({
          curso_id: "excel-do-zero",
          valor: 48.5,
          mp_payment_id: "mp-123",
        }),
      ],
      { onConflict: "user_id,curso_id" },
    );
  });

  it("cria a conta do aluno antes de liberar acesso quando ainda não existe", async () => {
    mocks.email = "bruno1wesley@gmail.com";
    const { admin, query } = criarAdminFake([], []);
    const result = await handleAdminApi(
      new Request("https://cursos.example/api/admin/matriculas", {
        method: "POST",
        headers: {
          authorization: "Bearer valid-user-token",
          "content-type": "application/json",
        },
        body: JSON.stringify({ email: "new@example.com", curso_id: "excel-do-zero" }),
      }),
      {},
    );

    expect(result?.status).toBe(200);
    expect(admin.auth.admin.createUser).toHaveBeenCalledWith({
      email: "new@example.com",
      email_confirm: false,
    });
    expect(query.upsert).toHaveBeenCalledWith(
      [
        expect.objectContaining({
          user_id: "created-student",
          user_email: "new@example.com",
          curso_id: "excel-do-zero",
        }),
      ],
      { onConflict: "user_id,curso_id" },
    );
  });

  it("revoga matrícula somente após autenticação administrativa", async () => {
    mocks.email = "bruno1wesley@gmail.com";
    const { admin } = criarAdminFake();
    const result = await handleAdminApi(
      new Request("https://cursos.example/api/admin/matriculas?id=matricula-1", {
        method: "DELETE",
        headers: { authorization: "Bearer valid-user-token" },
      }),
      {},
    );

    expect(result?.status).toBe(200);
    expect(await result?.json()).toEqual({ revogada: true });
    expect(admin.from).toHaveBeenCalledWith("matriculas");
    expect(admin.from("matriculas").update).toHaveBeenCalledWith(
      expect.objectContaining({ status: "revogado" }),
    );
  });
});
