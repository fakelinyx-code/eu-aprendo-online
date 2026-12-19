import { describe, expect, it } from "vitest";

import { montarConteudoApostila } from "@/data/apostila";
import { catalogoInicial } from "@/data/catalogo";

describe("Apostilas do catálogo", () => {
  it("monta capa, introdução, todas as aulas e revisão para todos os cursos", () => {
    const cursos = catalogoInicial();
    expect(cursos).toHaveLength(22);

    for (const curso of cursos) {
      expect(
        {
          introducao: curso.grade.some(
            (etapa) => etapa.tipo === "aula" && etapa.titulo.startsWith("Introdução:"),
          ),
          aulas: curso.grade.filter(
            (etapa) => etapa.tipo === "aula" && /^Aula \d+:/.test(etapa.titulo),
          ).length,
          revisao: curso.grade.some(
            (etapa) => etapa.tipo === "prova" && /revisão/i.test(etapa.titulo),
          ),
        },
        curso.id,
      ).toMatchObject({ introducao: true, revisao: true });
      expect(
        curso.grade.filter((etapa) => etapa.tipo === "aula" && /^Aula \d+:/.test(etapa.titulo))
          .length,
        curso.id,
      ).toBeGreaterThanOrEqual(14);

      const apostila = montarConteudoApostila(curso);
      expect(apostila, curso.id).not.toBeNull();
      if (!apostila) continue;

      expect(curso.imagem, curso.id).toMatch(/^\/capas\/.+\.(png|jpe?g)$/i);
      expect(apostila.aulas.length, curso.id).toBeGreaterThanOrEqual(14);
      expect(apostila.revisao.questoes, curso.id).toHaveLength(10);

      for (const aula of apostila.aulas) {
        expect(aula.conteudo, `${curso.id}: ${aula.titulo}`).toContain(
          "## Erros que todo iniciante comete",
        );
        expect(aula.conteudo, `${curso.id}: ${aula.titulo}`).toContain("## Exercícios práticos");
        expect(aula.conteudo.match(/^### \d+\./gm), `${curso.id}: ${aula.titulo}`).toHaveLength(5);
        const erros =
          aula.conteudo.split("## Erros que todo iniciante comete")[1]?.split("## Dicas")[0] ?? "";
        expect(erros.match(/^- \*\*/gm) ?? [], `${curso.id}: ${aula.titulo}`).toHaveLength(4);
        const exercicios = aula.conteudo.split("## Exercícios práticos")[1] ?? "";
        expect(exercicios.match(/^\d+\./gm) ?? [], `${curso.id}: ${aula.titulo}`).toHaveLength(4);
      }
    }

    const marmita = cursos.find((curso) => curso.id === "marmita-fit");
    expect(marmita && montarConteudoApostila(marmita)?.aulas.length).toBeGreaterThanOrEqual(14);
  });
});
