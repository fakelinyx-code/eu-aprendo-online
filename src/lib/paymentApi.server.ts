import { catalogoInicial } from "@/data/catalogo";
import { codigoCupomValido, normalizarCodigoCupom } from "@/data/cupons";
import { gerarCodigoRecibo, type MatriculaPagamento } from "@/data/recibo";
import { createSupabaseAdmin, getServerEnv } from "@/lib/supabaseAdmin";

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

function numeroFinito(value: unknown): number | null {
  if (typeof value !== "number" && typeof value !== "string") return null;
  if (typeof value === "string" && !value.trim()) return null;
  const numero = Number(value);
  return Number.isFinite(numero) ? numero : null;
}

async function consultarCupomAtivo(
  admin: Awaited<ReturnType<typeof createSupabaseAdmin>>,
  codigo: string,
): Promise<{ codigo: string; desconto: number } | null> {
  const normalizado = normalizarCodigoCupom(codigo);
  const { data, error } = await admin
    .from("cupons")
    .select("codigo,desconto_percentual,ativo")
    .eq("codigo", normalizado)
    .eq("ativo", true)
    .maybeSingle();
  if (error) {
    console.error("Não foi possível validar o código promocional no Supabase.", error);
    throw new Error("Não foi possível validar o código promocional.");
  }
  if (!data) return null;

  const desconto = numeroFinito(data.desconto_percentual);
  if (
    typeof data.codigo !== "string" ||
    data.codigo !== normalizado ||
    data.ativo !== true ||
    desconto === null ||
    desconto < 0 ||
    desconto > 95
  ) {
    console.error("O Supabase retornou dados inválidos para um código promocional.");
    throw new Error("Os dados deste código promocional são inválidos.");
  }
  return { codigo: normalizado, desconto };
}

function paymentToken(runtimeEnv: unknown): Promise<string | undefined> {
  return getServerEnv("MP_ACCESS_TOKEN", runtimeEnv);
}

async function originFor(request: Request, runtimeEnv: unknown): Promise<string> {
  const configuredUrl = await getServerEnv("APP_URL", runtimeEnv);
  const requestOrigin = new URL(request.url).origin;
  if (!configuredUrl) return requestOrigin;

  try {
    const url = new URL(configuredUrl);
    if (url.protocol === "https:" || url.protocol === "http:") return url.origin;
  } catch {
    // Invalid deployment config falls back to the current request origin.
  }
  return requestOrigin;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[char] ?? char;
  });
}

async function enviarEmailsDoRecibo(
  matricula: MatriculaPagamento,
  cursoTitulo: string,
  runtimeEnv: unknown,
): Promise<void> {
  const apiKey = await getServerEnv("RESEND_API_KEY", runtimeEnv);
  if (!apiKey) throw new Error("RESEND_API_KEY não configurada no ambiente do servidor.");

  const from =
    (await getServerEnv("RESEND_FROM_EMAIL", runtimeEnv)) ??
    "EuAprendoOnline <onboarding@resend.dev>";
  const pagamentoId = matricula.mp_payment_id;
  if (!pagamentoId) throw new Error("Matrícula aprovada sem ID de pagamento Mercado Pago.");

  const codigo = gerarCodigoRecibo(pagamentoId, matricula.id);
  const valor =
    matricula.valor?.toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
    }) ?? "Indisponível";
  const data = matricula.updated_at
    ? new Date(matricula.updated_at).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })
    : "Indisponível";
  const cursoSeguro = escapeHtml(cursoTitulo);
  const emailSeguro = escapeHtml(matricula.user_email);
  const pagamentoSeguro = escapeHtml(pagamentoId);
  const codigoSeguro = escapeHtml(codigo);
  const valorSeguro = escapeHtml(valor);
  const dataSegura = escapeHtml(data);
  const userIdSeguro = escapeHtml(matricula.user_id);

  const detalhes = `
    <p><strong>Código de Recibo:</strong> ${codigoSeguro}</p>
    <p><strong>Curso:</strong> ${cursoSeguro}</p>
    <p><strong>E-mail do aluno:</strong> ${emailSeguro}</p>
    <p><strong>Valor pago:</strong> ${valorSeguro}</p>
    <p><strong>Data/Hora da aprovação:</strong> ${dataSegura}</p>
    <p><strong>ID da transação Mercado Pago:</strong> ${pagamentoSeguro}</p>
    <p><strong>ID da matrícula:</strong> ${escapeHtml(matricula.id)}</p>
    <p><strong>ID do aluno:</strong> ${userIdSeguro}</p>
    <p style="color:#15803d;font-weight:700">PAGAMENTO APROVADO</p>`;

  async function enviar(to: string, subject: string, html: string, idempotencyKey: string) {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        authorization: `Bearer ${apiKey}`,
        "content-type": "application/json",
        "Idempotency-Key": idempotencyKey,
      },
      body: JSON.stringify({ from, to: [to], subject, html }),
    });
    if (!response.ok) {
      throw new Error(`Resend recusou o envio de e-mail (HTTP ${response.status}).`);
    }
  }

  const layout = `<main style="font-family:Arial,sans-serif;line-height:1.6;color:#172033;max-width:640px;margin:auto">
    <h1 style="color:#2457c5">EuAprendoOnline</h1>
    <h2>Recibo de Pagamento</h2>
    ${detalhes}
  </main>`;
  const chaveBase = `eao-recibo-${pagamentoId}`;

  await Promise.all([
    enviar(
      matricula.user_email,
      `Recibo de pagamento - ${cursoTitulo}`,
      layout,
      `${chaveBase}-aluno`,
    ),
    enviar(
      "bruno005wesley@gmail.com",
      `[Nova Venda] ${cursoTitulo} - ${matricula.user_email}`,
      `<main style="font-family:Arial,sans-serif;line-height:1.6;color:#172033">
        <h1>Nova venda aprovada</h1>${detalhes}
      </main>`,
      `${chaveBase}-admin`,
    ),
  ]);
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
  const cupomInformado = body["cupom_codigo"];
  if (cupomInformado !== undefined && typeof cupomInformado !== "string") {
    return apiError("Informe um código promocional válido.", 400);
  }
  const codigoCupom =
    typeof cupomInformado === "string" ? normalizarCodigoCupom(cupomInformado) : "";
  if (codigoCupom && !codigoCupomValido(codigoCupom)) {
    return apiError("Informe um código promocional válido.", 400);
  }

  const curso = catalogoInicial().find((item) => item.id === body["cursoId"]);
  if (!curso) return apiError("Curso não encontrado no catálogo.", 404);

  const authorization = request.headers.get("authorization") ?? "";
  const accessToken = /^Bearer\s+(.+)$/i.exec(authorization)?.[1];
  if (!accessToken) return apiError("Autenticação obrigatória.", 401);

  let admin;
  try {
    admin = await createSupabaseAdmin(runtimeEnv);
  } catch (error) {
    console.error("Supabase administrativo indisponível para checkout.", error);
    return apiError("Supabase não configurado corretamente no servidor.", 500);
  }

  const { data: authData, error: authError } = await admin.auth.getUser(accessToken);
  const user = authData.user;
  if (authError || !user?.id || !user.email) return apiError("Sessão inválida ou expirada.", 401);

  const { data: matriculaExistente, error: consultaError } = await admin
    .from("matriculas")
    .select("status,nome_certificado")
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

  const { data: configCurso, error: configError } = await admin
    .from("cursos_config")
    .select("preco,gratuito")
    .eq("curso_id", curso.id)
    .maybeSingle();
  if (configError) {
    console.error("Não foi possível consultar a configuração de preço do curso.", configError);
    return apiError("Não foi possível validar o preço atual do curso.", 502);
  }
  if (
    configCurso !== null &&
    (typeof configCurso.preco !== "number" ||
      !Number.isFinite(configCurso.preco) ||
      configCurso.preco < 0 ||
      typeof configCurso.gratuito !== "boolean")
  ) {
    console.error("A configuração de preço do curso contém dados inválidos.");
    return apiError("A configuração de preço do curso é inválida.", 502);
  }

  const preco = Number(configCurso?.preco ?? curso.preco);
  if (!Number.isFinite(preco) || preco < 0) {
    console.error("O preço do curso não é um número válido.");
    return apiError("O preço deste curso está inválido. Contate o suporte.", 502);
  }
  const gratuito = configCurso?.gratuito === true || preco <= 0;
  if (gratuito) {
    if (codigoCupom) return apiError("Cupons só podem ser usados em cursos pagos.", 400);
    const { error: matriculaGratisError } = await admin.from("matriculas").upsert(
      {
        user_id: user.id,
        user_email: user.email,
        curso_id: curso.id,
        status: "pago",
        valor: 0,
        valor_pago: 0,
        cupom_codigo: null,
        mp_payment_id: null,
        nome_certificado: matriculaExistente?.nome_certificado ?? null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id,curso_id" },
    );
    if (matriculaGratisError) {
      console.error("Não foi possível registrar a matrícula gratuita.", matriculaGratisError);
      return apiError("Não foi possível confirmar a matrícula gratuita.", 502);
    }

    return jsonResponse({ matricula_gratuita: true });
  }

  const token = await paymentToken(runtimeEnv);
  if (!token) return apiError("Mercado Pago não configurado no servidor.", 500);
  if (preco <= 0) return apiError("O preço do curso precisa ser maior que zero.", 400);

  let cupomAplicado: { codigo: string; desconto: number } | null = null;
  if (codigoCupom) {
    try {
      cupomAplicado = await consultarCupomAtivo(admin, codigoCupom);
    } catch (error) {
      return apiError(
        error instanceof Error ? error.message : "Não foi possível validar o código promocional.",
        502,
      );
    }
    if (!cupomAplicado) return apiError("Código promocional inválido ou inativo.", 404);
  }
  const precoFinal = Number((preco * (1 - (cupomAplicado?.desconto ?? 0) / 100)).toFixed(2));
  if (!Number.isFinite(precoFinal) || precoFinal <= 0) {
    return apiError("O desconto não pode reduzir o valor do curso a zero.", 400);
  }

  const { error: matriculaError } = await admin.from("matriculas").upsert(
    {
      user_id: user.id,
      user_email: user.email,
      curso_id: curso.id,
      status: "pendente",
      valor: precoFinal,
      valor_pago: precoFinal,
      cupom_codigo: cupomAplicado?.codigo ?? null,
      mp_payment_id: null,
      nome_certificado: matriculaExistente?.nome_certificado ?? null,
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
    origin = await originFor(request, runtimeEnv);
  } catch (error) {
    console.error("APP_URL inválida para o checkout.", error);
    return apiError("A URL pública do aplicativo não está configurada corretamente.", 500);
  }

  let preferenceResponse: Response;
  try {
    preferenceResponse = await fetch("https://api.mercadopago.com/checkout/preferences", {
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
            unit_price: precoFinal,
          },
        ],
        payer: { email: user.email },
        external_reference: `${user.id}:${curso.id}:${cupomAplicado?.codigo ?? "SEM-CUPOM"}:${precoFinal.toFixed(2)}`,
        metadata: {
          curso_id: curso.id,
          email: user.email,
          cupom_codigo: cupomAplicado?.codigo ?? null,
          valor_pago: precoFinal,
        },
        notification_url: `${origin}/api/webhooks/mercadopago`,
        back_urls: {
          success: `${origin}/?pagamento=sucesso&curso=${encodeURIComponent(curso.id)}`,
          pending: `${origin}/?pagamento=pendente&curso=${encodeURIComponent(curso.id)}`,
          failure: `${origin}/?pagamento=erro&curso=${encodeURIComponent(curso.id)}`,
        },
        auto_return: "approved",
      }),
    });
  } catch (error) {
    console.error("Falha de rede ao criar preferência no Mercado Pago.", error);
    return apiError("Não foi possível conectar ao Mercado Pago. Tente novamente.", 502);
  }

  let preference: unknown;
  try {
    preference = await preferenceResponse.json();
  } catch {
    preference = null;
  }

  if (!preferenceResponse.ok) {
    const detalhes =
      typeof preference === "object" && preference !== null
        ? preference
        : { resposta: await preferenceResponse.text().catch(() => "Resposta não JSON") };
    console.error(
      "Mercado Pago recusou a criação da preferência.",
      preferenceResponse.status,
      detalhes,
    );
    const mensagem =
      isRecord(preference) &&
      (typeof preference["message"] === "string" || typeof preference["error"] === "string")
        ? String(preference["message"] ?? preference["error"]).slice(0, 240)
        : "Revise os dados de pagamento e tente novamente.";
    return apiError(
      `O Mercado Pago não aceitou o pagamento (HTTP ${preferenceResponse.status}): ${mensagem}`,
      502,
    );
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
    dataRecord?.["type"] === "payment" ||
    (dataRecord !== undefined && bodyType === undefined && action === undefined);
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

  const token = await paymentToken(runtimeEnv);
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
  const metadata = isRecord(payment["metadata"]) ? payment["metadata"] : {};
  const amount =
    numeroFinito(payment["transaction_amount"]) ?? numeroFinito(metadata["valor_pago"]);
  const currency = payment["currency_id"];
  const referenceParts = typeof reference === "string" ? reference.split(":") : [];
  if (
    (referenceParts.length !== 2 && referenceParts.length !== 4) ||
    !referenceParts[0] ||
    !referenceParts[1] ||
    amount === null ||
    currency !== "BRL"
  ) {
    console.error("Pagamento aprovado sem referência, valor ou moeda válidos.");
    return jsonResponse({ received: true });
  }

  const [userId, cursoId] = referenceParts;
  const codigoReferencia =
    referenceParts.length === 4 && referenceParts[2] !== "SEM-CUPOM"
      ? normalizarCodigoCupom(referenceParts[2] ?? "")
      : null;
  const valorReferencia = referenceParts.length === 4 ? numeroFinito(referenceParts[3]) : null;
  const codigoMetadata =
    typeof metadata["cupom_codigo"] === "string"
      ? normalizarCodigoCupom(metadata["cupom_codigo"])
      : null;
  const valorMetadata = numeroFinito(metadata["valor_pago"]);
  if (
    (referenceParts.length === 4 &&
      ((referenceParts[2] !== "SEM-CUPOM" && !codigoCupomValido(codigoReferencia ?? "")) ||
        valorReferencia === null)) ||
    (codigoMetadata !== null && !codigoCupomValido(codigoMetadata)) ||
    (codigoReferencia !== null && codigoMetadata !== null && codigoReferencia !== codigoMetadata) ||
    (valorMetadata !== null && Math.round(amount * 100) !== Math.round(valorMetadata * 100)) ||
    (valorReferencia !== null && Math.round(amount * 100) !== Math.round(valorReferencia * 100))
  ) {
    console.error("Os metadados do pagamento aprovado não correspondem à referência.");
    return jsonResponse({ received: true });
  }

  const curso = catalogoInicial().find((item) => item.id === cursoId);
  if (!curso) {
    console.error("Pagamento aprovado referencia um curso inexistente.");
    return jsonResponse({ received: true });
  }

  let admin;
  try {
    admin = await createSupabaseAdmin(runtimeEnv);
  } catch (error) {
    console.error("Supabase administrativo indisponível para o webhook.", error);
    return apiError("Supabase não configurado corretamente no servidor.", 500);
  }

  const { data: matriculaPendente, error: consultaMatriculaError } = await admin
    .from("matriculas")
    .select("valor,valor_pago,cupom_codigo")
    .eq("user_id", userId)
    .eq("curso_id", cursoId)
    .eq("status", "pendente")
    .maybeSingle();
  if (consultaMatriculaError) {
    console.error(
      "Não foi possível validar o valor pendente da matrícula.",
      consultaMatriculaError,
    );
    return apiError("Não foi possível validar o valor do pagamento.", 502);
  }
  if (!matriculaPendente) return jsonResponse({ received: true });
  const valorPendente =
    numeroFinito(matriculaPendente.valor_pago) ?? numeroFinito(matriculaPendente.valor);
  const codigoPendente =
    typeof matriculaPendente.cupom_codigo === "string"
      ? normalizarCodigoCupom(matriculaPendente.cupom_codigo)
      : null;
  if (
    valorPendente === null ||
    Math.round(amount * 100) !== Math.round(valorPendente * 100) ||
    (codigoPendente !== null && !codigoCupomValido(codigoPendente)) ||
    (codigoPendente !== null &&
      ((codigoReferencia !== null && codigoReferencia !== codigoPendente) ||
        (codigoMetadata !== null && codigoMetadata !== codigoPendente))) ||
    (codigoPendente === null && codigoReferencia !== null && codigoMetadata !== null)
  ) {
    console.error("Pagamento aprovado não corresponde ao valor registrado para a matrícula.");
    return jsonResponse({ received: true });
  }
  const cupomAprovado = codigoPendente ?? codigoReferencia ?? codigoMetadata;

  const { data: matriculasAtualizadas, error: matriculaError } = await admin
    .from("matriculas")
    .update({
      status: "pago",
      mp_payment_id: String(payment["id"] ?? paymentId),
      valor: amount,
      valor_pago: amount,
      cupom_codigo: cupomAprovado,
      updated_at: new Date().toISOString(),
    })
    .eq("user_id", userId)
    .eq("curso_id", cursoId)
    .eq("status", "pendente")
    .select(
      "id,user_id,user_email,curso_id,status,valor,valor_pago,cupom_codigo,mp_payment_id,updated_at,nome_certificado",
    );

  if (matriculaError) {
    console.error("Não foi possível confirmar a matrícula no Supabase.", matriculaError);
    return apiError("Não foi possível registrar a confirmação do pagamento.", 502);
  }

  const row = Array.isArray(matriculasAtualizadas)
    ? matriculasAtualizadas.find(isRecord)
    : isRecord(matriculasAtualizadas)
      ? matriculasAtualizadas
      : undefined;
  if (!row) return jsonResponse({ received: true });

  if (
    typeof row["id"] !== "string" ||
    typeof row["user_id"] !== "string" ||
    typeof row["user_email"] !== "string" ||
    typeof row["curso_id"] !== "string" ||
    typeof row["status"] !== "string" ||
    (typeof row["valor"] !== "number" && row["valor"] !== null) ||
    (typeof row["valor_pago"] !== "number" && row["valor_pago"] !== null) ||
    (typeof row["cupom_codigo"] !== "string" && row["cupom_codigo"] !== null) ||
    (typeof row["mp_payment_id"] !== "string" && row["mp_payment_id"] !== null) ||
    (typeof row["updated_at"] !== "string" && row["updated_at"] !== null)
  ) {
    console.error("A matrícula aprovada retornou dados incompletos para emissão do recibo.");
    return apiError("Pagamento confirmado, mas os dados do recibo estão incompletos.", 502);
  }

  try {
    await enviarEmailsDoRecibo(
      {
        id: row["id"],
        user_id: row["user_id"],
        user_email: row["user_email"],
        curso_id: row["curso_id"],
        status: row["status"],
        valor: row["valor"],
        valor_pago: row["valor_pago"],
        cupom_codigo: row["cupom_codigo"],
        mp_payment_id: row["mp_payment_id"],
        updated_at: row["updated_at"],
      },
      curso.titulo,
      runtimeEnv,
    );
  } catch (error) {
    console.error("Pagamento confirmado, mas o envio do recibo por e-mail falhou.", error);
    return apiError(
      "Pagamento confirmado, mas não foi possível enviar os recibos por e-mail.",
      502,
    );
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
