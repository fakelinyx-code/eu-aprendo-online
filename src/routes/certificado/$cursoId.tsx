import { Link, createFileRoute } from "@tanstack/react-router";

import { ConfirmacaoFinalNomeDialog } from "@/components/ConfirmacaoFinalNomeDialog";
import { CertificadoInstitucional } from "@/components/CertificadoInstitucional";
import { Button } from "@/components/ui/button";
import { gerarCodigoAutenticidadeCertificado } from "@/data/certificado";
import { cursoConcluido } from "@/data/regras";
import certificadoCss from "@/styles/certificado.css?url";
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
    links: [{ rel: "stylesheet", href: certificadoCss }],
  }),
  component: Certificado,
});

function Certificado() {
  const { cursoId } = Route.useParams();
  const {
    cursos,
    matriculas,
    authUserId,
    nomeTravado,
    recibos,
    pronto,
    authErro,
    abrirLogin,
    refrescarMatriculas,
  } = usePortal();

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

  if (!authUserId) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="text-3xl font-semibold">Entre para emitir seu certificado</h1>
        <p className="mt-2 text-muted-foreground">
          A confirmação final do nome precisa ser salva na sua conta.
        </p>
        <Button className="mt-6" onClick={abrirLogin}>
          <i className="fa-solid fa-right-to-bracket" aria-hidden="true" /> Entrar ou cadastrar
        </Button>
      </div>
    );
  }

  if (!nomeTravado) return <ConfirmacaoFinalNomeDialog cursoId={curso.id} />;

  const nomeMatricula = recibos[curso.id]?.nome_certificado?.trim();
  if (!nomeMatricula) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="text-3xl font-semibold">Sincronizando o nome do certificado</h1>
        <p role="status" className="mt-2 text-muted-foreground">
          {authErro ?? "O certificado será exibido assim que o nome estiver vinculado à matrícula."}
        </p>
        <Button className="mt-6" onClick={() => void refrescarMatriculas()}>
          <i className="fa-solid fa-rotate" aria-hidden="true" /> Tentar novamente
        </Button>
      </div>
    );
  }

  const conclusaoEm = matricula.concluidoEm ?? matricula.matriculadoEm;
  const emitidoEm = new Intl.DateTimeFormat("pt-BR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date());
  const codigo = gerarCodigoAutenticidadeCertificado(authUserId ?? "", curso.id, conclusaoEm);

  return (
    <div className="certificado-pagina">
      <div className="no-print mx-auto mb-6 flex w-full max-w-5xl flex-wrap items-center justify-between gap-3">
        <Link to="/aluno" className="text-sm font-semibold text-primary hover:underline">
          <i className="fa-solid fa-arrow-left mr-1.5" aria-hidden="true" />
          Área do Aluno
        </Link>
        <Button onClick={() => window.print()}>
          <i className="fa-solid fa-print" aria-hidden="true" /> Imprimir / Salvar PDF
        </Button>
      </div>

      <CertificadoInstitucional
        nomeAluno={nomeMatricula}
        curso={curso.titulo}
        cargaHoraria={curso.cargaHoraria}
        emitidoEm={emitidoEm}
        codigo={codigo}
      />
    </div>
  );
}
