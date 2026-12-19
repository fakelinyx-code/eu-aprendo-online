import type { Aula, Etapa, Prova } from "../types";

export type QuestaoDef = [pergunta: string, opcoes: string[], correta: number];

/**
 * Formato padrão de todos os cursos do catálogo inicial:
 * - Introdução (sem exercício de fixação)
 * - Módulo 1 (Aulas 1 a 4) e Módulo 2 (Aulas 5 a 7)
 * - Prova de Revisão (10 questões objetivas)
 * - Módulo 3 (Aulas 8 a 11) e Módulo 4 (Aulas 12 a 14)
 * - Prova Final (adicionada em catalogo.ts no módulo "Avaliação")
 */
export interface AulaDoCurso {
  titulo: string;
  objetivo: string;
  topicos: [titulo: string, texto: string][];
  exemplo: string;
  mercado: string;
  erros: [erro: string, comoEvitar: string][];
  praticas: string[];
  questao: [pergunta: string, opcoes: string[], correta: number, explicacao: string];
}

export interface ConteudoDoCurso {
  /** Texto de boas-vindas da introdução. */
  boasVindas: string;
  paraQuem: string;
  porQue: string;
  precisa: string;
  /** Os 4 módulos, com 4, 3, 4 e 3 aulas: nome curto e o que cada um ensina. */
  modulos: [nome: string, resumo: string][];
  /** Passo a passo de estudo repetido em todas as aulas. */
  passos: string[];
  /** Dicas do professor repetidas em todas as aulas. */
  dicas: string;
  aulas: AulaDoCurso[];
  /** Prova de revisão aplicada na metade do curso (10 questões sobre as aulas 1 a 7). */
  provaRevisao: QuestaoDef[];
}

/** Monta uma aula a partir dos seus campos, na ordem em que aparecem em `AulaDoCurso`. */
export function aula(
  titulo: string,
  objetivo: string,
  topicos: [titulo: string, texto: string][],
  exemplo: string,
  mercado: string,
  erros: [erro: string, comoEvitar: string][],
  praticas: string[],
  questao: [pergunta: string, opcoes: string[], correta: number, explicacao: string],
): AulaDoCurso {
  return { titulo, objetivo, topicos, exemplo, mercado, erros, praticas, questao };
}

/** Primeira aula de cada módulo (os módulos têm 4, 3, 4 e 3 aulas). */
const INICIO_DOS_MODULOS = [0, 4, 7, 11];

function nomeDoModulo(conteudo: ConteudoDoCurso, indiceDaAula: number): string {
  const i = INICIO_DOS_MODULOS.filter((inicio) => indiceDaAula >= inicio).length - 1;
  return `Módulo ${i + 1} — ${conteudo.modulos[i]?.[0] ?? "Conteúdo"}`;
}

function textoDaIntroducao(tituloDoCurso: string, conteudo: ConteudoDoCurso): string {
  const total = conteudo.aulas.length;
  return [
    `Bem-vindo ao EuAprendoOnline! ${conteudo.boasVindas}`,
    "## Para quem é este curso?",
    conteudo.paraQuem,
    "## Como usar o curso e a apostila",
    "1. Leia a teoria com calma (5 a 10 minutos).",
    "2. Faça o exemplo guiado e o passo a passo junto com a aula.",
    "3. Resolva os 4 exercícios práticos.",
    `4. Faça 1 aula por dia — em ${total} dias você conclui o curso.`,
    "5. Antes de começar uma aula nova, revise 5 minutos a aula anterior.",
    `## Por que estudar ${tituloDoCurso}?`,
    conteudo.porQue,
    "## Como o curso está organizado?",
    "- **Introdução:** para quem é o curso, como estudar e como não desistir.",
    ...conteudo.modulos.slice(0, 2).map(([nome, resumo], i) => {
      const inicio = (INICIO_DOS_MODULOS[i] ?? 0) + 1;
      const fim = INICIO_DOS_MODULOS[i + 1] ?? total;
      return `- **Módulo ${i + 1} — ${nome} (Aulas ${inicio} a ${fim}):** ${resumo}`;
    }),
    "- **Prova de Revisão:** 10 questões na metade do curso para fixar os módulos iniciais (aprovação com nota 7,0 / 70%).",
    ...conteudo.modulos.slice(2).map(([nome, resumo], idx) => {
      const i = idx + 2;
      const inicio = (INICIO_DOS_MODULOS[i] ?? 0) + 1;
      const fim = INICIO_DOS_MODULOS[i + 1] ?? total;
      return `- **Módulo ${i + 1} — ${nome} (Aulas ${inicio} a ${fim}):** ${resumo}`;
    }),
    "- **Prova Final:** 10 questões ao final do curso; com média igual ou maior que 7,0 (70%) você libera o certificado.",
    "## Como estudar para realmente aprender",
    "Faça 1 aula por dia, no máximo 2. Leia a teoria e faça junto — não só leia. Resolva os 4 exercícios. Se errar, ótimo: o erro mostra onde você precisa revisar.",
    "## O que você precisa",
    conteudo.precisa,
  ].join("\n");
}

function textoDaAula(a: AulaDoCurso, conteudo: ConteudoDoCurso): string {
  return [
    `**Objetivo:** ${a.objetivo}`,
    "## Teoria — leia com calma",
    ...a.topicos.flatMap(([titulo, texto], i) => [`### ${i + 1}. ${titulo}`, texto]),
    "## Exemplo guiado — faça junto",
    a.exemplo,
    `> **No mercado de trabalho — onde você vai usar isso.** ${a.mercado}`,
    "## Passo a passo detalhado",
    ...conteudo.passos.map((passo, i) => `${i + 1}. ${passo}`),
    "## Erros que todo iniciante comete (e como evitar)",
    ...a.erros.map(([erro, comoEvitar]) => `- **${erro}** ${comoEvitar}`),
    "## Dicas do professor",
    conteudo.dicas,
    "## Resumo rápido da aula",
    `Nesta aula você aprendeu: ${a.objetivo}`,
    "## Exercícios práticos — faça agora",
    ...a.praticas.map((pratica, i) => `${i + 1}. ${pratica}`),
  ].join("\n");
}

/** Etapas de um curso padronizado: introdução sem exercício, aulas 1-8, prova de revisão e aulas 9-14. */
export function aulasDoCurso(cursoId: string, tituloDoCurso: string, conteudo: ConteudoDoCurso): Etapa[] {
  const introducao: Aula = {
    id: `${cursoId}-introducao`,
    tipo: "aula",
    modulo: "Introdução",
    titulo: "Introdução: Comece Aqui",
    conteudo: textoDaIntroducao(tituloDoCurso, conteudo),
  };

  const aulas = conteudo.aulas.map((a, i): Aula => {
    const [pergunta, opcoes, correta, explicacao] = a.questao;
    return {
      id: `${cursoId}-aula-${i + 1}`,
      tipo: "aula",
      modulo: nomeDoModulo(conteudo, i),
      titulo: `Aula ${i + 1}: ${a.titulo}`,
      conteudo: textoDaAula(a, conteudo),
      exercicio: { pergunta, opcoes, correta, explicacao },
    };
  });

  const provaRevisao: Prova = {
    id: `${cursoId}-prova-revisao`,
    tipo: "prova",
    modulo: "Revisão do Curso",
    titulo: "Prova de Revisão",
    questoes: conteudo.provaRevisao.map(([pergunta, opcoes, correta]) => ({ pergunta, opcoes, correta })),
  };

  return [introducao, ...aulas.slice(0, 7), provaRevisao, ...aulas.slice(7)];
}
