import { jsPDF } from "jspdf";

import type { Aula, Curso, Etapa, Questao } from "./types";

const AZUL_MARINHO = [9, 36, 75] as const;
const DOURADO = [197, 155, 39] as const;
const MARGEM = 18;

export interface OpcoesApostilaPdf {
  aluno?: { nome: string; email: string };
  incluirGabarito?: boolean;
}

function textoSemMarkdown(texto: string): string {
  return texto
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/\*(.+?)\*/g, "$1")
    .replace(/`(.+?)`/g, "$1")
    .replace(/^#{1,6}\s*/, "")
    .replace(/^>\s*/, "");
}

function letraDaAlternativa(indice: number): string {
  return String.fromCharCode(65 + indice);
}

export function gerarApostilaPdf(curso: Curso, opcoes: OpcoesApostilaPdf = {}): jsPDF {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4", compress: true });
  const largura = doc.internal.pageSize.getWidth();
  const altura = doc.internal.pageSize.getHeight();
  const larguraTexto = largura - MARGEM * 2;
  const nomeLicenciado = opcoes.aluno?.nome.trim() || "Aluno";
  const emailLicenciado = opcoes.aluno?.email.trim() || "acesso licenciado";
  let y = 20;

  function desenharMarcaDagua() {
    doc.setGState(doc.GState({ opacity: 0.08 }));
    doc.setFont("helvetica", "bold");
    doc.setFontSize(27);
    doc.setTextColor(...AZUL_MARINHO);
    doc.text("EuAprendoOnline • EAO", largura / 2, altura / 2, {
      align: "center",
      angle: 45,
    });
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.text(`${nomeLicenciado} · ${emailLicenciado}`, largura / 2, altura / 2 + 8, {
      align: "center",
      angle: 45,
    });
    doc.setGState(doc.GState({ opacity: 1 }));
  }

  function iniciarPaginaDeConteudo() {
    doc.addPage();
    desenharMarcaDagua();
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(...AZUL_MARINHO);
    doc.text(`EuAprendoOnline (EAO) | ${curso.titulo}`, MARGEM, 9, {
      maxWidth: larguraTexto,
    });
    doc.setDrawColor(...DOURADO);
    doc.setLineWidth(0.35);
    doc.line(MARGEM, 14, largura - MARGEM, 14);
    doc.setTextColor(35, 45, 58);
    y = 22;
  }

  function garantirEspaco(alturaNecessaria: number) {
    if (y + alturaNecessaria > altura - 18) iniciarPaginaDeConteudo();
  }

  function adicionarTexto(
    texto: string,
    tamanho = 10,
    estilo: "normal" | "bold" | "italic" = "normal",
    recuo = 0,
  ) {
    const linhas = doc.splitTextToSize(textoSemMarkdown(texto), larguraTexto - recuo);
    const alturaLinhas = linhas.length * (tamanho * 0.43);
    garantirEspaco(alturaLinhas + 3);
    doc.setFont("helvetica", estilo);
    doc.setFontSize(tamanho);
    doc.setTextColor(40, 48, 58);
    doc.text(linhas, MARGEM + recuo, y);
    y += alturaLinhas + 3;
  }

  function adicionarTitulo(texto: string, nivel: 1 | 2) {
    const tamanho = nivel === 1 ? 17 : 12;
    garantirEspaco(tamanho * 0.8 + 8);
    y += nivel === 1 ? 4 : 2;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(tamanho);
    doc.setTextColor(...AZUL_MARINHO);
    const linhas = doc.splitTextToSize(textoSemMarkdown(texto), larguraTexto);
    doc.text(linhas, MARGEM, y);
    y += linhas.length * (tamanho * 0.45) + 4;
  }

  function adicionarConteudo(texto: string) {
    for (const linhaOriginal of texto.split(/\r?\n/)) {
      const linha = linhaOriginal.trim();
      if (!linha) {
        y += 1.5;
        continue;
      }
      if (linha.startsWith("## ")) {
        adicionarTitulo(linha.slice(3), 2);
      } else if (linha.startsWith("### ")) {
        adicionarTexto(linha.slice(4), 10, "bold");
      } else if (linha.startsWith("> ")) {
        adicionarTexto(linha.slice(2), 9, "italic", 4);
      } else if (/^- /.test(linha)) {
        adicionarTexto(`- ${linha.slice(2)}`, 9, "normal", 2);
      } else if (/^\d+[.)]\s/.test(linha)) {
        adicionarTexto(linha, 9, "normal", 2);
      } else {
        adicionarTexto(linha, 10);
      }
    }
  }

  function adicionarQuestao(questao: Questao, indice: number) {
    adicionarTexto(`${indice + 1}. ${questao.pergunta}`, 10, "bold");
    questao.opcoes.forEach((opcao, opcaoIndice) => {
      adicionarTexto(`${letraDaAlternativa(opcaoIndice)}) ${opcao}`, 9, "normal", 4);
    });
    y += 2;
  }

  function adicionarExercicio(aula: Aula) {
    const exercicio = aula.exercicio;
    if (!exercicio) return;
    adicionarTitulo("Exercício de fixação", 2);
    adicionarTexto(exercicio.pergunta, 10, "bold");
    exercicio.opcoes.forEach((opcao, indice) => {
      adicionarTexto(`${letraDaAlternativa(indice)}) ${opcao}`, 9, "normal", 4);
    });
  }

  function adicionarEtapa(etapa: Etapa, indice: number) {
    iniciarPaginaDeConteudo();
    adicionarTitulo(`${indice + 1}. ${etapa.titulo}`, 1);
    if (etapa.tipo === "aula") {
      adicionarConteudo(etapa.conteudo);
      adicionarExercicio(etapa);
      return;
    }

    etapa.questoes.forEach((questao, questaoIndice) => {
      adicionarQuestao(questao, questaoIndice);
    });
  }

  function adicionarGabaritoOficial() {
    iniciarPaginaDeConteudo();
    adicionarTitulo("Gabarito Oficial — Acesso restrito ao administrador", 1);
    let numeroQuestao = 0;
    for (const etapa of curso.grade) {
      if (etapa.tipo === "aula" && etapa.exercicio) {
        numeroQuestao += 1;
        const exercicio = etapa.exercicio;
        adicionarTexto(`${numeroQuestao}. ${etapa.titulo}`, 10, "bold");
        adicionarTexto(
          `Resposta: ${letraDaAlternativa(exercicio.correta)}. ${exercicio.opcoes[exercicio.correta] ?? ""}`,
          9,
          "normal",
          4,
        );
        if (exercicio.explicacao) adicionarTexto(`Justificativa: ${exercicio.explicacao}`, 9);
      } else if (etapa.tipo === "prova") {
        adicionarTitulo(etapa.titulo, 2);
        etapa.questoes.forEach((questao) => {
          numeroQuestao += 1;
          adicionarTexto(
            `${numeroQuestao}. ${letraDaAlternativa(questao.correta)}. ${questao.opcoes[questao.correta] ?? ""}`,
            9,
            "normal",
          );
        });
      }
    }
  }

  desenharMarcaDagua();
  doc.setFillColor(...AZUL_MARINHO);
  doc.rect(0, 0, largura, 108, "F");
  doc.setFillColor(...DOURADO);
  doc.rect(0, 108, largura, 3, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.setTextColor(...DOURADO);
  doc.text("EAO — EuAprendoOnline", MARGEM, 20);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(255, 255, 255);
  doc.text("Material Didático Oficial • Ensino Livre a Distância", MARGEM, 30);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(23);
  const tituloCapa = doc.splitTextToSize(curso.titulo, larguraTexto);
  doc.text(tituloCapa, MARGEM, 51);
  doc.setFontSize(10);
  const detalhesY = 54 + tituloCapa.length * 10;
  doc.text(`Categoria: ${curso.categoria}`, MARGEM, detalhesY);
  doc.text(`Carga horária total: ${curso.cargaHoraria} horas`, MARGEM, detalhesY + 8);
  if (opcoes.aluno) {
    doc.text(`Material licenciado para: ${nomeLicenciado}`, MARGEM, detalhesY + 16, {
      maxWidth: larguraTexto,
    });
  }

  y = 125;
  adicionarTitulo("Sobre este curso", 1);
  adicionarTexto(`Carga horária: ${curso.cargaHoraria} horas`);
  adicionarTexto(`Categoria: ${curso.categoria}`);
  adicionarTexto(`Conteúdo: ${curso.grade.length} aulas e atividades.`);
  adicionarConteudo(curso.descricao);
  adicionarTitulo("Conteúdo programático", 1);
  curso.grade.forEach((etapa, indice) => {
    adicionarEtapa(etapa, indice);
  });
  if (opcoes.incluirGabarito) adicionarGabaritoOficial();

  const totalPaginas = doc.getNumberOfPages();
  for (let pagina = 1; pagina <= totalPaginas; pagina += 1) {
    doc.setPage(pagina);
    doc.setFont("helvetica", "normal");
    doc.setDrawColor(...DOURADO);
    doc.setLineWidth(0.25);
    doc.line(MARGEM, altura - 15, largura - MARGEM, altura - 15);
    doc.setFontSize(7);
    doc.setTextColor(...AZUL_MARINHO);
    doc.text(
      "© EuAprendoOnline — Material de uso exclusivo do aluno matriculado",
      MARGEM,
      altura - 9,
      { maxWidth: larguraTexto - 32 },
    );
    doc.text(`${pagina} de ${totalPaginas}`, largura - MARGEM, altura - 9, {
      align: "right",
    });
  }

  return doc;
}
