import { catalogoInicial } from "@/data/catalogo";
import { createSupabaseAdmin, readServerEnv } from "@/lib/supabaseAdmin";

type JsonRecord = Record<string, unknown>;

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function jsonResponse(body: JsonRecord, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}

function apiError(message: string, status: number): Response {
  return jsonResponse({ error: message }, status);
}

function paymentToken(runtimeEnv: unknown): string | undefined {
  return readServerEnv("MP_ACCESS_TOKEN", runtimeEnv);
}

function originFor(request: Request, runtimeEnv: unknown): string {
  const configuredUrl = readServerEnv("APP_URL", runtimeEnv);
  return configuredUrl ? new URL(configuredUrl).origin : new URL(request.url).origin;
}

async function checkout(request: Request, runtimeEnv: unknown): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError("Corpo JSON inválido.", 400);
  }

  if (!isRecord(body) || typeof body["cursoId"] !== "string" || !body["cursoId"]) {
    return apiError("Informe um curso válido.", 400);
  }

  const curso = catalogoInicial().find((item) => item.id === body["cursoId"]);
  if (!curso) return apiError("Curso não encontrado no catálogo.", 404);

  const token = paymentToken(runtimeEnv);
  if (!token) return apiError("Mercado Pago não configurado no servidor.", 500);

  const authorization = request.headers.get("authorization") ?? "";
  const accessToken = /^Bearer\s+(.+)$/i.exec(authorization)?.[1];
  if (!accessToken) return apiError("Autenticação obrigatória.", 401);

  let admin;
  try {
    admin = createSupabaseAdmin(runtimeEnv);
  } catch (error) {
    console.error("Supabase administrativo indisponível para checkout.", error);
    return apiError("Supabase não configurado corretamente no servidor.", 500);
  }

  const { data: authData, error: authError } = await admin.auth.getUser(accessToken);
  const user = authData.user;
  if (authError || !user?.id || !user.email) return apiError("Sessão inválida ou expirada.", 401);

  const { data: matriculaExistente, error: consultaError } = await admin
    .from("matriculas")
    .select("status")
    .eq("user_id", user.id)
    .eq("curso_id", curso.id)
    .maybeSingle();
  if (consultaError) {
    console.error("Não foi possível consultar a matrícula existente no Supabase.", consultaError);
    return apiError("Não foi possível validar a matrícula para pagamento.", 502);
  }
  if (matriculaExistente?.status === "pago") {
    return apiError("Este curso já está liberado para sua conta.", 409);
  }

  const { error: matriculaError } = await admin.from("matriculas").upsert(
    {
      user_id: user.id,
      user_email: user.email,
      curso_id: curso.id,
      status: "pendente",
      valor: curso.preco,
      mp_payment_id: null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id,curso_id" },
  );
  if (matriculaError) {
    console.error("Não foi possível criar a matrícula pendente no Supabase.", matriculaError);
    return apiError("Não foi possível registrar a matrícula para pagamento.", 502);
  }

  let origin: string;
  try {
    origin = originFor(request, runtimeEnv);
  } catch (error) {
    console.error("APP_URL inválida para o checkout.", error);
    return apiError("A URL pública do aplicativo não está configurada corretamente.", 500);
  }

  const preferenceResponse = await fetch("https://api.mercadopago.com/checkout/preferences", {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      items: [
        {
          id: curso.id,
          title: curso.titulo,
          quantity: 1,
          currency_id: "BRL",
          unit_price: curso.preco,
        },
      ],
      payer: { email: user.email },
      external_reference: `${user.id}:${curso.id}`,
      notification_url: `${origin}/api/webhooks/mercadopago`,
      back_urls: {
        success: `${origin}/?pagamento=sucesso&curso=${encodeURIComponent(curso.id)}`,
        pending: `${origin}/?pagamento=pendente&curso=${encodeURIComponent(curso.id)}`,
        failure: `${origin}/?pagamento=erro&curso=${encodeURIComponent(curso.id)}`,
      },
      auto_return: "approved",
    }),
  });

  let preference: unknown;
  try {
    preference = await preferenceResponse.json();
  } catch {
    preference = null;
  }

  if (!preferenceResponse.ok) {
    console.error("Mercado Pago recusou a criação da preferência.", preferenceResponse.status);
    return apiError("Não foi possível iniciar o pagamento no Mercado Pago.", 502);
  }

  if (!isRecord(preference) || typeof preference["init_point"] !== "string") {
    console.error("Mercado Pago retornou uma preferência sem init_point.");
    return apiError("O Mercado Pago não retornou o endereço do checkout.", 502);
  }

  return jsonResponse({ init_point: preference["init_point"] });
}

function extractPaymentId(url: URL, payload: unknown): string | undefined {
  const queryType = url.searchParams.get("type") ?? url.searchParams.get("topic");
  if (queryType && queryType !== "payment" && !queryType.startsWith("payment.")) return undefined;

  const queryId = url.searchParams.get("data.id") ?? url.searchParams.get("id");
  if (queryId) return queryId;
  if (!isRecord(payload)) return undefined;

  const bodyType = payload["type"];
  const action = payload["action"];
  const data = payload["data"];
  const dataRecord = isRecord(data) ? data : undefined;
  const isPaymentEvent =
    bodyType === "payment" ||
    (typeof action === "string" && action.startsWith("payment.")) ||
    dataRecord?.["type"] === "payment";
  if (!isPaymentEvent || !dataRecord) return undefined;

  const id = dataRecord["id"];
  return typeof id === "string" || typeof id === "number" ? String(id) : undefined;
}

async function webhook(request: Request, runtimeEnv: unknown): Promise<Response> {
  let payload: unknown = null;
  try {
    payload = await request.clone().json();
  } catch {
    // Not all Mercado Pago notifications include a JSON body; query parameters are supported too.
  }

  const paymentId = extractPaymentId(new URL(request.url), payload);
  if (!paymentId) return jsonResponse({ received: true });

  const token = paymentToken(runtimeEnv);
  if (!token) return apiError("Mercado Pago não configurado no servidor.", 500);

  const paymentResponse = await fetch(
    `https://api.mercadopago.com/v1/payments/${encodeURIComponent(paymentId)}`,
    { headers: { authorization: `Bearer ${token}` } },
  );
  if (!paymentResponse.ok) {
    console.error(
      "Não foi possível consultar a notificação no Mercado Pago.",
      paymentResponse.status,
    );
    return apiError("Não foi possível validar o pagamento.", 502);
  }

  let payment: unknown;
  try {
    payment = await paymentResponse.json();
  } catch {
    return apiError("Resposta inválida do Mercado Pago.", 502);
  }

  if (!isRecord(payment) || payment["status"] !== "approved")
    return jsonResponse({ received: true });

  const reference = payment["external_reference"];
  const amount = payment["transaction_amount"];
  const currency = payment["currency_id"];
  const referenceParts = typeof reference === "string" ? reference.split(":") : [];
  if (
    referenceParts.length !== 2 ||
    !referenceParts[0] ||
    !referenceParts[1] ||
    typeof amount !== "number" ||
    currency !== "BRL"
  ) {
    console.error("Pagamento aprovado sem referência, valor ou moeda válidos.");
    return jsonResponse({ received: true });
  }

  const [userId, cursoId] = referenceParts;
  const curso = catalogoInicial().find((item) => item.id === cursoId);
  if (!curso || Math.round(amount * 100) !== Math.round(curso.preco * 100)) {
    console.error("Pagamento aprovado não corresponde ao preço oficial do curso.");
    return jsonResponse({ received: true });
  }

  let admin;
  try {
    admin = createSupabaseAdmin(runtimeEnv);
  } catch (error) {
    console.error("Supabase administrativo indisponível para o webhook.", error);
    return apiError("Supabase não configurado corretamente no servidor.", 500);
  }

  const { error: matriculaError } = await admin
    .from("matriculas")
    .update({
      status: "pago",
      mp_payment_id: String(payment["id"] ?? paymentId),
      valor: amount,
      updated_at: new Date().toISOString(),
    })
    .eq("user_id", userId)
    .eq("curso_id", cursoId)
    .eq("status", "pendente");

  if (matriculaError) {
    console.error("Não foi possível confirmar a matrícula no Supabase.", matriculaError);
    return apiError("Não foi possível registrar a confirmação do pagamento.", 502);
  }

  return jsonResponse({ received: true });
}

export async function handlePaymentApi(
  request: Request,
  runtimeEnv: unknown,
): Promise<Response | null> {
  const path = new URL(request.url).pathname;
  if (path !== "/api/checkout/mercadopago" && path !== "/api/webhooks/mercadopago") return null;

  if (request.method !== "POST") {
    return new Response(null, {
      status: 405,
      headers: { allow: "POST", "cache-control": "no-store" },
    });
  }

  try {
    if (path === "/api/checkout/mercadopago") return await checkout(request, runtimeEnv);
    return await webhook(request, runtimeEnv);
  } catch (error) {
    console.error("Falha inesperada na API de pagamento.", error);
    return apiError("Ocorreu um erro ao processar o pagamento.", 500);
  }
}
