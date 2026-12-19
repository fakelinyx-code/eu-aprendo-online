import type { Aula, Curso, Prova } from "./types";

export interface ConteudoApostila {
  introducao: Aula;
  aulas: Aula[];
  revisao: Prova;
}

export function montarConteudoApostila(curso: Curso): ConteudoApostila | null {
  const introducao = curso.grade.find(
    (etapa): etapa is Aula => etapa.tipo === "aula" && etapa.titulo.startsWith("Introdução:"),
  );
  const aulas = curso.grade.filter(
    (etapa): etapa is Aula => etapa.tipo === "aula" && /^Aula \d+:/.test(etapa.titulo),
  );
  const revisao = curso.grade.find(
    (etapa): etapa is Prova => etapa.tipo === "prova" && /revisão/i.test(etapa.titulo),
  );

  if (!introducao || aulas.length < 14 || !revisao) return null;
  return { introducao, aulas, revisao };
}
