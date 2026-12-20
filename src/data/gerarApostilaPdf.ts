import { jsPDF } from "jspdf";

import type { Aula, Curso, Etapa, Questao } from "./types";

const AZUL_MARINHO = [9, 36, 75] as const;
const DOURADO = [184, 134, 11] as const;
const MARGEM = 18;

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

export function gerarApostilaPdf(curso: Curso): jsPDF {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4", compress: true });
  const largura = doc.internal.pageSize.getWidth();
  const altura = doc.internal.pageSize.getHeight();
  const larguraTexto = largura - MARGEM * 2;
  let y = 20;

  function iniciarPaginaDeConteudo() {
    doc.addPage();
    doc.setFillColor(...AZUL_MARINHO);
    doc.rect(0, 0, largura, 13, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(255, 255, 255);
    doc.text("EUAPRENDOONLINE · APOSTILA DIDÁTICA", MARGEM, 8.5);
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

  function adicionarQuestao(questao: Questao, indice: number, comGabarito: boolean) {
    adicionarTexto(`${indice + 1}. ${questao.pergunta}`, 10, "bold");
    questao.opcoes.forEach((opcao, opcaoIndice) => {
      adicionarTexto(`${letraDaAlternativa(opcaoIndice)}) ${opcao}`, 9, "normal", 4);
    });
    if (comGabarito) {
      adicionarTexto(
        `Resposta correta: ${letraDaAlternativa(questao.correta)}. ${questao.opcoes[questao.correta] ?? ""}`,
        9,
        "italic",
        4,
      );
    }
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
    adicionarTexto(
      `Resposta correta: ${letraDaAlternativa(exercicio.correta)}. ${exercicio.opcoes[exercicio.correta] ?? ""}`,
      9,
      "italic",
      4,
    );
    if (exercicio.explicacao) adicionarTexto(`Explicação: ${exercicio.explicacao}`, 9);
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
      adicionarQuestao(questao, questaoIndice, true);
    });
  }

  doc.setFillColor(...AZUL_MARINHO);
  doc.rect(0, 0, largura, 78, "F");
  doc.setFillColor(...DOURADO);
  doc.rect(0, 78, largura, 3, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(230, 194, 102);
  doc.text("EAO · EUAPRENDOONLINE", MARGEM, 22);
  doc.setFontSize(25);
  doc.setTextColor(255, 255, 255);
  const tituloCapa = doc.splitTextToSize(curso.titulo, larguraTexto);
  doc.text(tituloCapa, MARGEM, 42);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.text("APOSTILA PROFISSIONAL", MARGEM, 67);

  y = 99;
  adicionarTitulo("Sobre este curso", 1);
  adicionarTexto(`Carga horária: ${curso.cargaHoraria} horas`);
  adicionarTexto(`Categoria: ${curso.categoria}`);
  adicionarTexto(`Conteúdo: ${curso.grade.length} aulas e atividades.`);
  adicionarConteudo(curso.descricao);
  adicionarTitulo("Conteúdo programático", 1);
  curso.grade.forEach((etapa, indice) => {
    adicionarEtapa(etapa, indice);
  });

  const totalPaginas = doc.getNumberOfPages();
  for (let pagina = 1; pagina <= totalPaginas; pagina += 1) {
    doc.setPage(pagina);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(100, 108, 118);
    doc.text("EuAprendoOnline · Material educacional", MARGEM, altura - 9);
    doc.text(`${pagina} / ${totalPaginas}`, largura - MARGEM, altura - 9, { align: "right" });
  }

  return doc;
}
