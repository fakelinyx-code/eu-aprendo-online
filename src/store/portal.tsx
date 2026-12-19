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
import { aprovado } from "@/data/regras";
import type { Aluno, Curso, DadosPortal, Matricula } from "@/data/types";
import { getSupabaseClient } from "@/lib/supabaseClient";

const CHAVE = "euaprendoonline:dados:v1";

interface Portal extends DadosPortal {
  /** Fica true depois que os dados locais e a autorização remota foram carregados. */
  pronto: boolean;
  loginAberto: boolean;
  authUserId: string | null;
  authEmail: string | null;
  authErro: string | null;
  abrirLogin: () => void;
  fecharLogin: () => void;
  salvarAluno: (aluno: Aluno, userId: string) => void;
  sairDoAluno: () => Promise<void>;
  refrescarMatriculas: () => Promise<void>;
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

interface MatriculaPaga {
  curso_id: string;
  status: "pago";
  updated_at?: string | null;
}

function isMatriculaPaga(value: unknown): value is MatriculaPaga {
  return (
    typeof value === "object" &&
    value !== null &&
    "curso_id" in value &&
    typeof value.curso_id === "string" &&
    "status" in value &&
    value.status === "pago" &&
    (!("updated_at" in value) || value.updated_at === null || typeof value.updated_at === "string")
  );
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
  const [authErro, setAuthErro] = useState<string | null>(null);
  const [matriculasPagas, setMatriculasPagas] = useState<Record<string, string>>({});
  const sequenciaConsulta = useRef(0);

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
  }, []);

  const carregarMatriculasPagas = useCallback(async (userId: string) => {
    const sequencia = ++sequenciaConsulta.current;
    setAuthErro(null);

    try {
      const { data, error } = await getSupabaseClient()
        .from("matriculas")
        .select("curso_id,status,updated_at")
        .eq("user_id", userId);
      if (error) throw error;

      const rows: unknown = data;
      if (!Array.isArray(rows)) throw new Error("Resposta inválida ao carregar as matrículas.");

      const pagas = rows.filter(isMatriculaPaga);
      if (sequencia !== sequenciaConsulta.current) return;
      setMatriculasPagas(
        Object.fromEntries(
          pagas.map((matricula) => [matricula.curso_id, matricula.updated_at ?? ""]),
        ),
      );
      setAuthErro(null);
    } catch (error) {
      if (sequencia !== sequenciaConsulta.current) return;
      setMatriculasPagas({});
      setAuthErro(`Não foi possível carregar suas matrículas: ${mensagemErro(error)}`);
    } finally {
      if (sequencia === sequenciaConsulta.current) setAuthPronto(true);
    }
  }, []);

  const salvarAluno = useCallback(
    (aluno: Aluno, userId: string) => {
      setDados((d) => ({ ...d, aluno }));
      sequenciaConsulta.current++;
      setAuthUserId(userId);
      setAuthEmail(aluno.email);
      setMatriculasPagas({});
      setAuthPronto(false);
      setTimeout(() => void carregarMatriculasPagas(userId), 0);
    },
    [carregarMatriculasPagas],
  );

  const aceitarSessao = useCallback(
    (user: User | null) => {
      if (!user) {
        sequenciaConsulta.current++;
        setAuthUserId(null);
        setAuthEmail(null);
        setMatriculasPagas({});
        setAuthErro(null);
        setAuthPronto(true);
        setDados((atual) => (atual.aluno ? { ...atual, aluno: null } : atual));
        return;
      }

      sequenciaConsulta.current++;
      setAuthUserId(user.id);
      setAuthEmail(user.email ?? null);
      setMatriculasPagas({});
      setAuthPronto(false);
      setTimeout(() => void carregarMatriculasPagas(user.id), 0);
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
          setMatriculasPagas({});
          setDados((atual) => (atual.aluno ? { ...atual, aluno: null } : atual));
          setAuthErro(`Não foi possível validar sua sessão: ${mensagemErro(error)}`);
          setAuthPronto(true);
        });
    } catch (error) {
      setDados((atual) => (atual.aluno ? { ...atual, aluno: null } : atual));
      setAuthErro(mensagemErro(error));
      setAuthPronto(true);
    }

    return () => {
      cancelarInscricao?.();
    };
  }, [aceitarSessao]);

  useEffect(() => {
    if (!dadosProntos || !authUserId || !authEmail) return;
    if (dados.aluno?.email.toLowerCase() === authEmail.toLowerCase()) return;

    setDados((atual) => ({
      ...atual,
      aluno: { nome: "Aluno", email: authEmail },
      matriculas: {},
    }));
  }, [dadosProntos, dados.aluno, authEmail, authUserId]);

  const refrescarMatriculas = useCallback(async () => {
    if (authUserId) await carregarMatriculasPagas(authUserId);
  }, [authUserId, carregarMatriculasPagas]);

  useEffect(() => {
    if (!authUserId) return;
    const atualizar = () => {
      if (document.visibilityState === "visible") void carregarMatriculasPagas(authUserId);
    };
    window.addEventListener("focus", atualizar);
    document.addEventListener("visibilitychange", atualizar);
    return () => {
      window.removeEventListener("focus", atualizar);
      document.removeEventListener("visibilitychange", atualizar);
    };
  }, [authUserId, carregarMatriculasPagas]);

  const matriculas = useMemo(
    () =>
      Object.fromEntries(
        Object.entries(matriculasPagas).map(([cursoId, atualizadaEm]) => [
          cursoId,
          dados.matriculas[cursoId] ?? {
            matriculadoEm: atualizadaEm || new Date().toISOString(),
            concluidas: [],
            notas: {},
          },
        ]),
      ),
    [dados.matriculas, matriculasPagas],
  );
  const pronto = dadosProntos && authPronto;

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

  const valor = useMemo<Portal>(
    () => ({
      ...dados,
      matriculas,
      pronto,
      loginAberto,
      authUserId,
      authEmail,
      authErro,
      abrirLogin,
      fecharLogin,
      salvarAluno,
      sairDoAluno,
      refrescarMatriculas,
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
      matriculas,
      pronto,
      loginAberto,
      authUserId,
      authEmail,
      authErro,
      abrirLogin,
      fecharLogin,
      salvarAluno,
      sairDoAluno,
      refrescarMatriculas,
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
