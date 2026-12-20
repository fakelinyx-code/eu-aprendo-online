import { Link, createFileRoute } from "@tanstack/react-router";

import { BotaoApostila } from "@/components/BotaoApostila";
import { ReciboPagamento } from "@/components/ReciboPagamento";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cursoConcluido, progressoDoCurso } from "@/data/regras";
import { usePortal } from "@/store/portal";

const DESCRICAO = "Acompanhe seus cursos, continue de onde parou e emita seus certificados.";

export const Route = createFileRoute("/aluno")({
  head: () => ({
    meta: [
      { title: "Área do Aluno — EuAprendoOnline" },
      { name: "description", content: DESCRICAO },
      { property: "og:title", content: "Área do Aluno — EuAprendoOnline" },
      { property: "og:description", content: DESCRICAO },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AreaDoAluno,
});

function AreaDoAluno() {
  const {
    cursos,
    matriculas,
    recibos,
    aluno,
    authUserId,
    nomeCertificado,
    pronto,
    authErro,
    abrirLogin,
    editarNomeCertificado,
  } = usePortal();
  const meus = cursos.filter((curso) => matriculas[curso.id]);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-3xl font-semibold sm:text-4xl">Área do Aluno</h1>
      <p className="mt-2 text-muted-foreground">
        {aluno ? (
          <>
            {aluno.nome} · {aluno.email}
          </>
        ) : (
          "Confirme seu e-mail para acessar suas matrículas e certificados."
        )}
      </p>
      {authUserId && (
        <Button
          type="button"
          variant="outline"
          className="mt-4"
          onClick={editarNomeCertificado}
          aria-label={
            nomeCertificado
              ? `Editar nome do certificado: ${nomeCertificado}`
              : "Editar nome do certificado"
          }
        >
          <i className="fa-solid fa-pen-to-square" aria-hidden="true" />
          Editar nome do certificado
        </Button>
      )}
      {!aluno && pronto && (
        <Button className="mt-4" onClick={abrirLogin}>
          <i className="fa-solid fa-right-to-bracket" aria-hidden="true" /> Entrar ou cadastrar
        </Button>
      )}

      {authErro && (
        <p
          role="alert"
          className="mt-5 rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm"
        >
          {authErro}
        </p>
      )}

      {!pronto ? (
        <p className="mt-10 text-muted-foreground">Carregando seus cursos…</p>
      ) : meus.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed p-10 text-center">
          <p className="font-semibold">Você ainda não está matriculado em nenhum curso.</p>
          <Button asChild className="mt-4">
            <Link to="/">
              <i className="fa-solid fa-store" aria-hidden="true" /> Ver a vitrine
            </Link>
          </Button>
        </div>
      ) : (
        <ul className="mt-8 space-y-4">
          {meus.map((curso) => {
            const matricula = matriculas[curso.id];
            const recibo = recibos[curso.id];
            const progresso = progressoDoCurso(curso, matricula);
            const concluido = cursoConcluido(curso, matricula);
            return (
              <li key={curso.id} className="rounded-2xl border bg-card p-5">
                <div className="grid gap-4 sm:grid-cols-[12rem_minmax(0,1fr)_auto] sm:items-center">
                  <div className="group relative aspect-video overflow-hidden rounded-xl bg-[#101A2B]">
                    <img
                      src={curso.imagem}
                      alt={curso.titulo}
                      width={640}
                      height={400}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      onError={(event) => {
                        event.currentTarget.onerror = null;
                        event.currentTarget.style.display = "none";
                      }}
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold uppercase tracking-wide text-primary">
                      {curso.categoria}
                    </p>
                    <h2 className="mt-1 text-xl font-semibold">{curso.titulo}</h2>
                    <div className="mt-3 flex items-center gap-3">
                      <Progress
                        value={progresso}
                        aria-label={`Progresso em ${curso.titulo}`}
                        className="h-2.5"
                      />
                      <span className="w-12 shrink-0 text-right text-sm font-bold">
                        {progresso}%
                      </span>
                    </div>
                    <p className="mt-2 text-sm text-muted-foreground">
                      {matricula?.concluidas.length ?? 0} de {curso.grade.length} etapas concluídas
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button asChild variant={concluido ? "outline" : "default"}>
                      <Link to="/curso/$cursoId" params={{ cursoId: curso.id }}>
                        <i className="fa-solid fa-play" aria-hidden="true" />{" "}
                        {concluido ? "Rever curso" : "Continuar"}
                      </Link>
                    </Button>
                    <BotaoApostila cursoId={curso.id} />
                    {recibo?.mp_payment_id && (
                      <ReciboPagamento matricula={recibo} cursoTitulo={curso.titulo} />
                    )}
                    {concluido && (
                      <Button
                        asChild
                        className="bg-accent text-accent-foreground hover:bg-accent/85"
                      >
                        <Link to="/certificado/$cursoId" params={{ cursoId: curso.id }}>
                          <i className="fa-solid fa-award" aria-hidden="true" /> Certificado
                        </Link>
                      </Button>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
