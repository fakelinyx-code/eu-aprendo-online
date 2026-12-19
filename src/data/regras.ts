import type { Curso, Etapa, Matricula, Questao } from "./types";

export const NOTA_MINIMA = 7;
export const QUESTOES_POR_PROVA = 10;

/** Nota de 0 a 10, proporcional aos acertos, com uma casa decimal. */
export function calcularNota(acertos: number, total: number): number {
  if (total <= 0) return 0;
  const limitado = Math.min(Math.max(acertos, 0), total);
  return Math.round((limitado / total) * 100) / 10;
}

export function aprovado(nota: number): boolean {
  return nota >= NOTA_MINIMA;
}

export function contarAcertos(questoes: Questao[], respostas: Record<number, number>): number {
  return questoes.reduce((soma, questao, i) => soma + (respostas[i] === questao.correta ? 1 : 0), 0);
}

/** Percentual (0 a 100) de etapas do curso já concluídas. */
export function progressoDoCurso(curso: Curso, matricula: Matricula | undefined): number {
  if (!matricula || curso.grade.length === 0) return 0;
  const feitas = curso.grade.filter((etapa) => matricula.concluidas.includes(etapa.id)).length;
  return Math.round((feitas / curso.grade.length) * 100);
}

export function cursoConcluido(curso: Curso, matricula: Matricula | undefined): boolean {
  return curso.grade.length > 0 && progressoDoCurso(curso, matricula) === 100;
}

export function formatarPreco(valor: number): string {
  return valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export interface Modulo {
  nome: string;
  etapas: Etapa[];
}

/** Agrupa as etapas seguidas que têm o mesmo módulo, na ordem da grade. */
export function modulosDoCurso(curso: Curso): Modulo[] {
  const modulos: Modulo[] = [];
  for (const etapa of curso.grade) {
    const nome = etapa.modulo?.trim() || "Conteúdo do curso";
    const ultimo = modulos.at(-1);
    if (ultimo && ultimo.nome === nome) ultimo.etapas.push(etapa);
    else modulos.push({ nome, etapas: [etapa] });
  }
  return modulos;
}

/** Faixa de preço da vitrine: 0 = entrada (até R$ 100), 1 = intermediário, 2 = formação completa (R$ 400 ou mais). */
export function faixaDePreco(preco: number): 0 | 1 | 2 {
  if (preco < 100) return 0;
  return preco < 400 ? 1 : 2;
}
