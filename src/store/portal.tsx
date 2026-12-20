import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { User } from "@supabase/supabase-js";

import { VERSAO_DOS_DADOS, atualizarDados, validarDados } from "@/data/backup";
import { catalogoInicial } from "@/data/catalogo";
import {
  validarConfiguracoesPreco,
  validarConfiguracoesPrecoAdmin,
  type ConfiguracaoPrecoAdmin,
  type ConfiguracaoPrecoCurso,
} from "@/data/cursoConfig";
import type { CupomAplicado, CupomDesempenho, NovoCupom } from "@/data/cupons";
import { emailEhAdmin } from "@/data/adminAuth";
import { aprovado } from "@/data/regras";
import type { MatriculaPagamento } from "@/data/recibo";
import type { Aluno, Curso, DadosPortal, Matricula } from "@/data/types";
import { getSupabaseClient } from "@/lib/supabaseClient";

const CHAVE = "euaprendoonline:dados:v1";

interface Portal extends DadosPortal {
  /** Fica true depois que os dados locais e a autorização remota foram carregados. */
  pronto: boolean;
  authPronto: boolean;
  loginAberto: boolean;
  authUserId: string | null;
  authEmail: string | null;
  nomeCertificado: string;
  nomeConfirmado: boolean;
  nomeTravado: boolean;
  authErro: string | null;
  configuracaoPrecosErro: string | null;
  recibos: Record<string, MatriculaPagamento>;
  abrirLogin: () => void;
  fecharLogin: () => void;
  salvarAluno: (aluno: Aluno, userId: string, confirmado?: boolean, travado?: boolean) => void;
  confirmarNomeCertificado: (nome: string) => Promise<void>;
  travarNomeCertificado: (cursoId: string, nome: string) => Promise<void>;
  corrigirNomeCertificadoAluno: (email: string, nome: string) => Promise<void>;
  sairDoAluno: () => Promise<void>;
  refrescarMatriculas: () => Promise<void>;
  buscarMatriculas: (termo: string) => Promise<MatriculaPagamento[]>;
  listarMatriculasRecentes: () => Promise<MatriculaPagamento[]>;
  liberarAcesso: (email: string, cursoId: string) => Promise<number>;
  revogarAcesso: (matriculaId: string) => Promise<void>;
  listarConfiguracoesPreco: () => Promise<ConfiguracaoPrecoAdmin[]>;
  validarCupom: (codigo: string) => Promise<CupomAplicado>;
  listarCupons: () => Promise<CupomDesempenho[]>;
  criarCupom: (cupom: NovoCupom) => Promise<void>;
  definirCupomAtivo: (codigo: string, ativo: boolean) => Promise<void>;
  excluirCupom: (codigo: string) => Promise<void>;
  salvarConfiguracaoPreco: (
    cursoId: string,
    preco: number,
    gratuito: boolean,
  ) => Promise<ConfiguracaoPrecoCurso>;
  concluirEtapa: (cursoId: string, etapaId: string) => void;
  registrarProva: (cursoId: string, etapaId: string, nota: number) => void;
  salvarCurso: (curso: Curso) => void;
  excluirCurso: (cursoId: string) => void;
  restaurarCatalogo: () => void;
  exportarBackup: () => string;
  importarBackup: (texto: string) => boolean;
}

/** Lê dados salvos ou um backup, já atualizados para a versão atual. Devolve null quando são inválidos. */
function lerDados(texto: string): DadosPortal | null {
  const bruto: unknown = JSON.parse(texto);
  const dados = validarDados(bruto);
  if (!dados) return null;
  const versao =
    typeof bruto === "object" && bruto !== null
      ? (bruto as Record<string, unknown>)["versao"]
      : undefined;
  return atualizarDados(dados, versao, catalogoInicial());
}

const PortalContext = createContext<Portal | null>(null);

function comEtapaConcluida(
  dados: DadosPortal,
  cursoId: string,
  etapaId: string,
  nota?: number,
): DadosPortal {
  const curso = dados.cursos.find((c) => c.id === cursoId);
  if (!curso) return dados;
  const matricula = dados.matriculas[cursoId] ?? {
    matriculadoEm: new Date().toISOString(),
    concluidas: [],
    notas: {},
  };

  const notas = { ...matricula.notas };
  if (nota !== undefined) notas[etapaId] = Math.max(nota, notas[etapaId] ?? 0);

  const podeConcluir = nota === undefined || aprovado(nota);
  const concluidas =
    podeConcluir && !matricula.concluidas.includes(etapaId)
      ? [...matricula.concluidas, etapaId]
      : matricula.concluidas;

  const nova: Matricula = { ...matricula, notas, concluidas };
  const terminou =
    curso.grade.length > 0 && curso.grade.every((etapa) => concluidas.includes(etapa.id));
  if (terminou && !nova.concluidoEm) nova.concluidoEm = new Date().toISOString();

  return { ...dados, matriculas: { ...dados.matriculas, [cursoId]: nova } };
}

function isMatriculaPagamento(value: unknown): value is MatriculaPagamento {
  if (typeof value !== "object" || value === null) return false;
  const row = value as Record<string, unknown>;
  return (
    typeof row["id"] === "string" &&
    typeof row["user_id"] === "string" &&
    typeof row["user_email"] === "string" &&
    typeof row["curso_id"] === "string" &&
    typeof row["status"] === "string" &&
    (typeof row["valor"] === "number" || row["valor"] === null) &&
    (typeof row["mp_payment_id"] === "string" || row["mp_payment_id"] === null) &&
    (typeof row["updated_at"] === "string" || row["updated_at"] === null) &&
    (row["nome_certificado"] === undefined ||
      typeof row["nome_certificado"] === "string" ||
      row["nome_certificado"] === null) &&
    (row["cupom_codigo"] === undefined ||
      typeof row["cupom_codigo"] === "string" ||
      row["cupom_codigo"] === null) &&
    (row["valor_pago"] === undefined ||
      typeof row["valor_pago"] === "number" ||
      row["valor_pago"] === null)
  );
}

function validarMatriculas(rows: unknown): MatriculaPagamento[] {
  if (!Array.isArray(rows) || !rows.every(isMatriculaPagamento)) {
    throw new Error("Resposta inválida ao consultar as matrículas.");
  }
  return rows;
}

function validarCupomAplicado(value: unknown): CupomAplicado {
  if (
    !ehObjeto(value) ||
    typeof value["codigo"] !== "string" ||
    typeof value["desconto_percentual"] !== "number" ||
    !Number.isFinite(value["desconto_percentual"])
  ) {
    throw new Error("O servidor retornou dados inválidos para o cupom.");
  }
  return {
    codigo: value["codigo"],
    desconto_percentual: value["desconto_percentual"],
  };
}

function validarCupons(rows: unknown): CupomDesempenho[] {
  if (!Array.isArray(rows) || !rows.every(isCupomDesempenho)) {
    throw new Error("Resposta inválida ao carregar os códigos promocionais.");
  }
  return rows;
}

function ehObjeto(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isCupomDesempenho(value: unknown): value is CupomDesempenho {
  return (
    ehObjeto(value) &&
    typeof value["codigo"] === "string" &&
    typeof value["vendedor_nome"] === "string" &&
    typeof value["desconto_percentual"] === "number" &&
    typeof value["comissao_percentual"] === "number" &&
    typeof value["ativo"] === "boolean" &&
    (typeof value["created_at"] === "string" || value["created_at"] === null) &&
    typeof value["vendas"] === "number" &&
    typeof value["total_faturado"] === "number" &&
    typeof value["comissao_a_pagar"] === "number"
  );
}

async function lerRespostaApi(response: Response): Promise<unknown> {
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new Error("Resposta inválida do servidor.");
  }

  if (!response.ok) {
    const message =
      ehObjeto(body) && typeof body["error"] === "string"
        ? body["error"]
        : `Falha na solicitação (HTTP ${response.status}).`;
    throw new Error(message);
  }
  return body;
}

async function obterAccessToken(): Promise<string> {
  const { data, error } = await getSupabaseClient().auth.getSession();
  if (error) throw error;
  const accessToken = data.session?.access_token;
  if (!accessToken) throw new Error("É necessário entrar para executar esta ação.");
  return accessToken;
}

async function requisicaoAutenticada(path: string, init: RequestInit = {}): Promise<unknown> {
  const headers = new Headers(init.headers);
  headers.set("authorization", `Bearer ${await obterAccessToken()}`);
  return lerRespostaApi(await fetch(path, { ...init, headers }));
}

function mensagemErro(error: unknown): string {
  return error instanceof Error ? error.message : "Erro desconhecido.";
}

export function PortalProvider({ children }: { children: ReactNode }) {
  const [dados, setDados] = useState<DadosPortal>(() => ({
    cursos: catalogoInicial(),
    matriculas: {},
    aluno: null,
  }));
  const [dadosProntos, setDadosProntos] = useState(false);
  const [loginAberto, setLoginAberto] = useState(false);
  const [authPronto, setAuthPronto] = useState(false);
  const [authUserId, setAuthUserId] = useState<string | null>(null);
  const [authEmail, setAuthEmail] = useState<string | null>(null);
  const [nomeCertificado, setNomeCertificado] = useState("");
  const [nomeConfirmado, setNomeConfirmado] = useState(false);
  const [nomeTravado, setNomeTravado] = useState(false);
  const [authErro, setAuthErro] = useState<string | null>(null);
  const [configuracaoPrecosErro, setConfiguracaoPrecosErro] = useState<string | null>(null);
  const [configuracoesPrecos, setConfiguracoesPrecos] = useState<
    Record<string, ConfiguracaoPrecoCurso>
  >({});
  const [matriculasPagas, setMatriculasPagas] = useState<Record<string, MatriculaPagamento>>({});
  const sequenciaConsulta = useRef(0);
  const sequenciaPrecos = useRef(0);

  useEffect(() => {
    try {
      const salvo = window.localStorage.getItem(CHAVE);
      const lido = salvo ? lerDados(salvo) : null;
      if (lido) setDados(lido);
    } catch {
      // Dados salvos ilegíveis: o portal segue com o catálogo inicial.
    }
    setDadosProntos(true);
  }, []);

  useEffect(() => {
    let ativo = true;
    const sequencia = ++sequenciaPrecos.current;
    void fetch("/api/cursos-config")
      .then(lerRespostaApi)
      .then((body) => {
        const configuracoes = validarConfiguracoesPreco(
          ehObjeto(body) ? body["configuracoes"] : undefined,
        );
        if (!ativo || sequencia !== sequenciaPrecos.current) return;
        setConfiguracoesPrecos(
          Object.fromEntries(configuracoes.map((config) => [config.curso_id, config])),
        );
        setConfiguracaoPrecosErro(null);
      })
      .catch((error: unknown) => {
        if (!ativo || sequencia !== sequenciaPrecos.current) return;
        const message = mensagemErro(error);
        console.error("Não foi possível carregar os preços públicos dos cursos.", error);
        setConfiguracaoPrecosErro(message);
      });

    return () => {
      ativo = false;
    };
  }, []);

  useEffect(() => {
    if (!dadosProntos) return;
    try {
      window.localStorage.setItem(CHAVE, JSON.stringify({ versao: VERSAO_DOS_DADOS, ...dados }));
    } catch {
      // Sem espaço ou armazenamento bloqueado: os dados valem só até fechar a página.
    }
  }, [dados, dadosProntos]);

  const abrirLogin = useCallback(() => setLoginAberto(true), []);
  const fecharLogin = useCallback(() => setLoginAberto(false), []);

  const sairDoAluno = useCallback(async () => {
    const { error } = await getSupabaseClient().auth.signOut();
    if (error) throw error;
    setDados((d) => ({ ...d, aluno: null, matriculas: {} }));
    setNomeCertificado("");
    setNomeConfirmado(false);
    setNomeTravado(false);
  }, []);

  const carregarMatriculasPagas = useCallback(async (userId: string, email?: string | null) => {
    const sequencia = ++sequenciaConsulta.current;
    setAuthErro(null);

    try {
      const body = await requisicaoAutenticada("/api/aluno/matriculas");
      const pagas = validarMatriculas(ehObjeto(body) ? body["matriculas"] : undefined);
      if (sequencia !== sequenciaConsulta.current) return;
      setMatriculasPagas(
        Object.fromEntries(pagas.map((matricula) => [matricula.curso_id, matricula])),
      );
      const matriculaNomeTravado = pagas.find((matricula) => matricula.nome_certificado?.trim());
      const nomePersistido = matriculaNomeTravado?.nome_certificado?.trim();
      if (nomePersistido) {
        setNomeCertificado(nomePersistido);
        setNomeConfirmado(true);
        setNomeTravado(true);
        setDados((atual) => {
          if (atual.aluno) return { ...atual, aluno: { ...atual.aluno, nome: nomePersistido } };
          return email ? { ...atual, aluno: { nome: nomePersistido, email } } : atual;
        });
      }
      setAuthErro(null);
    } catch (error) {
      if (sequencia !== sequenciaConsulta.current) return;
      setMatriculasPagas({});
      setAuthErro(
        emailEhAdmin(email)
          ? null
          : `Não foi possível carregar suas matrículas: ${mensagemErro(error)}`,
      );
    } finally {
      if (sequencia === sequenciaConsulta.current) setAuthPronto(true);
    }
  }, []);

  const salvarAluno = useCallback(
    (aluno: Aluno, userId: string, confirmado = false, travado = false) => {
      setDados((d) => ({ ...d, aluno }));
      sequenciaConsulta.current++;
      setAuthUserId(userId);
      setAuthEmail(aluno.email);
      setNomeCertificado(aluno.nome);
      setNomeConfirmado(confirmado);
      setNomeTravado(travado);
      setMatriculasPagas({});
      setAuthPronto(false);
      setTimeout(() => void carregarMatriculasPagas(userId, aluno.email), 0);
    },
    [carregarMatriculasPagas],
  );

  const aceitarSessao = useCallback(
    (user: User | null) => {
      if (!user) {
        sequenciaConsulta.current++;
        setAuthUserId(null);
        setAuthEmail(null);
        setNomeCertificado("");
        setNomeConfirmado(false);
        setNomeTravado(false);
        setMatriculasPagas({});
        setAuthErro(null);
        setAuthPronto(true);
        setDados((atual) => (atual.aluno ? { ...atual, aluno: null } : atual));
        return;
      }

      sequenciaConsulta.current++;
      setAuthUserId(user.id);
      setAuthEmail(user.email ?? null);
      const metadata = user.user_metadata;
      const nomeMetadata =
        typeof metadata["nome_certificado"] === "string"
          ? metadata["nome_certificado"]
          : typeof metadata["full_name"] === "string"
            ? metadata["full_name"]
            : "";
      setNomeCertificado(nomeMetadata);
      setNomeConfirmado(metadata["nome_confirmado"] === true);
      setNomeTravado(metadata["nome_travado"] === true);
      setMatriculasPagas({});
      setAuthPronto(false);
      setTimeout(() => void carregarMatriculasPagas(user.id, user.email), 0);
    },
    [carregarMatriculasPagas],
  );

  useEffect(() => {
    let cancelarInscricao: (() => void) | undefined;
    try {
      const supabase = getSupabaseClient();
      const { data } = supabase.auth.onAuthStateChange((_event, session) => {
        aceitarSessao(session?.user ?? null);
      });
      cancelarInscricao = () => data.subscription.unsubscribe();

      void supabase.auth
        .getSession()
        .then(({ data: sessionData, error }) => {
          if (error) throw error;
          aceitarSessao(sessionData.session?.user ?? null);
        })
        .catch((error: unknown) => {
          sequenciaConsulta.current++;
          setAuthUserId(null);
          setAuthEmail(null);
          setNomeCertificado("");
          setNomeConfirmado(false);
          setNomeTravado(false);
          setMatriculasPagas({});
          setDados((atual) => (atual.aluno ? { ...atual, aluno: null } : atual));
          setAuthErro(`Não foi possível validar sua sessão: ${mensagemErro(error)}`);
          setAuthPronto(true);
        });
    } catch (error) {
      setDados((atual) => (atual.aluno ? { ...atual, aluno: null } : atual));
      setNomeTravado(false);
      setAuthErro(mensagemErro(error));
      setAuthPronto(true);
    }

    return () => {
      cancelarInscricao?.();
    };
  }, [aceitarSessao]);

  const confirmarNomeCertificado = useCallback(
    async (nomeInformado: string) => {
      const nome = nomeInformado.trim().replace(/\s+/g, " ");
      if (nome.length < 3) throw new Error("Informe seu nome completo.");
      if (!authUserId) throw new Error("Entre na sua conta para confirmar o nome do certificado.");
      if (!authPronto) throw new Error("Aguarde a validação das suas matrículas.");
      if (authErro) throw new Error("Não foi possível validar suas matrículas. Tente novamente.");
      if (nomeConfirmado) throw new Error("A correção do nome deve ser solicitada ao suporte.");
      if (
        nomeTravado ||
        Object.values(matriculasPagas).some((matricula) => matricula.nome_certificado?.trim())
      ) {
        throw new Error(
          "Seu nome já está vinculado a uma matrícula. Solicite a correção ao suporte.",
        );
      }

      const { data, error } = await getSupabaseClient().auth.updateUser({
        data: {
          full_name: nome,
          nome_certificado: nome,
          nome_confirmado: true,
        },
      });
      if (error) throw error;
      if (!data.user) throw new Error("O Supabase não confirmou a atualização do nome.");

      setNomeCertificado(nome);
      setNomeConfirmado(true);
      setAuthEmail(data.user.email ?? authEmail);
      setDados((atual) => ({
        ...atual,
        aluno: { nome, email: data.user.email ?? authEmail ?? "" },
      }));
    },
    [authEmail, authErro, authPronto, authUserId, matriculasPagas, nomeConfirmado, nomeTravado],
  );

  const travarNomeCertificado = useCallback(
    async (cursoId: string, nomeInformado: string) => {
      const nome = nomeInformado.trim().replace(/\s+/g, " ");
      if (nome.length < 3) throw new Error("Informe seu nome completo.");
      if (!authUserId) throw new Error("Entre na sua conta para travar o nome do certificado.");
      if (!nomeConfirmado) throw new Error("Confirme primeiro seu nome para o certificado.");
      const body = await requisicaoAutenticada("/api/aluno/certificado/nome", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ curso_id: cursoId, nome }),
      });
      if (
        !ehObjeto(body) ||
        body["travado"] !== true ||
        typeof body["nome_certificado"] !== "string"
      ) {
        throw new Error("O servidor não confirmou o travamento do nome na matrícula.");
      }
      const nomeCanonico = body["nome_certificado"];

      setNomeCertificado(nomeCanonico);
      setNomeConfirmado(true);
      setNomeTravado(true);
      setDados((atual) => ({
        ...atual,
        aluno: { nome: nomeCanonico, email: authEmail ?? atual.aluno?.email ?? "" },
      }));
      setMatriculasPagas((atuais) => {
        const matricula = atuais[cursoId];
        return matricula
          ? {
              ...atuais,
              [cursoId]: { ...matricula, nome_certificado: nomeCanonico },
            }
          : atuais;
      });
    },
    [authEmail, authUserId, nomeConfirmado],
  );

  const corrigirNomeCertificadoAluno = useCallback(async (email: string, nome: string) => {
    const body = await requisicaoAutenticada("/api/admin/aluno-nome", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: email.trim().toLowerCase(), nome: nome.trim() }),
    });
    if (!ehObjeto(body) || body["atualizado"] !== true) {
      throw new Error("O servidor não confirmou a correção do nome.");
    }
  }, []);

  useEffect(() => {
    if (!dadosProntos || !authUserId || !authEmail) return;
    if (dados.aluno?.email.toLowerCase() === authEmail.toLowerCase()) return;

    setDados((atual) => ({
      ...atual,
      aluno: { nome: nomeCertificado || "Aluno", email: authEmail },
      matriculas: {},
    }));
  }, [dadosProntos, dados.aluno, authEmail, authUserId, nomeCertificado]);

  const refrescarMatriculas = useCallback(async () => {
    if (authUserId) await carregarMatriculasPagas(authUserId, authEmail);
  }, [authEmail, authUserId, carregarMatriculasPagas]);

  const buscarMatriculas = useCallback(async (termo: string) => {
    const consulta = termo.trim();
    if (!consulta) return [];

    const body = await requisicaoAutenticada(
      `/api/admin/matriculas?busca=${encodeURIComponent(consulta)}`,
    );
    return validarMatriculas(ehObjeto(body) ? body["matriculas"] : undefined);
  }, []);

  const listarMatriculasRecentes = useCallback(async () => {
    const body = await requisicaoAutenticada("/api/admin/matriculas");
    return validarMatriculas(ehObjeto(body) ? body["matriculas"] : undefined);
  }, []);

  const liberarAcesso = useCallback(async (email: string, cursoId: string) => {
    const body = await requisicaoAutenticada("/api/admin/matriculas", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: email.trim().toLowerCase(), curso_id: cursoId }),
    });
    if (!ehObjeto(body) || typeof body["liberadas"] !== "number") {
      throw new Error("O servidor não confirmou a liberação do acesso.");
    }
    return body["liberadas"];
  }, []);

  const revogarAcesso = useCallback(async (matriculaId: string) => {
    const body = await requisicaoAutenticada(
      `/api/admin/matriculas?id=${encodeURIComponent(matriculaId)}`,
      { method: "DELETE" },
    );
    if (!ehObjeto(body) || body["revogada"] !== true) {
      throw new Error("O servidor não confirmou a revogação do acesso.");
    }
  }, []);

  const listarConfiguracoesPreco = useCallback(async () => {
    const body = await requisicaoAutenticada("/api/admin/cursos-config");
    return validarConfiguracoesPrecoAdmin(ehObjeto(body) ? body["cursos"] : undefined);
  }, []);

  const salvarConfiguracaoPreco = useCallback(
    async (cursoId: string, preco: number, gratuito: boolean) => {
      const body = await requisicaoAutenticada("/api/admin/cursos-config", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ curso_id: cursoId, preco, gratuito }),
      });
      const [configuracao] = validarConfiguracoesPreco(
        ehObjeto(body) ? [body["configuracao"]] : undefined,
      );
      if (!configuracao) throw new Error("O servidor não retornou o preço atualizado.");

      sequenciaPrecos.current++;
      setConfiguracoesPrecos((atuais) => ({
        ...atuais,
        [configuracao.curso_id]: configuracao,
      }));
      setConfiguracaoPrecosErro(null);
      return configuracao;
    },
    [],
  );

  useEffect(() => {
    if (!authUserId) return;
    const atualizar = () => {
      if (document.visibilityState === "visible") {
        void carregarMatriculasPagas(authUserId, authEmail);
      }
    };
    window.addEventListener("focus", atualizar);
    document.addEventListener("visibilitychange", atualizar);
    return () => {
      window.removeEventListener("focus", atualizar);
      document.removeEventListener("visibilitychange", atualizar);
    };
  }, [authEmail, authUserId, carregarMatriculasPagas]);

  const pronto = dadosProntos && authPronto && (!authUserId || nomeConfirmado);
  const administrador = Boolean(authUserId && emailEhAdmin(authEmail));
  const cursos = useMemo(
    () =>
      dados.cursos.map((curso) => {
        if (administrador) return { ...curso, preco: 0, gratuito: true };
        const config = configuracoesPrecos[curso.id];
        if (!config) {
          return curso.preco <= 0 ? { ...curso, gratuito: true } : curso;
        }
        const gratuito = config.gratuito || config.preco <= 0;
        return { ...curso, preco: gratuito ? 0 : config.preco, gratuito };
      }),
    [administrador, dados.cursos, configuracoesPrecos],
  );
  const matriculas = useMemo(() => {
    const pagas = Object.fromEntries(
      Object.entries(matriculasPagas).map(([cursoId, pagamento]) => [
        cursoId,
        dados.matriculas[cursoId] ?? {
          matriculadoEm: pagamento.updated_at || new Date().toISOString(),
          concluidas: [],
          notas: {},
        },
      ]),
    );
    if (!administrador) return pagas;

    return Object.fromEntries(
      cursos.map((curso) => [
        curso.id,
        pagas[curso.id] ??
          dados.matriculas[curso.id] ?? {
            matriculadoEm: new Date().toISOString(),
            concluidas: [],
            notas: {},
          },
      ]),
    );
  }, [administrador, cursos, dados.matriculas, matriculasPagas]);

  const concluirEtapa = useCallback((cursoId: string, etapaId: string) => {
    setDados((d) => comEtapaConcluida(d, cursoId, etapaId));
  }, []);

  const registrarProva = useCallback((cursoId: string, etapaId: string, nota: number) => {
    setDados((d) => comEtapaConcluida(d, cursoId, etapaId, nota));
  }, []);

  const salvarCurso = useCallback((curso: Curso) => {
    setDados((d) => {
      const existe = d.cursos.some((c) => c.id === curso.id);
      const cursos = existe
        ? d.cursos.map((c) => (c.id === curso.id ? curso : c))
        : [...d.cursos, curso];
      return { ...d, cursos };
    });
  }, []);

  const excluirCurso = useCallback((cursoId: string) => {
    setDados((d) => {
      const matriculas = { ...d.matriculas };
      delete matriculas[cursoId];
      return { ...d, cursos: d.cursos.filter((c) => c.id !== cursoId), matriculas };
    });
  }, []);

  const restaurarCatalogo = useCallback(() => {
    setDados((d) => {
      const cursos = catalogoInicial();
      const ids = new Set(cursos.map((c) => c.id));
      const matriculas = Object.fromEntries(
        Object.entries(d.matriculas).filter(([id]) => ids.has(id)),
      );
      return { ...d, cursos, matriculas };
    });
  }, []);

  const exportarBackup = useCallback(
    () =>
      JSON.stringify(
        {
          portal: "EuAprendoOnline",
          versao: VERSAO_DOS_DADOS,
          exportadoEm: new Date().toISOString(),
          ...dados,
        },
        null,
        2,
      ),
    [dados],
  );

  const importarBackup = useCallback((texto: string) => {
    try {
      const lido = lerDados(texto);
      if (!lido) return false;
      setDados(lido);
      return true;
    } catch {
      return false;
    }
  }, []);

  const validarCupom = useCallback(async (codigo: string) => {
    const body = await requisicaoAutenticada("/api/cupons/validar", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ codigo }),
    });
    return validarCupomAplicado(ehObjeto(body) ? body["cupom"] : undefined);
  }, []);

  const listarCupons = useCallback(async () => {
    const body = await requisicaoAutenticada("/api/admin/cupons");
    return validarCupons(ehObjeto(body) ? body["cupons"] : undefined);
  }, []);

  const criarCupom = useCallback(async (cupom: NovoCupom) => {
    const body = await requisicaoAutenticada("/api/admin/cupons", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(cupom),
    });
    if (!ehObjeto(body) || body["criado"] !== true) {
      throw new Error("O servidor não confirmou a criação do código promocional.");
    }
  }, []);

  const definirCupomAtivo = useCallback(async (codigo: string, ativo: boolean) => {
    const body = await requisicaoAutenticada("/api/admin/cupons", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ codigo, ativo }),
    });
    if (!ehObjeto(body) || body["atualizado"] !== true) {
      throw new Error("O servidor não confirmou a atualização do código promocional.");
    }
  }, []);

  const excluirCupom = useCallback(async (codigo: string) => {
    const body = await requisicaoAutenticada(
      `/api/admin/cupons?codigo=${encodeURIComponent(codigo)}`,
      { method: "DELETE" },
    );
    if (!ehObjeto(body) || body["excluido"] !== true) {
      throw new Error("O servidor não confirmou a exclusão do código promocional.");
    }
  }, []);

  const valor = useMemo<Portal>(
    () => ({
      ...dados,
      cursos,
      matriculas,
      recibos: matriculasPagas,
      pronto,
      loginAberto,
      authUserId,
      authEmail,
      authPronto,
      nomeCertificado,
      nomeConfirmado,
      nomeTravado,
      authErro,
      configuracaoPrecosErro,
      abrirLogin,
      fecharLogin,
      salvarAluno,
      confirmarNomeCertificado,
      travarNomeCertificado,
      corrigirNomeCertificadoAluno,
      sairDoAluno,
      refrescarMatriculas,
      buscarMatriculas,
      listarMatriculasRecentes,
      liberarAcesso,
      revogarAcesso,
      listarConfiguracoesPreco,
      salvarConfiguracaoPreco,
      validarCupom,
      listarCupons,
      criarCupom,
      definirCupomAtivo,
      excluirCupom,
      concluirEtapa,
      registrarProva,
      salvarCurso,
      excluirCurso,
      restaurarCatalogo,
      exportarBackup,
      importarBackup,
    }),
    [
      dados,
      cursos,
      matriculas,
      matriculasPagas,
      pronto,
      loginAberto,
      authUserId,
      authEmail,
      authPronto,
      nomeCertificado,
      nomeConfirmado,
      nomeTravado,
      authErro,
      configuracaoPrecosErro,
      abrirLogin,
      fecharLogin,
      salvarAluno,
      confirmarNomeCertificado,
      travarNomeCertificado,
      corrigirNomeCertificadoAluno,
      sairDoAluno,
      refrescarMatriculas,
      buscarMatriculas,
      listarMatriculasRecentes,
      liberarAcesso,
      revogarAcesso,
      listarConfiguracoesPreco,
      salvarConfiguracaoPreco,
      validarCupom,
      listarCupons,
      criarCupom,
      definirCupomAtivo,
      excluirCupom,
      concluirEtapa,
      registrarProva,
      salvarCurso,
      excluirCurso,
      restaurarCatalogo,
      exportarBackup,
      importarBackup,
    ],
  );

  return <PortalContext.Provider value={valor}>{children}</PortalContext.Provider>;
}

export function usePortal(): Portal {
  const portal = useContext(PortalContext);
  if (!portal) throw new Error("usePortal precisa estar dentro de PortalProvider");
  return portal;
}
