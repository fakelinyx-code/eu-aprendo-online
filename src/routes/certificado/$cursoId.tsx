import { Link, createFileRoute } from "@tanstack/react-router";

import { Button } from "@/components/ui/button";
import { cursoConcluido } from "@/data/regras";
import { usePortal } from "@/store/portal";

export const Route = createFileRoute("/certificado/$cursoId")({
  head: () => ({
    meta: [
      { title: "Certificado — EuAprendoOnline" },
      { name: "description", content: "Certificado de conclusão de curso do EuAprendoOnline." },
      { property: "og:title", content: "Certificado — EuAprendoOnline" },
      {
        property: "og:description",
        content: "Certificado de conclusão de curso do EuAprendoOnline.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Certificado,
});

function Certificado() {
  const { cursoId } = Route.useParams();
  const { cursos, matriculas, aluno, pronto, authErro, abrirLogin } = usePortal();

  if (!pronto)
    return (
      <p className="px-4 py-20 text-center text-muted-foreground">Carregando o certificado…</p>
    );

  const curso = cursos.find((c) => c.id === cursoId);
  const matricula = matriculas[cursoId];

  if (!curso || !matricula || !cursoConcluido(curso, matricula)) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="text-3xl font-semibold">Certificado ainda não disponível</h1>
        <p className="mt-2 text-muted-foreground">
          {authErro ??
            "O certificado é liberado quando todas as etapas do curso estão concluídas, com nota 7,0 ou mais nas provas e matrícula paga."}
        </p>
        <Button asChild className="mt-6">
          <Link to="/aluno">
            <i className="fa-solid fa-book-open-reader" aria-hidden="true" /> Ir para a Área do
            Aluno
          </Link>
        </Button>
      </div>
    );
  }

  const data = new Date(matricula.concluidoEm ?? matricula.matriculadoEm).toLocaleDateString(
    "pt-BR",
    {
      day: "numeric",
      month: "long",
      year: "numeric",
    },
  );

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 print:max-w-none print:p-0">
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link to="/aluno" className="text-sm font-semibold text-primary hover:underline">
          <i className="fa-solid fa-arrow-left mr-1.5" aria-hidden="true" />
          Área do Aluno
        </Link>
        <div className="flex flex-wrap gap-2">
          {!aluno && (
            <Button variant="outline" onClick={abrirLogin}>
              <i className="fa-solid fa-user-pen" aria-hidden="true" /> Informar meu nome
            </Button>
          )}
          <Button onClick={() => window.print()} disabled={!aluno}>
            <i className="fa-solid fa-print" aria-hidden="true" /> Imprimir / Salvar PDF
          </Button>
        </div>
      </div>

      <section
        aria-label="Certificado de conclusão"
        className="rounded-2xl border-[6px] border-double border-primary bg-card p-6 text-center shadow-soft sm:p-12 print:rounded-none print:shadow-none"
      >
        <p className="font-display text-xl font-semibold text-primary">
          <i className="fa-solid fa-graduation-cap mr-2 text-accent" aria-hidden="true" />
          EuAprendoOnline
        </p>
        <h1 className="mt-6 text-3xl font-semibold uppercase tracking-widest sm:text-5xl">
          Certificado
        </h1>
        <p className="mt-1 text-sm uppercase tracking-[0.3em] text-muted-foreground">
          de conclusão de curso
        </p>

        <p className="mt-10 text-muted-foreground">Certificamos que</p>
        <p className="mx-auto mt-3 max-w-2xl break-words border-b-2 border-accent pb-3 font-display text-3xl font-semibold sm:text-4xl">
          {aluno?.nome ?? "Informe seu nome para emitir"}
        </p>
        <p className="mx-auto mt-6 max-w-2xl leading-relaxed">
          concluiu com aproveitamento o curso <strong>{curso.titulo}</strong>, com carga horária de{" "}
          <strong>{curso.cargaHoraria} horas</strong>, oferecido pelo EuAprendoOnline - Plataforma
          de Ensino e Qualificação Profissional.
        </p>
        <p className="mt-8 text-sm text-muted-foreground">Concluído em {data}</p>

        <div className="mx-auto mt-12 grid max-w-xl grid-cols-2 gap-8 text-sm">
          <div className="border-t border-foreground/40 pt-2">Coordenação Pedagógica</div>
          <div className="border-t border-foreground/40 pt-2">{aluno?.nome ?? "Aluno(a)"}</div>
        </div>
      </section>
    </div>
  );
}
