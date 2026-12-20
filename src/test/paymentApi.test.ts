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

function criarAdminFake(
  configCurso: { preco: number; gratuito: boolean } | null = null,
  matriculaExistente: { status: string; nome_certificado: string } | null = null,
  cupomExistente: { codigo: string; desconto_percentual: number; ativo: boolean } | null = null,
  matriculaPendente: { valor?: number; valor_pago?: number; cupom_codigo?: string | null } = {},
) {
  let updateStarted = false;
  let updateReturned = false;
  let updateValues: Record<string, unknown> = {};
  let colunasConsultadas = "";
  const cursoPadrao = catalogoInicial().find((item) => item.id === "excel-do-zero");
  const query = {
    select: vi.fn((colunas: string) => {
      colunasConsultadas = colunas;
      return query;
    }),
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
                      valor_pago: updateValues["valor_pago"],
                      cupom_codigo: updateValues["cupom_codigo"],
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
  query.eq.mockReturnValue(query);
  query.maybeSingle.mockImplementation(async () => {
    if (colunasConsultadas === "preco,gratuito") {
      return { data: configCurso, error: null };
    }
    if (colunasConsultadas === "status,nome_certificado") {
      return { data: matriculaExistente, error: null };
    }
    if (colunasConsultadas === "codigo,desconto_percentual,ativo") {
      return { data: cupomExistente, error: null };
    }
    if (colunasConsultadas === "valor,valor_pago,cupom_codigo") {
      return {
        data: {
          valor: matriculaPendente.valor ?? cursoPadrao?.preco,
          valor_pago: matriculaPendente.valor_pago ?? null,
          cupom_codigo: matriculaPendente.cupom_codigo ?? null,
        },
        error: null,
      };
    }
    return { data: null, error: null };
  });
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
        valor_pago: curso.preco,
        cupom_codigo: null,
      }),
      { onConflict: "user_id,curso_id" },
    );
    expect(admin.auth.getUser).toHaveBeenCalledWith("user-access-token");

    const preference = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body)) as {
      items: Array<{ quantity: number; currency_id: string; unit_price: number }>;
      payer: { email: string };
      back_urls: { success: string; failure: string; pending: string };
      notification_url: string;
      external_reference: string;
      metadata: {
        curso_id: string;
        email: string;
        cupom_codigo: string | null;
        valor_pago: number;
      };
      auto_return: string;
    };
    expect(preference.items[0]?.unit_price).toBe(curso.preco);
    expect(preference.items[0]?.quantity).toBe(1);
    expect(preference.items[0]?.currency_id).toBe("BRL");
    expect(fetchMock.mock.calls[0]?.[0]).toBe("https://api.mercadopago.com/checkout/preferences");
    expect(fetchMock.mock.calls[0]?.[1]?.headers).toEqual({
      authorization: "Bearer server-token",
      "content-type": "application/json",
    });

    expect(preference.payer.email).toBe("verified@example.com");
    expect(preference.back_urls).toEqual({
      success: `https://cursos.example/?pagamento=sucesso&curso=${curso.id}`,
      pending: `https://cursos.example/?pagamento=pendente&curso=${curso.id}`,
      failure: `https://cursos.example/?pagamento=erro&curso=${curso.id}`,
    });
    expect(preference.notification_url).toBe("https://cursos.example/api/webhooks/mercadopago");
    expect(preference.external_reference).toBe(
      `verified-user:${curso.id}:SEM-CUPOM:${curso.preco.toFixed(2)}`,
    );
    expect(preference.metadata).toEqual({
      curso_id: curso.id,
      email: "verified@example.com",
      cupom_codigo: null,
      valor_pago: curso.preco,
    });
    expect(preference.auto_return).toBe("approved");
  });

  it("preserva o nome certificado ao recriar um checkout de matrícula revogada", async () => {
    const nomeCertificado = "Maria da Silva Santos";
    const { query } = criarAdminFake(null, {
      status: "revogado",
      nome_certificado: nomeCertificado,
    });

    fetchMock.mockResolvedValue(
      response({ init_point: "https://www.mercadopago.com.br/checkout/123" }),
    );

    const result = await handlePaymentApi(
      new Request("https://cursos.example/api/checkout/mercadopago", {
        method: "POST",
        headers: { authorization: "Bearer user-access-token", "content-type": "application/json" },
        body: JSON.stringify({ cursoId: "excel-do-zero" }),
      }),
      runtimeEnv,
    );

    expect(result?.status).toBe(200);
    expect(query.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ nome_certificado: nomeCertificado, status: "pendente" }),
      { onConflict: "user_id,curso_id" },
    );
  });

  it("valida o cupom no servidor e grava o preço final na preferência e matrícula pendente", async () => {
    const precoBase = 50;
    const precoFinal = 42.5;
    const { query } = criarAdminFake({ preco: precoBase, gratuito: false }, null, {
      codigo: "JOAO10",
      desconto_percentual: 15,
      ativo: true,
    });
    fetchMock.mockResolvedValue(
      response({ init_point: "https://www.mercadopago.com.br/checkout/123" }),
    );

    const result = await handlePaymentApi(
      new Request("https://cursos.example/api/checkout/mercadopago", {
        method: "POST",
        headers: { authorization: "Bearer user-access-token", "content-type": "application/json" },
        body: JSON.stringify({ cursoId: "excel-do-zero", cupom_codigo: " joao10 " }),
      }),
      runtimeEnv,
    );

    expect(result?.status).toBe(200);
    expect(query.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        valor: precoFinal,
        valor_pago: precoFinal,
        cupom_codigo: "JOAO10",
      }),
      { onConflict: "user_id,curso_id" },
    );
    const preference = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body)) as {
      items: Array<{ unit_price: number }>;
      external_reference: string;
      metadata: { cupom_codigo: string | null; valor_pago: number };
    };
    expect(preference.items[0]?.unit_price).toBe(precoFinal);
    expect(preference.external_reference).toBe(
      `verified-user:excel-do-zero:JOAO10:${precoFinal.toFixed(2)}`,
    );
    expect(preference.metadata).toEqual({
      curso_id: "excel-do-zero",
      email: "verified@example.com",
      cupom_codigo: "JOAO10",
      valor_pago: precoFinal,
    });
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

  it("aceita o formato de webhook com apenas data.id no corpo", async () => {
    criarAdminFake();
    fetchMock.mockResolvedValue(response({ id: 123, status: "pending" }));

    const result = await handlePaymentApi(
      new Request("https://cursos.example/api/webhooks/mercadopago", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ data: { id: 123 } }),
      }),
      runtimeEnv,
    );

    expect(result?.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.mercadopago.com/v1/payments/123",
      expect.objectContaining({
        headers: { authorization: "Bearer server-token" },
      }),
    );
  });

  it("retorna uma mensagem clara e registra os detalhes de recusa do Mercado Pago", async () => {
    criarAdminFake();
    fetchMock.mockResolvedValue(response({ message: "Invalid payer" }, 400));
    const log = vi.spyOn(console, "error").mockImplementation(() => {});

    try {
      const curso = catalogoInicial().find((item) => item.id === "excel-do-zero");
      if (!curso) throw new Error("Curso de teste ausente do catálogo.");
      const result = await handlePaymentApi(
        new Request("https://cursos.example/api/checkout/mercadopago", {
          method: "POST",
          headers: {
            authorization: "Bearer user-access-token",
            "content-type": "application/json",
          },
          body: JSON.stringify({ cursoId: curso.id }),
        }),
        runtimeEnv,
      );

      expect(result?.status).toBe(502);
      expect(await result?.json()).toEqual({
        error: "O Mercado Pago não aceitou o pagamento (HTTP 400): Invalid payer",
      });
      expect(log).toHaveBeenCalledWith("Mercado Pago recusou a criação da preferência.", 400, {
        message: "Invalid payer",
      });
    } finally {
      log.mockRestore();
    }
  });

  it("usa o preço configurado no Supabase ao criar o checkout", async () => {
    const precoConfigurado = 57.25;
    const { query } = criarAdminFake({ preco: precoConfigurado, gratuito: false });
    const curso = catalogoInicial().find((item) => item.id === "excel-do-zero");
    if (!curso) throw new Error("Curso de teste ausente do catálogo.");
    fetchMock.mockResolvedValue(
      response({ init_point: "https://www.mercadopago.com.br/checkout/123" }),
    );

    await handlePaymentApi(
      new Request("https://cursos.example/api/checkout/mercadopago", {
        method: "POST",
        headers: { authorization: "Bearer user-access-token", "content-type": "application/json" },
        body: JSON.stringify({ cursoId: curso.id }),
      }),
      runtimeEnv,
    );

    expect(query.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ valor: precoConfigurado, status: "pendente" }),
      { onConflict: "user_id,curso_id" },
    );
    const preference = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body)) as {
      items: Array<{ unit_price: number }>;
    };
    expect(preference.items[0]?.unit_price).toBe(precoConfigurado);
  });

  it("confirma matrícula gratuita sem chamar o Mercado Pago", async () => {
    const { query } = criarAdminFake({ preco: 39.9, gratuito: true });
    const curso = catalogoInicial().find((item) => item.id === "excel-do-zero");
    if (!curso) throw new Error("Curso de teste ausente do catálogo.");

    const result = await handlePaymentApi(
      new Request("https://cursos.example/api/checkout/mercadopago", {
        method: "POST",
        headers: { authorization: "Bearer user-access-token", "content-type": "application/json" },
        body: JSON.stringify({ cursoId: curso.id }),
      }),
      runtimeEnv,
    );

    expect(result?.status).toBe(200);
    expect(await result?.json()).toEqual({ matricula_gratuita: true });
    expect(query.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        status: "pago",
        valor: 0,
        mp_payment_id: null,
      }),
      { onConflict: "user_id,curso_id" },
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("trata preço igual a zero como matrícula gratuita mesmo sem o marcador", async () => {
    const { query } = criarAdminFake({ preco: 0, gratuito: false });
    const curso = catalogoInicial().find((item) => item.id === "excel-do-zero");
    if (!curso) throw new Error("Curso de teste ausente do catálogo.");

    const result = await handlePaymentApi(
      new Request("https://cursos.example/api/checkout/mercadopago", {
        method: "POST",
        headers: { authorization: "Bearer user-access-token", "content-type": "application/json" },
        body: JSON.stringify({ cursoId: curso.id }),
      }),
      runtimeEnv,
    );

    expect(result?.status).toBe(200);
    expect(query.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ status: "pago", valor: 0 }),
      { onConflict: "user_id,curso_id" },
    );
    expect(fetchMock).not.toHaveBeenCalled();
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

  it("persiste o cupom e o valor com desconto ao aprovar o pagamento", async () => {
    const precoPago = 42.5;
    const { query } = criarAdminFake(null, null, null, {
      valor: precoPago,
      valor_pago: precoPago,
      cupom_codigo: "JOAO10",
    });
    fetchMock.mockImplementation(() =>
      response({
        id: 123,
        status: "approved",
        external_reference: `verified-user:excel-do-zero:JOAO10:${precoPago.toFixed(2)}`,
        transaction_amount: precoPago,
        currency_id: "BRL",
        metadata: { cupom_codigo: "JOAO10", valor_pago: precoPago },
      }),
    );

    await handlePaymentApi(
      new Request("https://cursos.example/api/webhooks/mercadopago?id=123&topic=payment", {
        method: "POST",
      }),
      runtimeEnv,
    );

    expect(query.update).toHaveBeenCalledWith(
      expect.objectContaining({
        status: "pago",
        valor: precoPago,
        valor_pago: precoPago,
        cupom_codigo: "JOAO10",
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
