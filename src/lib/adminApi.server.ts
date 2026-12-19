import { emailEhAdmin, EMAIL_ADMIN_PADRAO } from "@/data/adminAuth";
import { gerarCodigoRecibo, type MatriculaPagamento } from "@/data/recibo";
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

function isMatriculaPagamento(value: unknown): value is MatriculaPagamento {
  if (!isRecord(value)) return false;
  return (
    typeof value["id"] === "string" &&
    typeof value["user_id"] === "string" &&
    typeof value["user_email"] === "string" &&
    typeof value["curso_id"] === "string" &&
    typeof value["status"] === "string" &&
    (typeof value["valor"] === "number" || value["valor"] === null) &&
    (typeof value["mp_payment_id"] === "string" || value["mp_payment_id"] === null) &&
    (typeof value["updated_at"] === "string" || value["updated_at"] === null)
  );
}

async function consultarMatriculas(request: Request, runtimeEnv: unknown): Promise<Response> {
  const authorization = request.headers.get("authorization") ?? "";
  const accessToken = /^Bearer\s+(.+)$/i.exec(authorization)?.[1];
  if (!accessToken) return jsonResponse({ error: "Autenticação obrigatória." }, 401);

  let supabaseAdmin;
  try {
    supabaseAdmin = createSupabaseAdmin(runtimeEnv);
  } catch (error) {
    console.error("Supabase administrativo indisponível para consulta de matrículas.", error);
    return jsonResponse({ error: "Supabase não configurado corretamente no servidor." }, 500);
  }

  const { data: authData, error: authError } = await supabaseAdmin.auth.getUser(accessToken);
  if (authError || !authData.user) {
    return jsonResponse({ error: "Sessão inválida ou expirada." }, 401);
  }

  const emailAdmin = readServerEnv("ADMIN_EMAIL", runtimeEnv) || EMAIL_ADMIN_PADRAO;
  if (!emailEhAdmin(authData.user.email, emailAdmin)) {
    return jsonResponse({ error: "Acesso restrito ao administrador." }, 403);
  }

  const busca = new URL(request.url).searchParams.get("busca")?.trim() ?? "";
  if (!busca || busca.length > 200) {
    return jsonResponse({ error: "Informe um termo de busca válido." }, 400);
  }

  const codigo = /^EAO-(.+)-([A-Z0-9]{4})$/i.exec(busca);
  const pagamentoId = codigo?.[1] ?? busca;
  const selecionar = "id,user_id,user_email,curso_id,status,valor,mp_payment_id,updated_at";
  const [porPagamento, porEmail] = await Promise.all([
    supabaseAdmin.from("matriculas").select(selecionar).eq("mp_payment_id", pagamentoId),
    supabaseAdmin.from("matriculas").select(selecionar).ilike("user_email", `%${busca}%`),
  ]);

  if (porPagamento.error || porEmail.error) {
    console.error(
      "Não foi possível consultar matrículas para o administrador.",
      porPagamento.error ?? porEmail.error,
    );
    return jsonResponse({ error: "Não foi possível consultar as matrículas." }, 502);
  }

  const encontrados: unknown[] = [...(porPagamento.data ?? []), ...(porEmail.data ?? [])];
  const matriculasValidas = encontrados.filter(isMatriculaPagamento);
  if (matriculasValidas.length !== encontrados.length) {
    console.error("Supabase retornou dados inválidos na consulta administrativa de matrículas.");
    return jsonResponse({ error: "Resposta inválida ao consultar as matrículas." }, 502);
  }

  const unicos = new Map(matriculasValidas.map((matricula) => [matricula.id, matricula]));
  const matriculas = [...unicos.values()].filter((matricula) => {
    if (!codigo) return true;
    return (
      matricula.mp_payment_id !== null &&
      gerarCodigoRecibo(matricula.mp_payment_id, matricula.id).toUpperCase() === busca.toUpperCase()
    );
  });

  return jsonResponse({ matriculas });
}

export async function handleAdminApi(
  request: Request,
  runtimeEnv: unknown,
): Promise<Response | null> {
  const url = new URL(request.url);
  if (url.pathname !== "/api/admin/matriculas") return null;

  if (request.method !== "GET") {
    return new Response(null, {
      status: 405,
      headers: { allow: "GET", "cache-control": "no-store" },
    });
  }

  try {
    return await consultarMatriculas(request, runtimeEnv);
  } catch (error) {
    console.error("Falha inesperada na API administrativa.", error);
    return jsonResponse({ error: "Ocorreu um erro ao consultar as matrículas." }, 500);
  }
}
