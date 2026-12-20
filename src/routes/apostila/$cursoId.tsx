import { Link, createFileRoute } from "@tanstack/react-router";
import { useMemo, useState, type ReactNode } from "react";

import { montarConteudoApostila } from "@/data/apostila";
import apostilaCss from "@/styles/apostila.css?url";
import { emailEhAdmin } from "@/data/adminAuth";
import type { Curso, Questao } from "@/data/types";
import { usePortal } from "@/store/portal";

export const Route = createFileRoute("/apostila/$cursoId")({
  head: () => ({
    meta: [
      { title: "Apostila do curso — EuAprendoOnline" },
      { name: "robots", content: "noindex" },
    ],
    links: [{ rel: "stylesheet", href: apostilaCss }],
  }),
  component: ApostilaDoCurso,
});

function LogoEAO() {
  return (
    <div className="apostila-logo">
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <rect width="64" height="64" rx="14" fill="#16416f" />
        <path d="M32 13 5 26l27 12 23-10.2V42h4V26L32 13Z" fill="#f3a342" />
        <path d="M16 35v8c0 3 7 6 16 6s16-3 16-6v-8l-16 7-16-7Z" fill="#fff" />
      </svg>
      <span>
        <strong>EAO</strong>
        <small>EuAprendoOnline</small>
      </span>
    </div>
  );
}

function textoEmLinha(texto: string): ReactNode[] {
  return texto.split(/(\*\*.+?\*\*)/g).map((parte, indice) => {
    if (parte.startsWith("**") && parte.endsWith("**")) {
      return <strong key={indice}>{parte.slice(2, -2)}</strong>;
    }
    return parte;
  });
}

function ConteudoFormatado({ texto }: { texto: string }) {
  const linhas = texto.split(/\r?\n/);
  const blocos: ReactNode[] = [];

  for (let indice = 0; indice < linhas.length;) {
    const linha = linhas[indice]?.trim() ?? "";
    if (!linha) {
      indice += 1;
      continue;
    }

    if (linha.startsWith("## ")) {
      blocos.push(<h3 key={indice}>{textoEmLinha(linha.slice(3))}</h3>);
      indice += 1;
      continue;
    }
    if (linha.startsWith("### ")) {
      blocos.push(<h4 key={indice}>{textoEmLinha(linha.slice(4))}</h4>);
      indice += 1;
      continue;
    }
    if (linha.startsWith("> ")) {
      blocos.push(<blockquote key={indice}>{textoEmLinha(linha.slice(2))}</blockquote>);
      indice += 1;
      continue;
    }

    if (/^- /.test(linha)) {
      const itens: string[] = [];
      const inicio = indice;
      while (indice < linhas.length && /^- /.test(linhas[indice]?.trim() ?? "")) {
        itens.push((linhas[indice]?.trim() ?? "").slice(2));
        indice += 1;
      }
      blocos.push(
        <ul key={inicio}>
          {itens.map((item, itemIndice) => (
            <li key={itemIndice}>{textoEmLinha(item)}</li>
          ))}
        </ul>,
      );
      continue;
    }

    if (/^\d+\. /.test(linha)) {
      const itens: string[] = [];
      const inicio = indice;
      while (indice < linhas.length && /^\d+\. /.test(linhas[indice]?.trim() ?? "")) {
        itens.push((linhas[indice]?.trim() ?? "").replace(/^\d+\. /, ""));
        indice += 1;
      }
      blocos.push(
        <ol key={inicio}>
          {itens.map((item, itemIndice) => (
            <li key={itemIndice}>{textoEmLinha(item)}</li>
          ))}
        </ol>,
      );
      continue;
    }

    blocos.push(<p key={indice}>{textoEmLinha(linha)}</p>);
    indice += 1;
  }

  return <div className="apostila-conteudo">{blocos}</div>;
}

function QuestaoRevisao({ questao, indice }: { questao: Questao; indice: number }) {
  return (
    <li className="apostila-questao">
      <strong>
        {indice + 1}. {questao.pergunta}
      </strong>
      <ol type="A">
        {questao.opcoes.map((opcao, opcaoIndice) => (
          <li key={opcaoIndice}>{opcao}</li>
        ))}
      </ol>
    </li>
  );
}

function Documento({ curso }: { curso: Curso }) {
  const conteudo = montarConteudoApostila(curso);
  if (!conteudo) return null;

  return (
    <main className="apostila-documento">
      <div className="apostila-marca-dagua" aria-hidden="true">
        EAO
      </div>
      <header className="apostila-capa">
        <div className="apostila-marca-topo">
          <LogoEAO />
          <span className="apostila-selo">MATERIAL DIDÁTICO • EDIÇÃO DIGITAL</span>
        </div>
        <img
          className="apostila-imagem-capa"
          src={curso.imagem}
          alt={`Capa do curso ${curso.titulo}`}
          width={1280}
          height={720}
        />
        <div className="apostila-titulo-capa">
          <p>APOSTILA PROFISSIONAL</p>
          <h1>{curso.titulo}</h1>
          <div className="apostila-dados-curso">
            <span>{curso.cargaHoraria} horas</span>
            <span>{conteudo.aulas.length} aulas completas</span>
            <span>Exercícios e revisão</span>
          </div>
          <p className="apostila-descricao">{curso.descricao}</p>
        </div>
        <div className="apostila-faixa-laranja" />
      </header>

      <section className="apostila-introducao">
        <div className="apostila-identificador">COMECE POR AQUI</div>
        <h2>{conteudo.introducao.titulo}</h2>
        <ConteudoFormatado texto={conteudo.introducao.conteudo} />
      </section>

      {conteudo.aulas.map((aula, indice) => (
        <section className="apostila-aula" key={aula.id}>
          <div className="apostila-identificador">
            AULA {indice + 1} • {curso.categoria}
          </div>
          <h2>{aula.titulo}</h2>
          <ConteudoFormatado texto={aula.conteudo} />
        </section>
      ))}

      <section className="apostila-revisao">
        <div className="apostila-identificador">FIXAÇÃO DO CONTEÚDO</div>
        <h2>Revisão final — {curso.titulo}</h2>
        <p>Responda às questões para revisar os principais conceitos trabalhados nas aulas.</p>
        <ol className="apostila-questoes">
          {conteudo.revisao.questoes.map((questao, indice) => (
            <QuestaoRevisao key={indice} questao={questao} indice={indice} />
          ))}
        </ol>
      </section>

      <footer className="apostila-rodape-final">
        <LogoEAO />
        <p>
          EuAprendoOnline · Educação profissional para transformar conhecimento em novas
          oportunidades.
        </p>
      </footer>
    </main>
  );
}

function ApostilaDoCurso() {
  const { cursoId } = Route.useParams();
  const {
    cursos,
    matriculas,
    aluno,
    authUserId,
    authEmail,
    nomeCertificado,
    pronto,
    authErro,
    abrirLogin,
  } = usePortal();
  const [baixando, setBaixando] = useState(false);
  const [erroPdf, setErroPdf] = useState("");
  const curso = cursos.find((item) => item.id === cursoId);
  const administrador = Boolean(authUserId && emailEhAdmin(authEmail));
  const temAcesso = Boolean(authUserId && (matriculas[cursoId] || administrador));
  const conteudo = useMemo(() => (curso ? montarConteudoApostila(curso) : null), [curso]);

  async function baixarApostila() {
    if (!curso) return;
    setBaixando(true);
    setErroPdf("");
    try {
      const { gerarApostilaPdf } = await import("@/data/gerarApostilaPdf");
      const documento = gerarApostilaPdf(curso, {
        aluno: {
          nome: nomeCertificado.trim() || aluno?.nome.trim() || "Aluno",
          email: authEmail ?? aluno?.email ?? "",
        },
        incluirGabarito: administrador,
      });
      const buffer = documento.output("arraybuffer");
      if (buffer.byteLength <= 1024) {
        throw new Error("O PDF gerado está incompleto. Tente novamente.");
      }
      documento.save(`${curso.id}-apostila.pdf`);
    } catch (error) {
      console.error("Não foi possível gerar a apostila em PDF.", error);
      setErroPdf(error instanceof Error ? error.message : "Não foi possível gerar o PDF.");
    } finally {
      setBaixando(false);
    }
  }

  if (!pronto) {
    return <p className="apostila-estado">Preparando a apostila…</p>;
  }
  if (!curso) {
    return (
      <div className="apostila-estado">
        <h1>Curso não encontrado</h1>
        <Link to="/">Voltar à vitrine</Link>
      </div>
    );
  }
  if (!temAcesso) {
    return (
      <div className="apostila-estado">
        <h1>Apostila disponível para alunos matriculados</h1>
        <p role={authErro ? "alert" : undefined}>
          {authErro ??
            "Confirme seu e-mail e tenha uma matrícula com pagamento aprovado para acessar este material."}
        </p>
        <button
          type="button"
          className="mx-auto mt-4 block rounded-lg bg-[#16416f] px-4 py-2 font-semibold text-white"
          onClick={abrirLogin}
        >
          Entrar ou cadastrar
        </button>
        <Link to="/">Voltar à vitrine</Link>
      </div>
    );
  }
  if (!conteudo) {
    return (
      <div className="apostila-estado">
        <h1>Apostila indisponível</h1>
        <p>Este curso ainda não possui pelo menos 14 aulas e uma revisão para gerar a apostila.</p>
      </div>
    );
  }

  return (
    <div className="apostila-pagina">
      <div className="apostila-toolbar">
        <p>Gere a apostila completa com as aulas e exercícios deste curso.</p>
        <button type="button" onClick={() => void baixarApostila()} disabled={baixando}>
          <i className="fa-solid fa-file-pdf" aria-hidden="true" />
          {baixando ? "Gerando PDF…" : "Baixar Apostila em PDF"}
        </button>
      </div>
      {erroPdf && (
        <p
          role="alert"
          className="mx-auto mb-4 max-w-5xl rounded-lg bg-destructive/10 p-3 text-sm text-destructive"
        >
          {erroPdf}
        </p>
      )}
      <Documento curso={curso} />
    </div>
  );
}
