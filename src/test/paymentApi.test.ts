import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  createSupabaseAdmin: vi.fn(),
}));

vi.mock("@/lib/supabaseAdmin", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/supabaseAdmin")>();
  return { ...actual, createSupabaseAdmin: mocks.createSupabaseAdmin };
});

import { catalogoInicial } from "@/data/catalogo";
import { createSupabaseAdmin } from "@/lib/supabaseAdmin";
import { handlePaymentApi } from "@/lib/paymentApi.server";

function criarAdminFake() {
  let updateStarted = false;
  let updateReturned = false;
  let updateValues: Record<string, unknown> = {};
  const query = {
    select: vi.fn(),
    eq: vi.fn(),
    maybeSingle: vi.fn(),
    upsert: vi.fn(),
    update: vi.fn((values: Record<string, unknown>) => {
      updateStarted = true;
      updateValues = values;
      return query;
    }),
    then: (
      aceitar: (value: { data: unknown; error: null }) => unknown,
      rejeitar?: (reason: unknown) => unknown,
    ) =>
      Promise.resolve(
        updateStarted
          ? {
              data: updateReturned
                ? []
                : [
                    {
                      id: "A1B2C3D4-matricula",
                      user_id: "verified-user",
                      user_email: "verified@example.com",
                      curso_id: "excel-do-zero",
                      status: "pago",
                      valor: updateValues["valor"],
                      mp_payment_id: updateValues["mp_payment_id"],
                      updated_at: updateValues["updated_at"],
                    },
                  ],
              error: null,
            }
          : { data: null, error: null },
      ).then((value) => {
        if (updateStarted) updateReturned = true;
        return aceitar(value);
      }, rejeitar),
  };
  query.select.mockReturnValue(query);
  query.eq.mockReturnValue(query);
  query.maybeSingle.mockResolvedValue({ data: null, error: null });
  query.upsert.mockResolvedValue({ error: null });

  const admin = {
    auth: {
      getUser: vi.fn().mockResolvedValue({
        data: { user: { id: "verified-user", email: "verified@example.com" } },
        error: null,
      }),
    },
    from: vi.fn().mockReturnValue(query),
  };

  mocks.createSupabaseAdmin.mockReturnValue(
    admin as unknown as ReturnType<typeof createSupabaseAdmin>,
  );
  return { admin, query };
}

function response(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

const runtimeEnv = {
  MP_ACCESS_TOKEN: "server-token",
  APP_URL: "https://cursos.example",
  RESEND_API_KEY: "resend-test-key",
};

describe("API de pagamento", () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    mocks.createSupabaseAdmin.mockReset();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("cria checkout com identidade autenticada e preço oficial do catálogo", async () => {
    const { admin, query } = criarAdminFake();
    const curso = catalogoInicial().find((item) => item.id === "excel-do-zero");
    if (!curso) throw new Error("Curso de teste ausente do catálogo.");
    fetchMock.mockResolvedValue(
      response({ init_point: "https://www.mercadopago.com.br/checkout/123" }),
    );

    const result = await handlePaymentApi(
      new Request("https://cursos.example/api/checkout/mercadopago", {
        method: "POST",
        headers: { authorization: "Bearer user-access-token", "content-type": "application/json" },
        body: JSON.stringify({
          cursoId: curso.id,
          userId: "forged-user",
          userEmail: "forged@example.com",
          preco: 0.01,
        }),
      }),
      runtimeEnv,
    );

    expect(result?.status).toBe(200);
    expect(query.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        user_id: "verified-user",
        user_email: "verified@example.com",
        curso_id: curso.id,
        status: "pendente",
        valor: curso.preco,
      }),
      { onConflict: "user_id,curso_id" },
    );
    expect(admin.auth.getUser).toHaveBeenCalledWith("user-access-token");

    const preference = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body)) as {
      items: Array<{ unit_price: number }>;
      payer: { email: string };
    };
    expect(preference.items[0]?.unit_price).toBe(curso.preco);
    expect(preference.payer.email).toBe("verified@example.com");
  });

  it("não altera a matrícula quando a notificação não representa pagamento aprovado", async () => {
    const { query } = criarAdminFake();
    fetchMock.mockResolvedValue(
      response({
        id: 123,
        status: "pending",
        external_reference: "verified-user:excel-do-zero",
      }),
    );

    const result = await handlePaymentApi(
      new Request("https://cursos.example/api/webhooks/mercadopago?data.id=123&type=payment", {
        method: "POST",
      }),
      runtimeEnv,
    );

    expect(result?.status).toBe(200);
    expect(await result?.clone().json()).toEqual({ received: true });
    expect(query.update).not.toHaveBeenCalled();
  });

  it("só confirma pagamento aprovado com valor e moeda oficiais", async () => {
    const { query } = criarAdminFake();
    const curso = catalogoInicial().find((item) => item.id === "excel-do-zero");
    if (!curso) throw new Error("Curso de teste ausente do catálogo.");
    fetchMock.mockImplementation(() =>
      response({
        id: 123,
        status: "approved",
        external_reference: `verified-user:${curso.id}`,
        transaction_amount: curso.preco,
        currency_id: "BRL",
      }),
    );

    const result = await handlePaymentApi(
      new Request("https://cursos.example/api/webhooks/mercadopago?id=123&topic=payment", {
        method: "POST",
      }),
      runtimeEnv,
    );

    expect(result?.status).toBe(200);
    expect(query.update).toHaveBeenCalledWith(
      expect.objectContaining({
        status: "pago",
        mp_payment_id: "123",
        valor: curso.preco,
      }),
    );
    expect(query.eq).toHaveBeenLastCalledWith("status", "pendente");
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(fetchMock.mock.calls[1]?.[0]).toBe("https://api.resend.com/emails");
    expect(fetchMock.mock.calls[2]?.[0]).toBe("https://api.resend.com/emails");
    expect(JSON.parse(String(fetchMock.mock.calls[1]?.[1]?.body))).toEqual(
      expect.objectContaining({
        to: ["verified@example.com"],
        html: expect.stringContaining("EAO-123-A1B2"),
      }),
    );
    expect(JSON.parse(String(fetchMock.mock.calls[2]?.[1]?.body))).toEqual(
      expect.objectContaining({
        to: ["bruno005wesley@gmail.com"],
        subject: "[Nova Venda] Curso de Excel do Zero - verified@example.com",
      }),
    );
  });

  it("não envia e-mails novamente quando o Mercado Pago repete a notificação", async () => {
    const { query } = criarAdminFake();
    const curso = catalogoInicial().find((item) => item.id === "excel-do-zero");
    if (!curso) throw new Error("Curso de teste ausente do catálogo.");
    fetchMock.mockImplementation(() =>
      response({
        id: 123,
        status: "approved",
        external_reference: `verified-user:${curso.id}`,
        transaction_amount: curso.preco,
        currency_id: "BRL",
      }),
    );
    const criarRequest = () =>
      new Request("https://cursos.example/api/webhooks/mercadopago?data.id=123&type=payment", {
        method: "POST",
      });
    await handlePaymentApi(criarRequest(), runtimeEnv);
    await handlePaymentApi(criarRequest(), runtimeEnv);

    expect(query.update).toHaveBeenCalledTimes(2);
    expect(
      fetchMock.mock.calls.filter(([url]) => url === "https://api.resend.com/emails"),
    ).toHaveLength(2);
  });

  it("ignora pagamento aprovado com valor diferente do catálogo", async () => {
    const { query } = criarAdminFake();
    const curso = catalogoInicial().find((item) => item.id === "excel-do-zero");
    if (!curso) throw new Error("Curso de teste ausente do catálogo.");
    fetchMock.mockResolvedValue(
      response({
        id: 123,
        status: "approved",
        external_reference: `verified-user:${curso.id}`,
        transaction_amount: curso.preco - 1,
        currency_id: "BRL",
      }),
    );

    const result = await handlePaymentApi(
      new Request("https://cursos.example/api/webhooks/mercadopago?data.id=123&type=payment", {
        method: "POST",
      }),
      runtimeEnv,
    );

    expect(result?.status).toBe(200);
    expect(query.update).not.toHaveBeenCalled();
  });
});
