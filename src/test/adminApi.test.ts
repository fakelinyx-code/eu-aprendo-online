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
  userMetadata: Record<string, unknown> = {},
) {
  let revoking = false;
  const query = {
    select: vi.fn(),
    eq: vi.fn(),
    in: vi.fn(),
    ilike: vi.fn(),
    order: vi.fn(),
    limit: vi.fn(),
    is: vi.fn(),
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
  query.is.mockReturnValue(query);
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
        getUserById: vi.fn().mockResolvedValue({
          data: {
            user: {
              id: "user-1",
              email: "student@example.com",
              user_metadata: userMetadata,
            },
          },
          error: null,
        }),
        updateUserById: vi
          .fn()
          .mockResolvedValue({ data: { user: { id: "user-1" } }, error: null }),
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

  it("calcula vendas pagas e comissão a partir do valor efetivamente pago", async () => {
    mocks.email = "Bruno1Wesley@Gmail.com";
    const cupons = [
      {
        codigo: "ABC10",
        vendedor_nome: "Ana",
        desconto_percentual: 10,
        comissao_percentual: 20,
        ativo: true,
        created_at: null,
      },
    ];
    const vendas = [
      { cupom_codigo: "ABC10", valor_pago: 100 },
      { cupom_codigo: "ABC10", valor_pago: "50.55" },
      { cupom_codigo: null, valor_pago: 300 },
    ];
    let tabelaAtual = "";
    const query = {
      select: vi.fn(() => query),
      eq: vi.fn(() => query),
      order: vi.fn(() => query),
      range: vi.fn(() => query),
      then: (
        aceitar: (value: { data: unknown[]; error: null }) => unknown,
        rejeitar?: (reason: unknown) => unknown,
      ) =>
        Promise.resolve({
          data: tabelaAtual === "cupons" ? cupons : vendas,
          error: null,
        }).then(aceitar, rejeitar),
    };
    const admin = {
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: { user: { id: "admin-1", email: mocks.email } },
          error: null,
        }),
      },
      from: vi.fn((table: string) => {
        tabelaAtual = table;
        return query;
      }),
    };
    mocks.createSupabaseAdmin.mockReturnValue(admin);

    const result = await handleAdminApi(
      new Request("https://cursos.example/api/admin/cupons", {
        headers: { authorization: "Bearer valid-admin-token" },
      }),
      {},
    );

    expect(result?.status).toBe(200);
    expect(await result?.json()).toEqual({
      cupons: [
        {
          ...cupons[0],
          vendas: 2,
          total_faturado: 150.55,
          comissao_a_pagar: 30.11,
        },
      ],
    });
  });

  it("valida cupons ativos sem expor dados de comissão", async () => {
    const query = {
      select: vi.fn(() => query),
      eq: vi.fn(() => query),
      maybeSingle: vi.fn().mockResolvedValue({
        data: { codigo: "ABC10", desconto_percentual: 10, ativo: true },
        error: null,
      }),
    };
    const admin = { from: vi.fn(() => query) };
    mocks.createSupabaseAdmin.mockReturnValue(admin);

    const result = await handleAdminApi(
      new Request("https://cursos.example/api/cupons/validar", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ codigo: " abc10 " }),
      }),
      {},
    );

    expect(result?.status).toBe(200);
    expect(await result?.json()).toEqual({
      cupom: { codigo: "ABC10", desconto_percentual: 10 },
    });
    expect(admin.from).toHaveBeenCalledWith("cupons");
  });

  it("corrige o nome no Auth preservando os metadados existentes", async () => {
    mocks.email = "bruno1wesley@gmail.com";
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            users: [
              {
                id: "student-1",
                email: "student@example.com",
                user_metadata: { apelido: "Mari", outra_preferencia: true },
              },
            ],
          }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(new Response(JSON.stringify({ id: "student-1" }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const { admin, query } = criarAdminFake();

    try {
      const result = await handleAdminApi(
        new Request("https://cursos.example/api/admin/aluno-nome", {
          method: "POST",
          headers: {
            authorization: "Bearer valid-user-token",
            "content-type": "application/json",
          },
          body: JSON.stringify({
            email: "  STUDENT@example.com ",
            nome: "  Maria   da Silva Santos  ",
          }),
        }),
        {
          VITE_SUPABASE_URL: "https://project.supabase.co",
          SUPABASE_SECRET_KEY: "server-secret",
        },
      );

      expect(result?.status).toBe(200);
      expect(await result?.json()).toEqual({
        atualizado: true,
        email: "student@example.com",
        nome: "Maria da Silva Santos",
      });
      const expectedBaseUrl = (
        process.env["SUPABASE_URL"] ||
        process.env["VITE_SUPABASE_URL"] ||
        "https://project.supabase.co"
      ).replace(/\/+$/, "");
      expect(String(fetchMock.mock.calls[0]?.[0])).toBe(
        `${expectedBaseUrl}/auth/v1/admin/users?page=1&per_page=1000`,
      );
      const updateRequest = fetchMock.mock.calls[1]?.[1] as RequestInit;
      expect(updateRequest.method).toBe("PUT");
      const updateHeaders = updateRequest.headers as Record<string, string>;
      expect(updateHeaders["apikey"]).toBeTruthy();
      expect(updateHeaders["authorization"]).toBe(`Bearer ${updateHeaders["apikey"]}`);
      expect(JSON.parse(String(updateRequest.body))).toEqual({
        user_metadata: {
          apelido: "Mari",
          outra_preferencia: true,
          full_name: "Maria da Silva Santos",
          nome_certificado: "Maria da Silva Santos",
          nome_confirmado: true,
          nome_travado: true,
        },
      });
      expect(query.update).toHaveBeenCalledWith({ nome_certificado: "Maria da Silva Santos" });
      expect(admin.auth.admin.updateUserById).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("retorna 404 quando o e-mail não pertence a um usuário do Auth", async () => {
    mocks.email = "bruno1wesley@gmail.com";
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ users: [{ id: "other", email: "other@example.com" }] }), {
        status: 200,
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    criarAdminFake();

    try {
      const result = await handleAdminApi(
        new Request("https://cursos.example/api/admin/aluno-nome", {
          method: "POST",
          headers: {
            authorization: "Bearer valid-user-token",
            "content-type": "application/json",
          },
          body: JSON.stringify({ email: "missing@example.com", nome: "Maria Silva" }),
        }),
        {
          VITE_SUPABASE_URL: "https://project.supabase.co",
          SUPABASE_SECRET_KEY: "server-secret",
        },
      );

      expect(result?.status).toBe(404);
      expect(await result?.json()).toEqual({
        error: "Não foi encontrado um usuário com esse e-mail.",
      });
      expect(fetchMock).toHaveBeenCalledTimes(1);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("nega a correção de nomes a usuários autenticados que não são administradores", async () => {
    mocks.email = "student@example.com";
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    criarAdminFake();

    try {
      const result = await handleAdminApi(
        new Request("https://cursos.example/api/admin/aluno-nome", {
          method: "POST",
          headers: {
            authorization: "Bearer valid-user-token",
            "content-type": "application/json",
          },
          body: JSON.stringify({ email: "student@example.com", nome: "Maria Silva" }),
        }),
        {},
      );

      expect(result?.status).toBe(403);
      expect(fetchMock).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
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

  it("devolve as matrículas do próprio usuário com o nome persistido", async () => {
    const nomePersistido = "Maria da Silva Santos";
    const { admin, query } = criarAdminFake([
      {
        id: "matricula-1",
        user_id: "user-1",
        user_email: "student@example.com",
        curso_id: "excel-do-zero",
        status: "pago",
        valor: 48.5,
        mp_payment_id: "mp-123",
        updated_at: "2025-01-01T12:00:00.000Z",
        nome_certificado: nomePersistido,
      },
    ]);

    const result = await handleAdminApi(
      new Request("https://cursos.example/api/aluno/matriculas", {
        headers: { authorization: "Bearer valid-user-token" },
      }),
      {},
    );

    expect(result?.status).toBe(200);
    expect(await result?.json()).toEqual({
      matriculas: [expect.objectContaining({ nome_certificado: nomePersistido })],
    });
    expect(admin.from).toHaveBeenCalledWith("matriculas");
    expect(query.eq).toHaveBeenCalledWith("user_id", "user-1");
    expect(admin.auth.admin.getUserById).not.toHaveBeenCalled();
  });

  it("grava o nome final na matrícula e sincroniza os metadados do aluno", async () => {
    const { admin, query } = criarAdminFake(
      [
        {
          id: "matricula-1",
          user_id: "user-1",
          user_email: "student@example.com",
          curso_id: "excel-do-zero",
          status: "pago",
          valor: 48.5,
          mp_payment_id: "mp-123",
          updated_at: "2025-01-01T12:00:00.000Z",
          nome_certificado: null,
        },
      ],
      undefined,
      { nome_confirmado: true, nome_certificado: "Maria da Silva Santos" },
    );

    const result = await handleAdminApi(
      new Request("https://cursos.example/api/aluno/certificado/nome", {
        method: "POST",
        headers: {
          authorization: "Bearer valid-user-token",
          "content-type": "application/json",
        },
        body: JSON.stringify({
          curso_id: "excel-do-zero",
          nome: "  Maria   da Silva Santos  ",
        }),
      }),
      {},
    );

    expect(result?.status).toBe(200);
    expect(await result?.json()).toEqual({
      travado: true,
      nome_certificado: "Maria da Silva Santos",
    });
    expect(query.update).toHaveBeenCalledWith({
      nome_certificado: "Maria da Silva Santos",
    });
    expect(admin.auth.admin.updateUserById).toHaveBeenCalledWith(
      "user-1",
      expect.objectContaining({
        user_metadata: expect.objectContaining({
          nome_certificado: "Maria da Silva Santos",
          nome_confirmado: true,
          nome_travado: true,
        }),
      }),
    );
  });
});
