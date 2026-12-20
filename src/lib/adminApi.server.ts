import { catalogoInicial } from "@/data/catalogo";
import { emailEhAdmin, EMAIL_ADMIN_PADRAO } from "@/data/adminAuth";
import {
  codigoCupomValido,
  normalizarCodigoCupom,
  type CupomAplicado,
  type CupomDesempenho,
  type NovoCupom,
} from "@/data/cupons";
import {
  validarConfiguracoesPreco,
  type ConfiguracaoPrecoAdmin,
  type ConfiguracaoPrecoCurso,
} from "@/data/cursoConfig";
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
    (typeof value["updated_at"] === "string" || value["updated_at"] === null) &&
    (value["nome_certificado"] === undefined ||
      typeof value["nome_certificado"] === "string" ||
      value["nome_certificado"] === null) &&
    (value["cupom_codigo"] === undefined ||
      typeof value["cupom_codigo"] === "string" ||
      value["cupom_codigo"] === null) &&
    (value["valor_pago"] === undefined ||
      typeof value["valor_pago"] === "number" ||
      value["valor_pago"] === null)
  );
}

function numeroFinito(value: unknown): number | null {
  if (typeof value !== "number" && typeof value !== "string") return null;
  if (typeof value === "string" && !value.trim()) return null;
  const numero = Number(value);
  return Number.isFinite(numero) ? numero : null;
}

function percentualValido(value: unknown, maximo: number): number | null {
  const percentual = numeroFinito(value);
  return percentual !== null && percentual >= 0 && percentual <= maximo ? percentual : null;
}

type AdminClient = Awaited<ReturnType<typeof createSupabaseAdmin>>;
type AuthenticatedUser = {
  id: string;
  email?: string;
  user_metadata?: Record<string, unknown>;
};

async function verificarSessao(
  request: Request,
  runtimeEnv: unknown,
): Promise<{ admin: AdminClient; user: AuthenticatedUser } | { response: Response }> {
  const authorization = request.headers.get("authorization") ?? "";
  const accessToken = /^Bearer\s+(.+)$/i.exec(authorization)?.[1];
  if (!accessToken) {
    return { response: jsonResponse({ error: "Autenticação obrigatória." }, 401) };
  }

  let supabaseAdmin;
  try {
    supabaseAdmin = await createSupabaseAdmin(runtimeEnv);
  } catch (error) {
    console.error("Supabase administrativo indisponível para consulta de matrículas.", error);
    return {
      response: jsonResponse({ error: "Supabase não configurado corretamente no servidor." }, 500),
    };
  }

  const { data: authData, error: authError } = await supabaseAdmin.auth.getUser(accessToken);
  if (authError || !authData.user) {
    return { response: jsonResponse({ error: "Sessão inválida ou expirada." }, 401) };
  }

  return { admin: supabaseAdmin, user: authData.user };
}

async function verificarAdministrador(
  request: Request,
  runtimeEnv: unknown,
): Promise<{ admin: AdminClient } | { response: Response }> {
  const sessao = await verificarSessao(request, runtimeEnv);
  if ("response" in sessao) return sessao;

  const emailAdmin = (await getServerEnv("ADMIN_EMAIL", runtimeEnv)) || EMAIL_ADMIN_PADRAO;
  if (!emailEhAdmin(sessao.user.email, emailAdmin)) {
    return { response: jsonResponse({ error: "Acesso restrito ao administrador." }, 403) };
  }

  return { admin: sessao.admin };
}

const SELECAO_MATRICULA_ALUNO =
  "id,user_id,user_email,curso_id,status,valor,mp_payment_id,updated_at,nome_certificado";

async function carregarMatriculasDoAluno(
  admin: AdminClient,
  userId: string,
): Promise<{ matriculas: MatriculaPagamento[] } | { response: Response }> {
  const { data, error } = await admin
    .from("matriculas")
    .select(SELECAO_MATRICULA_ALUNO)
    .eq("user_id", userId)
    .eq("status", "pago")
    .order("updated_at", { ascending: false })
    .limit(500);
  if (error) {
    console.error("Não foi possível carregar as matrículas do aluno autenticado.", error);
    return { response: jsonResponse({ error: "Não foi possível carregar suas matrículas." }, 502) };
  }

  const matriculas = (data ?? []).filter(isMatriculaPagamento);
  if (matriculas.length !== (data ?? []).length) {
    console.error("Supabase retornou dados inválidos nas matrículas do aluno.");
    return {
      response: jsonResponse({ error: "Resposta inválida ao carregar suas matrículas." }, 502),
    };
  }

  let nomeCanonico = matriculas
    .find((row) => row.nome_certificado?.trim())
    ?.nome_certificado?.trim();
  if (!nomeCanonico && matriculas.some((row) => !row.nome_certificado?.trim())) {
    const { data: authData, error: authError } = await admin.auth.admin.getUserById(userId);
    if (authError || !authData.user) {
      console.error("Não foi possível carregar os metadados atuais do aluno.", authError);
      return {
        response: jsonResponse({ error: "Não foi possível validar o nome do certificado." }, 502),
      };
    }

    const metadata = authData.user.user_metadata;
    if (metadata["nome_travado"] === true) {
      const nomeMetadata =
        typeof metadata["nome_certificado"] === "string"
          ? metadata["nome_certificado"].trim()
          : typeof metadata["full_name"] === "string"
            ? metadata["full_name"].trim()
            : "";
      if (nomeMetadata) nomeCanonico = nomeMetadata;
    }
  }

  if (nomeCanonico) {
    const matriculasSemNome = matriculas.filter((row) => !row.nome_certificado?.trim());
    if (matriculasSemNome.length > 0) {
      const { error: atualizacaoError } = await admin
        .from("matriculas")
        .update({ nome_certificado: nomeCanonico })
        .eq("user_id", userId)
        .eq("status", "pago")
        .is("nome_certificado", null);
      if (atualizacaoError) {
        console.error(
          "Não foi possível sincronizar o nome travado nas matrículas.",
          atualizacaoError,
        );
        return {
          response: jsonResponse(
            { error: "Não foi possível sincronizar o nome do certificado." },
            502,
          ),
        };
      }
    }

    return {
      matriculas: matriculas.map((row) =>
        row.nome_certificado?.trim() ? row : { ...row, nome_certificado: nomeCanonico },
      ),
    };
  }

  return { matriculas };
}

async function consultarMatriculasDoAluno(admin: AdminClient, userId: string): Promise<Response> {
  const resultado = await carregarMatriculasDoAluno(admin, userId);
  if ("response" in resultado) return resultado.response;
  return jsonResponse({ matriculas: resultado.matriculas });
}

async function travarNomeNaMatricula(
  request: Request,
  admin: AdminClient,
  user: AuthenticatedUser,
): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: "Corpo JSON inválido." }, 400);
  }

  if (!isRecord(body) || typeof body["curso_id"] !== "string" || typeof body["nome"] !== "string") {
    return jsonResponse({ error: "Informe o curso e o nome completo." }, 400);
  }
  const cursoId = body["curso_id"].trim();
  const nomeInformado = body["nome"].trim().replace(/\s+/g, " ");
  if (!cursoId || cursoId.length > 200) {
    return jsonResponse({ error: "Informe um curso válido." }, 400);
  }
  if (nomeInformado.length < 3 || nomeInformado.length > 120) {
    return jsonResponse({ error: "O nome deve ter entre 3 e 120 caracteres." }, 400);
  }

  const resultado = await carregarMatriculasDoAluno(admin, user.id);
  if ("response" in resultado) return resultado.response;
  const matricula = resultado.matriculas.find((row) => row.curso_id === cursoId);
  if (!matricula) {
    return jsonResponse(
      { error: "Não foi encontrada uma matrícula aprovada para este curso." },
      404,
    );
  }

  const { data: authData, error: authError } = await admin.auth.admin.getUserById(user.id);
  if (authError || !authData.user) {
    console.error("Não foi possível carregar os metadados do aluno para travar o nome.", authError);
    return jsonResponse({ error: "Não foi possível validar sua conta." }, 502);
  }
  const metadata = authData.user.user_metadata;
  const nomeExistente =
    matricula.nome_certificado?.trim() ||
    resultado.matriculas.find((row) => row.nome_certificado?.trim())?.nome_certificado?.trim() ||
    (metadata["nome_travado"] === true
      ? typeof metadata["nome_certificado"] === "string"
        ? metadata["nome_certificado"].trim()
        : typeof metadata["full_name"] === "string"
          ? metadata["full_name"].trim()
          : ""
      : "");
  const nomeCanonico = nomeExistente || nomeInformado;

  if (!nomeExistente && metadata["nome_confirmado"] !== true) {
    return jsonResponse({ error: "Confirme primeiro seu nome para o certificado." }, 403);
  }

  if (!matricula.nome_certificado?.trim()) {
    const { data: atualizadas, error: atualizacaoError } = await admin
      .from("matriculas")
      .update({ nome_certificado: nomeCanonico })
      .eq("user_id", user.id)
      .eq("curso_id", cursoId)
      .eq("status", "pago")
      .is("nome_certificado", null)
      .select("id,nome_certificado");
    if (atualizacaoError) {
      console.error("Não foi possível gravar o nome travado na matrícula.", atualizacaoError);
      return jsonResponse({ error: "Não foi possível gravar o nome na matrícula." }, 502);
    }
    if (!atualizadas?.length) {
      const { data: atual, error: consultaError } = await admin
        .from("matriculas")
        .select("id,nome_certificado")
        .eq("user_id", user.id)
        .eq("curso_id", cursoId)
        .eq("status", "pago")
        .limit(1);
      if (consultaError || !atual?.length || !isRecord(atual[0])) {
        console.error("Não foi possível confirmar o nome salvo na matrícula.", consultaError);
        return jsonResponse({ error: "Não foi possível confirmar a matrícula atualizada." }, 502);
      }
      const nomeConcorrente = atual[0]["nome_certificado"];
      if (typeof nomeConcorrente === "string" && nomeConcorrente.trim()) {
        return await salvarNomeAutenticado(
          admin,
          user.id,
          authData.user.user_metadata,
          nomeConcorrente.trim(),
        );
      }
      return jsonResponse(
        { error: "A matrícula mudou durante a confirmação; tente novamente." },
        409,
      );
    }
  }

  return await salvarNomeAutenticado(admin, user.id, metadata, nomeCanonico);
}

async function salvarNomeAutenticado(
  admin: AdminClient,
  userId: string,
  metadadosAtuais: Record<string, unknown>,
  nome: string,
): Promise<Response> {
  const { error } = await admin.auth.admin.updateUserById(userId, {
    user_metadata: {
      ...metadadosAtuais,
      full_name: nome,
      nome_certificado: nome,
      nome_confirmado: true,
      nome_travado: true,
    },
  });
  if (error) {
    console.error("Não foi possível sincronizar o nome travado nos metadados do aluno.", error);
    return jsonResponse(
      { error: "O nome foi gravado na matrícula, mas não foi possível sincronizar sua conta." },
      502,
    );
  }
  return jsonResponse({ travado: true, nome_certificado: nome });
}

async function consultarMatriculas(request: Request, admin: AdminClient): Promise<Response> {
  const busca = new URL(request.url).searchParams.get("busca")?.trim() ?? "";
  const selecionar =
    "id,user_id,user_email,curso_id,status,valor,mp_payment_id,updated_at,nome_certificado";
  if (!busca) {
    const { data, error } = await admin
      .from("matriculas")
      .select(selecionar)
      .eq("status", "pago")
      .order("updated_at", { ascending: false })
      .limit(100);
    if (error) {
      console.error("Não foi possível carregar matrículas recentes para o administrador.", error);
      return jsonResponse({ error: "Não foi possível carregar as matrículas recentes." }, 502);
    }

    const matriculas = (data ?? []).filter(isMatriculaPagamento);
    if (matriculas.length !== (data ?? []).length) {
      console.error("Supabase retornou dados inválidos nas matrículas recentes.");
      return jsonResponse({ error: "Resposta inválida ao carregar as matrículas." }, 502);
    }
    return jsonResponse({ matriculas });
  }
  if (busca.length > 200) {
    return jsonResponse({ error: "Informe um termo de busca válido." }, 400);
  }

  const codigo = /^EAO-(.+)-([A-Z0-9]{4})$/i.exec(busca);
  const pagamentoId = codigo?.[1] ?? busca;
  const [porPagamento, porEmail] = await Promise.all([
    admin.from("matriculas").select(selecionar).eq("mp_payment_id", pagamentoId),
    admin.from("matriculas").select(selecionar).ilike("user_email", `%${busca}%`),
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

async function encontrarUsuarioPorEmail(admin: AdminClient, email: string) {
  const perPage = 1000;
  for (let page = 1; page <= 100; page += 1) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage });
    if (error) throw error;
    const usuario = data.users.find((user) => user.email?.toLowerCase() === email);
    if (usuario) return usuario;
    if (data.users.length < perPage) break;
  }
  return null;
}

async function liberarAcesso(request: Request, admin: AdminClient): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: "Corpo JSON inválido." }, 400);
  }

  if (
    !isRecord(body) ||
    typeof body["email"] !== "string" ||
    typeof body["curso_id"] !== "string"
  ) {
    return jsonResponse({ error: "Informe o e-mail e o curso para liberar o acesso." }, 400);
  }

  const email = body["email"].trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    return jsonResponse({ error: "Informe um e-mail válido." }, 400);
  }
  const cursos =
    body["curso_id"] === "todos"
      ? catalogoInicial()
      : catalogoInicial().filter((curso) => curso.id === body["curso_id"]);
  if (cursos.length === 0) {
    return jsonResponse({ error: "Curso não encontrado no catálogo." }, 404);
  }

  let usuario;
  try {
    usuario = await encontrarUsuarioPorEmail(admin, email);
    if (!usuario) {
      const { data, error } = await admin.auth.admin.createUser({
        email,
        email_confirm: false,
      });
      if (error) throw error;
      usuario = data.user;
    }
  } catch (error) {
    console.error("Não foi possível localizar o usuário para liberar o curso.", error);
    return jsonResponse({ error: "Não foi possível preparar a conta do aluno." }, 502);
  }
  if (!usuario?.id) {
    return jsonResponse({ error: "Não foi possível preparar a conta do aluno." }, 502);
  }

  const agora = new Date().toISOString();
  const { data: atuais, error: consultaError } = await admin
    .from("matriculas")
    .select("curso_id,status,valor,valor_pago,cupom_codigo,mp_payment_id,nome_certificado")
    .eq("user_id", usuario.id)
    .in(
      "curso_id",
      cursos.map((curso) => curso.id),
    );
  if (consultaError) {
    console.error(
      "Não foi possível consultar matrículas atuais antes da liberação.",
      consultaError,
    );
    return jsonResponse({ error: "Não foi possível consultar as matrículas atuais." }, 502);
  }
  if (
    !Array.isArray(atuais) ||
    !atuais.every(
      (row) =>
        isRecord(row) &&
        typeof row["curso_id"] === "string" &&
        typeof row["status"] === "string" &&
        (typeof row["valor"] === "number" || row["valor"] === null) &&
        (row["valor_pago"] === undefined ||
          typeof row["valor_pago"] === "number" ||
          row["valor_pago"] === null) &&
        (row["cupom_codigo"] === undefined ||
          typeof row["cupom_codigo"] === "string" ||
          row["cupom_codigo"] === null) &&
        (typeof row["mp_payment_id"] === "string" || row["mp_payment_id"] === null) &&
        (row["nome_certificado"] === undefined ||
          typeof row["nome_certificado"] === "string" ||
          row["nome_certificado"] === null),
    )
  ) {
    console.error("Supabase retornou dados inválidos antes da liberação manual.");
    return jsonResponse({ error: "Não foi possível validar as matrículas atuais." }, 502);
  }
  const matriculasAtuais = new Map(atuais.map((row) => [row.curso_id, row]));
  const matriculas = cursos.map((curso) => ({
    user_id: usuario.id,
    user_email: email,
    curso_id: curso.id,
    status: "pago",
    valor: matriculasAtuais.get(curso.id)?.valor ?? 0,
    valor_pago:
      matriculasAtuais.get(curso.id)?.valor_pago ?? matriculasAtuais.get(curso.id)?.valor ?? 0,
    cupom_codigo: matriculasAtuais.get(curso.id)?.cupom_codigo ?? null,
    mp_payment_id: matriculasAtuais.get(curso.id)?.mp_payment_id ?? null,
    nome_certificado: matriculasAtuais.get(curso.id)?.nome_certificado ?? null,
    updated_at: agora,
  }));
  const { error } = await admin.from("matriculas").upsert(matriculas, {
    onConflict: "user_id,curso_id",
  });
  if (error) {
    console.error("Não foi possível liberar manualmente os cursos no Supabase.", error);
    return jsonResponse({ error: "Não foi possível liberar o acesso." }, 502);
  }
  return jsonResponse({ liberadas: matriculas.length, email });
}

async function revogarAcesso(request: Request, admin: AdminClient): Promise<Response> {
  const id = new URL(request.url).searchParams.get("id")?.trim();
  if (!id || id.length > 200) {
    return jsonResponse({ error: "Informe uma matrícula válida para revogar." }, 400);
  }
  const { data, error } = await admin
    .from("matriculas")
    .update({ status: "revogado", updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("status", "pago")
    .select("id");
  if (error) {
    console.error("Não foi possível revogar o acesso à matrícula.", error);
    return jsonResponse({ error: "Não foi possível revogar o acesso." }, 502);
  }
  if (!data?.length) return jsonResponse({ error: "Matrícula não encontrada." }, 404);
  return jsonResponse({ revogada: true });
}

async function carregarConfiguracoes(admin: AdminClient): Promise<ConfiguracaoPrecoCurso[]> {
  const { data, error } = await admin.from("cursos_config").select("curso_id,preco,gratuito");
  if (error) throw error;
  return validarConfiguracoesPreco(data);
}

async function listarConfiguracoesPublicas(runtimeEnv: unknown): Promise<Response> {
  const admin = await createSupabaseAdmin(runtimeEnv);
  const configuracoes = await carregarConfiguracoes(admin);
  return jsonResponse({ configuracoes });
}

async function listarConfiguracoesAdmin(admin: AdminClient): Promise<Response> {
  const configuracoes = await carregarConfiguracoes(admin);
  const porCurso = new Map(configuracoes.map((config) => [config.curso_id, config]));
  const cursos: ConfiguracaoPrecoAdmin[] = catalogoInicial().map((curso) => {
    const config = porCurso.get(curso.id);
    return {
      curso_id: curso.id,
      titulo: curso.titulo,
      preco: config?.preco ?? curso.preco,
      gratuito: config?.gratuito ?? false,
    };
  });
  return jsonResponse({ cursos });
}

async function salvarConfiguracaoAdmin(request: Request, admin: AdminClient): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: "Corpo JSON inválido." }, 400);
  }

  if (
    !isRecord(body) ||
    typeof body["curso_id"] !== "string" ||
    typeof body["preco"] !== "number" ||
    !Number.isFinite(body["preco"]) ||
    body["preco"] < 0 ||
    typeof body["gratuito"] !== "boolean"
  ) {
    return jsonResponse({ error: "Informe curso, preço e status de gratuidade válidos." }, 400);
  }

  if (!catalogoInicial().some((curso) => curso.id === body["curso_id"])) {
    return jsonResponse({ error: "Curso não encontrado no catálogo." }, 404);
  }

  const configuracao: ConfiguracaoPrecoCurso = {
    curso_id: body["curso_id"],
    preco: body["preco"],
    gratuito: body["gratuito"],
  };
  const { error } = await admin.from("cursos_config").upsert(configuracao, {
    onConflict: "curso_id",
  });
  if (error) {
    console.error("Não foi possível salvar a configuração do curso.", error);
    return jsonResponse({ error: "Não foi possível salvar o preço do curso." }, 502);
  }

  return jsonResponse({ configuracao });
}

async function validarCupomPublico(request: Request, runtimeEnv: unknown): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: "Corpo JSON inválido." }, 400);
  }
  if (!isRecord(body) || typeof body["codigo"] !== "string") {
    return jsonResponse({ error: "Informe um código promocional." }, 400);
  }

  const codigo = normalizarCodigoCupom(body["codigo"]);
  if (!codigoCupomValido(codigo)) {
    return jsonResponse({ error: "Código promocional inválido ou inativo." }, 404);
  }

  let admin: AdminClient;
  try {
    admin = await createSupabaseAdmin(runtimeEnv);
  } catch (error) {
    console.error("Supabase administrativo indisponível para validar o cupom.", error);
    return jsonResponse({ error: "Supabase não configurado corretamente no servidor." }, 500);
  }

  const { data, error } = await admin
    .from("cupons")
    .select("codigo,desconto_percentual,ativo")
    .eq("codigo", codigo)
    .eq("ativo", true)
    .maybeSingle();
  if (error) {
    console.error("Não foi possível consultar o código promocional.", error);
    return jsonResponse({ error: "Não foi possível validar o código promocional." }, 502);
  }
  const desconto = data ? percentualValido(data.desconto_percentual, 95) : null;
  if (!data || data.codigo !== codigo || data.ativo !== true || desconto === null) {
    return jsonResponse({ error: "Código promocional inválido ou inativo." }, 404);
  }

  const cupom: CupomAplicado = { codigo, desconto_percentual: desconto };
  return jsonResponse({ cupom });
}

async function listarCuponsAdmin(admin: AdminClient): Promise<Response> {
  const { data: cupons, error: erroCupons } = await admin
    .from("cupons")
    .select("codigo,vendedor_nome,desconto_percentual,comissao_percentual,ativo,created_at")
    .order("created_at", { ascending: false });
  if (erroCupons) {
    console.error("Não foi possível listar os códigos promocionais.", erroCupons);
    return jsonResponse({ error: "Não foi possível carregar os códigos promocionais." }, 502);
  }
  if (!cupons?.length) return jsonResponse({ cupons: [] });

  const vendas: unknown[] = [];
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await admin
      .from("matriculas")
      .select("cupom_codigo,valor_pago")
      .eq("status", "pago")
      .order("id", { ascending: true })
      .range(offset, offset + 999);
    if (error) {
      console.error("Não foi possível carregar as vendas dos cupons.", error);
      return jsonResponse({ error: "Não foi possível calcular o desempenho dos códigos." }, 502);
    }
    const pagina = data ?? [];
    vendas.push(...pagina);
    if (pagina.length < 1000) break;
  }

  const agregados = new Map<string, { vendas: number; totalCentavos: number }>();
  for (const venda of vendas) {
    if (!isRecord(venda) || typeof venda["cupom_codigo"] !== "string") continue;
    const codigo = normalizarCodigoCupom(venda["cupom_codigo"]);
    const valor = numeroFinito(venda["valor_pago"]);
    if (!codigoCupomValido(codigo) || valor === null || valor < 0) {
      console.error("Uma matrícula paga possui dados inválidos de cupom ou valor pago.");
      return jsonResponse(
        { error: "Existem dados inválidos nas vendas associadas aos cupons." },
        502,
      );
    }
    const atual = agregados.get(codigo) ?? { vendas: 0, totalCentavos: 0 };
    atual.vendas += 1;
    atual.totalCentavos += Math.round(valor * 100);
    agregados.set(codigo, atual);
  }

  const resultado: CupomDesempenho[] = [];
  for (const item of cupons) {
    if (
      !isRecord(item) ||
      typeof item["codigo"] !== "string" ||
      typeof item["vendedor_nome"] !== "string" ||
      typeof item["ativo"] !== "boolean"
    ) {
      console.error("O Supabase retornou um código promocional inválido.");
      return jsonResponse({ error: "A resposta dos códigos promocionais é inválida." }, 502);
    }
    const desconto = percentualValido(item["desconto_percentual"], 95);
    const comissao = percentualValido(item["comissao_percentual"], 100);
    const codigo = normalizarCodigoCupom(item["codigo"]);
    if (!codigoCupomValido(codigo) || desconto === null || comissao === null) {
      console.error("O Supabase retornou percentuais inválidos em um código promocional.");
      return jsonResponse({ error: "A configuração de um código promocional é inválida." }, 502);
    }
    const agregado = agregados.get(codigo) ?? { vendas: 0, totalCentavos: 0 };
    resultado.push({
      codigo,
      vendedor_nome: item["vendedor_nome"],
      desconto_percentual: desconto,
      comissao_percentual: comissao,
      ativo: item["ativo"],
      created_at: typeof item["created_at"] === "string" ? item["created_at"] : null,
      vendas: agregado.vendas,
      total_faturado: agregado.totalCentavos / 100,
      comissao_a_pagar: Math.round((agregado.totalCentavos * comissao) / 100) / 100,
    });
  }
  return jsonResponse({ cupons: resultado });
}

async function criarCupom(request: Request, admin: AdminClient): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: "Corpo JSON inválido." }, 400);
  }
  if (
    !isRecord(body) ||
    typeof body["codigo"] !== "string" ||
    typeof body["vendedor_nome"] !== "string"
  ) {
    return jsonResponse({ error: "Informe o código, o vendedor e os percentuais do cupom." }, 400);
  }
  const codigo = normalizarCodigoCupom(body["codigo"]);
  const vendedorNome = body["vendedor_nome"].trim().replace(/\s+/g, " ");
  const desconto = percentualValido(body["desconto_percentual"], 95);
  const comissao = percentualValido(body["comissao_percentual"], 100);
  if (!codigoCupomValido(codigo)) {
    return jsonResponse({ error: "O código deve conter de 3 a 32 letras ou números." }, 400);
  }
  if (
    vendedorNome.length < 2 ||
    vendedorNome.length > 120 ||
    desconto === null ||
    comissao === null
  ) {
    return jsonResponse({ error: "Informe vendedor e percentuais válidos." }, 400);
  }

  const novoCupom: NovoCupom = {
    codigo,
    vendedor_nome: vendedorNome,
    desconto_percentual: desconto,
    comissao_percentual: comissao,
  };
  const { error } = await admin.from("cupons").insert({ ...novoCupom, ativo: true });
  if (error) {
    if (error.code === "23505") {
      return jsonResponse({ error: "Já existe um código promocional com esse nome." }, 409);
    }
    console.error("Não foi possível criar o código promocional.", error);
    return jsonResponse({ error: "Não foi possível criar o código promocional." }, 502);
  }
  return jsonResponse({ criado: true, codigo });
}

async function atualizarStatusCupom(request: Request, admin: AdminClient): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: "Corpo JSON inválido." }, 400);
  }
  if (!isRecord(body) || typeof body["codigo"] !== "string" || typeof body["ativo"] !== "boolean") {
    return jsonResponse({ error: "Informe o código e o status do cupom." }, 400);
  }
  const codigo = normalizarCodigoCupom(body["codigo"]);
  if (!codigoCupomValido(codigo)) {
    return jsonResponse({ error: "Código promocional inválido." }, 400);
  }
  const { data, error } = await admin
    .from("cupons")
    .update({ ativo: body["ativo"] })
    .eq("codigo", codigo)
    .select("codigo");
  if (error) {
    console.error("Não foi possível atualizar o status do código promocional.", error);
    return jsonResponse({ error: "Não foi possível atualizar o código promocional." }, 502);
  }
  if (!data?.length) return jsonResponse({ error: "Código promocional não encontrado." }, 404);
  return jsonResponse({ atualizado: true, codigo, ativo: body["ativo"] });
}

async function excluirCupom(request: Request, admin: AdminClient): Promise<Response> {
  const codigo = normalizarCodigoCupom(new URL(request.url).searchParams.get("codigo") ?? "");
  if (!codigoCupomValido(codigo)) {
    return jsonResponse({ error: "Informe um código promocional válido." }, 400);
  }
  const { data, error } = await admin.from("cupons").delete().eq("codigo", codigo).select("codigo");
  if (error) {
    console.error("Não foi possível excluir o código promocional.", error);
    return jsonResponse({ error: "Não foi possível excluir o código promocional." }, 502);
  }
  if (!data?.length) return jsonResponse({ error: "Código promocional não encontrado." }, 404);
  return jsonResponse({ excluido: true, codigo });
}

async function corrigirNomeCertificado(
  request: Request,
  runtimeEnv: unknown,
  admin: AdminClient,
): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: "Corpo JSON inválido." }, 400);
  }

  if (!isRecord(body) || typeof body["email"] !== "string" || typeof body["nome"] !== "string") {
    return jsonResponse({ error: "Informe o e-mail e o novo nome completo do aluno." }, 400);
  }

  const email = body["email"].trim().toLowerCase();
  const nome = body["nome"].trim().replace(/\s+/g, " ");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    return jsonResponse({ error: "Informe um e-mail válido." }, 400);
  }
  if (nome.length < 3 || nome.length > 120) {
    return jsonResponse({ error: "O novo nome deve ter entre 3 e 120 caracteres." }, 400);
  }

  const [supabaseUrl, viteSupabaseUrl, secretKey] = await Promise.all([
    getServerEnv("SUPABASE_URL", runtimeEnv),
    getServerEnv("VITE_SUPABASE_URL", runtimeEnv),
    getServerEnv("SUPABASE_SECRET_KEY", runtimeEnv),
  ]);
  const url = supabaseUrl || viteSupabaseUrl;
  if (!url || !secretKey) {
    console.error("Supabase não configurado para corrigir o nome do certificado.");
    return jsonResponse({ error: "Supabase administrativo não está configurado." }, 500);
  }

  const baseUrl = url.replace(/\/+$/, "");
  const headers = {
    apikey: secretKey,
    authorization: `Bearer ${secretKey}`,
    "content-type": "application/json",
  };
  let usuario: JsonRecord | undefined;

  try {
    for (let page = 1; page <= 100; page += 1) {
      const listaResponse = await fetch(
        `${baseUrl}/auth/v1/admin/users?page=${page}&per_page=1000`,
        { headers },
      );
      if (!listaResponse.ok) {
        console.error("A API Admin do Supabase não listou usuários.", listaResponse.status);
        return jsonResponse({ error: "Não foi possível localizar o aluno no Supabase." }, 502);
      }

      const lista: unknown = await listaResponse.json();
      if (!isRecord(lista) || !Array.isArray(lista["users"])) {
        console.error("A API Admin do Supabase retornou uma lista de usuários inválida.");
        return jsonResponse({ error: "Resposta inválida ao localizar o aluno." }, 502);
      }

      const usuarios = lista["users"].filter(
        (item): item is JsonRecord =>
          isRecord(item) && typeof item["id"] === "string" && typeof item["email"] === "string",
      );
      usuario = usuarios.find(
        (item) => typeof item["email"] === "string" && item["email"].toLowerCase() === email,
      );
      if (usuario || usuarios.length < 1000) break;
    }

    if (!usuario || typeof usuario["id"] !== "string") {
      return jsonResponse({ error: "Não foi encontrado um usuário com esse e-mail." }, 404);
    }

    const metadata = isRecord(usuario["user_metadata"]) ? usuario["user_metadata"] : {};
    const atualizarResponse = await fetch(
      `${baseUrl}/auth/v1/admin/users/${encodeURIComponent(usuario["id"])}`,
      {
        method: "PUT",
        headers,
        body: JSON.stringify({
          user_metadata: {
            ...metadata,
            full_name: nome,
            nome_certificado: nome,
            nome_confirmado: true,
            nome_travado: true,
          },
        }),
      },
    );
    if (!atualizarResponse.ok) {
      console.error("A API Admin do Supabase não atualizou o nome do aluno.", {
        status: atualizarResponse.status,
        response: await atualizarResponse.text(),
      });
      return jsonResponse({ error: "O Supabase não conseguiu atualizar o nome do aluno." }, 502);
    }

    const { error: matriculasError } = await admin
      .from("matriculas")
      .update({ nome_certificado: nome })
      .eq("user_id", usuario["id"]);
    if (matriculasError) {
      console.error(
        "O Auth foi atualizado, mas não foi possível sincronizar as matrículas.",
        matriculasError,
      );
      return jsonResponse(
        { error: "O nome da conta foi atualizado, mas as matrículas não foram sincronizadas." },
        502,
      );
    }
  } catch (error) {
    console.error("Falha ao corrigir o nome do certificado no Supabase.", error);
    return jsonResponse({ error: "Não foi possível concluir a correção do nome." }, 502);
  }

  return jsonResponse({ atualizado: true, email, nome });
}

export async function handleAdminApi(
  request: Request,
  runtimeEnv: unknown,
): Promise<Response | null> {
  const url = new URL(request.url);
  const isValidacaoCupomPath = url.pathname === "/api/cupons/validar";
  if (isValidacaoCupomPath) {
    if (request.method !== "POST") {
      return new Response(null, {
        status: 405,
        headers: { allow: "POST", "cache-control": "no-store" },
      });
    }
    try {
      return await validarCupomPublico(request, runtimeEnv);
    } catch (error) {
      console.error("Falha inesperada ao validar um código promocional.", error);
      return jsonResponse({ error: "Não foi possível validar o código promocional." }, 500);
    }
  }

  if (url.pathname === "/api/cursos-config") {
    if (request.method !== "GET") {
      return new Response(null, {
        status: 405,
        headers: { allow: "GET", "cache-control": "no-store" },
      });
    }

    try {
      return await listarConfiguracoesPublicas(runtimeEnv);
    } catch (error) {
      console.error("Não foi possível carregar as configurações públicas dos cursos.", error);
      return jsonResponse({ error: "Não foi possível carregar os preços dos cursos." }, 502);
    }
  }

  const isMatriculasPath = url.pathname === "/api/admin/matriculas";
  const isCursosConfigPath = url.pathname === "/api/admin/cursos-config";
  const isCuponsPath = url.pathname === "/api/admin/cupons";
  const isCorrecaoNomePath = url.pathname === "/api/admin/aluno-nome";
  const isAlunoMatriculasPath = url.pathname === "/api/aluno/matriculas";
  const isAlunoNomeCertificadoPath = url.pathname === "/api/aluno/certificado/nome";
  if (
    !isMatriculasPath &&
    !isCursosConfigPath &&
    !isCuponsPath &&
    !isCorrecaoNomePath &&
    !isAlunoMatriculasPath &&
    !isAlunoNomeCertificadoPath
  )
    return null;

  if (
    (isAlunoMatriculasPath && request.method !== "GET") ||
    (isAlunoNomeCertificadoPath && request.method !== "POST") ||
    (isMatriculasPath &&
      request.method !== "GET" &&
      request.method !== "POST" &&
      request.method !== "DELETE") ||
    (isCursosConfigPath && request.method !== "GET" && request.method !== "PUT") ||
    (isCuponsPath &&
      request.method !== "GET" &&
      request.method !== "POST" &&
      request.method !== "PATCH" &&
      request.method !== "DELETE") ||
    (isCorrecaoNomePath && request.method !== "POST")
  ) {
    return new Response(null, {
      status: 405,
      headers: {
        allow: isAlunoMatriculasPath
          ? "GET"
          : isAlunoNomeCertificadoPath
            ? "POST"
            : isMatriculasPath
              ? "GET, POST, DELETE"
              : isCursosConfigPath
                ? "GET, PUT"
                : isCuponsPath
                  ? "GET, POST, PATCH, DELETE"
                  : "POST",
        "cache-control": "no-store",
      },
    });
  }

  try {
    if (isAlunoMatriculasPath || isAlunoNomeCertificadoPath) {
      const sessao = await verificarSessao(request, runtimeEnv);
      if ("response" in sessao) return sessao.response;
      if (isAlunoMatriculasPath) {
        return await consultarMatriculasDoAluno(sessao.admin, sessao.user.id);
      }
      return await travarNomeNaMatricula(request, sessao.admin, sessao.user);
    }

    const auth = await verificarAdministrador(request, runtimeEnv);
    if ("response" in auth) return auth.response;

    if (isMatriculasPath) {
      if (request.method === "GET") return await consultarMatriculas(request, auth.admin);
      if (request.method === "POST") return await liberarAcesso(request, auth.admin);
      return await revogarAcesso(request, auth.admin);
    }
    if (isCuponsPath) {
      if (request.method === "GET") return await listarCuponsAdmin(auth.admin);
      if (request.method === "POST") return await criarCupom(request, auth.admin);
      if (request.method === "PATCH") return await atualizarStatusCupom(request, auth.admin);
      return await excluirCupom(request, auth.admin);
    }
    if (isCorrecaoNomePath) {
      return await corrigirNomeCertificado(request, runtimeEnv, auth.admin);
    }
    if (request.method === "GET") return await listarConfiguracoesAdmin(auth.admin);
    return await salvarConfiguracaoAdmin(request, auth.admin);
  } catch (error) {
    console.error("Falha inesperada na API administrativa.", error);
    return jsonResponse({ error: "Ocorreu um erro na API administrativa." }, 500);
  }
}
