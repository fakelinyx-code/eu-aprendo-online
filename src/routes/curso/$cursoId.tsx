import { Link, createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo } from "react";
import { toast } from "sonner";

import { BotaoApostila } from "@/components/BotaoApostila";
import { AulaView, ProvaView } from "@/components/SalaDeAula";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  aprovado,
  cursoConcluido,
  formatarPreco,
  modulosDoCurso,
  progressoDoCurso,
} from "@/data/regras";
import { cn } from "@/lib/utils";
import { usePortal } from "@/store/portal";

export const Route = createFileRoute("/curso/$cursoId")({
  validateSearch: (search: Record<string, unknown>): { etapa?: string } => {
    const etapa = search["etapa"];
    return typeof etapa === "string" && etapa ? { etapa } : {};
  },
  head: () => ({
    meta: [
      { title: "Sala de aula — EuAprendoOnline" },
      {
        name: "description",
        content: "Assista às aulas, faça os exercícios e a prova final do seu curso.",
      },
      { property: "og:title", content: "Sala de aula — EuAprendoOnline" },
      {
        property: "og:description",
        content: "Assista às aulas, faça os exercícios e a prova final do seu curso.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: SalaDeAula,
});

function Aviso({ titulo, texto }: { titulo: string; texto: string }) {
  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center">
      <h1 className="text-3xl font-semibold">{titulo}</h1>
      <p className="mt-2 text-muted-foreground">{texto}</p>
      <Button asChild className="mt-6">
        <Link to="/">
          <i className="fa-solid fa-store" aria-hidden="true" /> Ir para a vitrine
        </Link>
      </Button>
    </div>
  );
}

function SalaDeAula() {
  const { cursoId } = Route.useParams();
  const { etapa: etapaId } = Route.useSearch();
  const { cursos, matriculas, pronto, authErro, abrirLogin, concluirEtapa, registrarProva } =
    usePortal();
  const navegar = Route.useNavigate();

  // Sem etapa escolhida, abre a primeira ainda não concluída e fixa essa escolha no endereço,
  // para a página não pular sozinha de etapa quando a atual for concluída.
  const etapaInicial = useMemo(() => {
    if (!pronto || etapaId) return undefined;
    const curso = cursos.find((c) => c.id === cursoId);
    const matricula = matriculas[cursoId];
    if (!curso || !matricula) return undefined;
    return (curso.grade.find((e) => !matricula.concluidas.includes(e.id)) ?? curso.grade[0])?.id;
  }, [pronto, etapaId, cursos, matriculas, cursoId]);

  useEffect(() => {
    if (etapaInicial) void navegar({ to: ".", search: { etapa: etapaInicial }, replace: true });
  }, [etapaInicial, navegar]);

  if (!pronto)
    return (
      <p className="px-4 py-20 text-center text-muted-foreground">Carregando a sala de aula…</p>
    );

  const curso = cursos.find((c) => c.id === cursoId);
  const matricula = matriculas[cursoId];
  if (!curso)
    return <Aviso titulo="Curso não encontrado" texto="Este curso não existe mais no catálogo." />;
  if (authErro && !matricula) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="text-3xl font-semibold">Não foi possível validar sua matrícula</h1>
        <p role="alert" className="mt-2 text-muted-foreground">
          {authErro}
        </p>
        <Button className="mt-6" onClick={abrirLogin}>
          <i className="fa-solid fa-right-to-bracket" aria-hidden="true" /> Entrar novamente
        </Button>
      </div>
    );
  }
  if (!matricula) {
    return (
      <Aviso
        titulo="Você não está matriculado"
        texto={`Este curso só é liberado após a confirmação do pagamento de "${curso.titulo}".`}
      />
    );
  }

  const etapa =
    curso.grade.find((e) => e.id === etapaId) ??
    curso.grade.find((e) => !matricula.concluidas.includes(e.id)) ??
    curso.grade[0];
  const progresso = progressoDoCurso(curso, matricula);
  const concluido = cursoConcluido(curso, matricula);
  const indice = etapa ? curso.grade.indexOf(etapa) : -1;
  const proxima = indice >= 0 ? curso.grade[indice + 1] : undefined;

  const feitas = curso.grade.filter((e) => matricula.concluidas.includes(e.id)).length;

  return (
    <>
      <div className="bg-primary-glow text-primary-foreground">
        <div className="mx-auto max-w-6xl px-4 py-7">
          <Link to="/aluno" className="text-sm font-bold hover:underline">
            <i className="fa-solid fa-arrow-left mr-1.5" aria-hidden="true" />
            Área do Aluno
          </Link>
          <div className="group relative mt-4 aspect-video overflow-hidden rounded-[14px] bg-[#101A2B]">
            <img
              src={curso.imagem}
              alt={curso.titulo}
              width={1280}
              height={720}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
              onError={(event) => {
                event.currentTarget.onerror = null;
                event.currentTarget.style.display = "none";
              }}
            />
            {(curso.apostilaDisponivel || curso.apostila) && (
              <span className="absolute left-3 top-3 rounded-full bg-accent px-3 py-1 text-xs font-extrabold text-accent-foreground shadow">
                Apostila em PDF
              </span>
            )}
          </div>
          <h1 className="mt-2 text-[clamp(1.6rem,4vw,2.4rem)]">{curso.titulo}</h1>
          <p className="mt-1 text-primary-foreground/90">
            {curso.categoria} · {curso.cargaHoraria}h · {curso.grade.length} etapas ·{" "}
            {curso.gratuito || curso.preco <= 0 ? "Gratuito" : formatarPreco(curso.preco)}
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 py-6">
        {concluido && (
          <div className="mb-5 grid gap-3 rounded-[14px] border border-success bg-success/10 p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
            <p className="font-bold">
              <i className="fa-solid fa-trophy mr-2 text-success" aria-hidden="true" />
              Parabéns! Você concluiu todas as etapas deste curso.
            </p>
            <Button
              asChild
              className="bg-accent font-extrabold text-accent-foreground hover:bg-gold"
            >
              <Link to="/certificado/$cursoId" params={{ cursoId }}>
                <i className="fa-solid fa-award" aria-hidden="true" /> Ver certificado
              </Link>
            </Button>
          </div>
        )}

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
          <aside className="h-fit rounded-[14px] border bg-card p-5 lg:sticky lg:top-36 lg:order-2 lg:max-h-[calc(100vh-10rem)] lg:overflow-y-auto">
            <b>Seu progresso: {progresso}%</b>
            <Progress
              value={progresso}
              aria-label="Progresso no curso"
              className="my-2 h-2.5 [&>div]:bg-primary"
            />
            <small className="text-muted-foreground">
              {feitas} de {curso.grade.length} etapas concluídas
            </small>
            <nav aria-label="Etapas do curso" className="mt-3 space-y-2">
              {modulosDoCurso(curso).map((modulo) => (
                <details
                  key={`${modulo.nome}-${modulo.etapas[0]?.id}`}
                  open={modulo.etapas.some((e) => e.id === etapa?.id)}
                  className="rounded-[10px] border bg-background"
                >
                  <summary className="cursor-pointer px-3.5 py-3 font-extrabold">
                    {modulo.nome}{" "}
                    <small className="font-semibold text-muted-foreground">
                      · {modulo.etapas.length} {modulo.etapas.length === 1 ? "etapa" : "etapas"}
                    </small>
                  </summary>
                  <ol className="space-y-0.5 px-1.5 pb-2">
                    {modulo.etapas.map((item) => {
                      const feita = matricula.concluidas.includes(item.id);
                      const nota = matricula.notas[item.id];
                      return (
                        <li key={item.id}>
                          <Link
                            to="/curso/$cursoId"
                            params={{ cursoId }}
                            search={{ etapa: item.id }}
                            aria-current={item.id === etapa?.id ? "step" : undefined}
                            className={cn(
                              "grid grid-cols-[auto_minmax(0,1fr)] items-start gap-2.5 rounded-lg px-2 py-2 text-sm transition-colors hover:bg-muted",
                              item.id === etapa?.id && "bg-primary/10 font-bold",
                            )}
                          >
                            <i
                              className={cn(
                                "mt-0.5",
                                feita
                                  ? "fa-solid fa-circle-check text-success"
                                  : item.tipo === "prova"
                                    ? "fa-solid fa-file-pen text-muted-foreground"
                                    : "fa-regular fa-circle-play text-muted-foreground",
                              )}
                              aria-hidden="true"
                            />
                            <span className="min-w-0">
                              {item.titulo}
                              {feita && <span className="sr-only"> (concluída)</span>}
                              {nota !== undefined && (
                                <span className="block text-xs font-normal text-muted-foreground">
                                  Melhor nota:{" "}
                                  {nota.toLocaleString("pt-BR", { minimumFractionDigits: 1 })}
                                </span>
                              )}
                            </span>
                          </Link>
                        </li>
                      );
                    })}
                  </ol>
                </details>
              ))}
            </nav>
            <div className="mt-4 border-t pt-4">
              <b>Materiais</b>
              <BotaoApostila cursoId={curso.id} className="mt-2 w-full" />
            </div>
          </aside>

          <article className="rounded-[14px] border bg-card p-5 sm:p-8 lg:order-1">
            {!etapa ? (
              <p className="text-muted-foreground">Este curso ainda não tem etapas cadastradas.</p>
            ) : (
              <>
                <p className="text-xs font-bold uppercase tracking-wide text-primary">
                  {etapa.tipo === "aula" ? "Aula" : "Prova"} · etapa {indice + 1} de{" "}
                  {curso.grade.length}
                </p>
                <h2 className="mb-5 mt-1 text-2xl font-semibold">{etapa.titulo}</h2>
                {etapa.tipo === "aula" ? (
                  <AulaView
                    key={etapa.id}
                    aula={etapa}
                    concluida={matricula.concluidas.includes(etapa.id)}
                    onConcluir={() => {
                      concluirEtapa(cursoId, etapa.id);
                      toast.success("Aula concluída!");
                    }}
                  />
                ) : (
                  <ProvaView
                    key={etapa.id}
                    prova={etapa}
                    melhorNota={matricula.notas[etapa.id]}
                    onResultado={(nota) => {
                      registrarProva(cursoId, etapa.id, nota);
                      if (aprovado(nota)) toast.success("Prova aprovada!");
                      else toast.error("Nota abaixo de 7,0. Tente de novo.");
                    }}
                  />
                )}
                {proxima && matricula.concluidas.includes(etapa.id) && (
                  <div className="mt-8 border-t pt-5">
                    <Button
                      asChild
                      className="bg-accent font-extrabold text-accent-foreground hover:bg-gold"
                    >
                      <Link
                        to="/curso/$cursoId"
                        params={{ cursoId }}
                        search={{ etapa: proxima.id }}
                      >
                        Próxima etapa <i className="fa-solid fa-arrow-right" aria-hidden="true" />
                      </Link>
                    </Button>
                  </div>
                )}
              </>
            )}
          </article>
        </div>
      </div>
    </>
  );
}
