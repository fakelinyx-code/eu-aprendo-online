import { describe, expect, it } from "vitest";

import { montarConteudoApostila } from "@/data/apostila";
import { atualizarDados, VERSAO_DOS_DADOS } from "@/data/backup";
import { catalogoInicial } from "@/data/catalogo";
import { gerarApostilaPdf } from "@/data/gerarApostilaPdf";

describe("Apostilas do catálogo", () => {
  it("monta capa, introdução, todas as aulas e revisão para todos os cursos", () => {
    const cursos = catalogoInicial();
    expect(cursos).toHaveLength(22);

    for (const curso of cursos) {
      expect(curso.apostilaDisponivel, curso.id).toBe(true);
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

  it("gera o PDF institucional e reserva o gabarito para a versão administrativa", () => {
    const curso = catalogoInicial().find((item) => item.id === "excel-do-zero");
    if (!curso) throw new Error("Curso de teste ausente do catálogo.");

    const aluno = { nome: "Ana da Silva", email: "ana@example.com" };
    const documentoAluno = gerarApostilaPdf(curso, { aluno });
    const bufferAluno = documentoAluno.output("arraybuffer");
    const documentoAdmin = gerarApostilaPdf(curso, { aluno, incluirGabarito: true });

    expect(bufferAluno.byteLength).toBeGreaterThan(1024);
    expect(documentoAluno.getNumberOfPages()).toBeGreaterThanOrEqual(curso.grade.length + 1);
    expect(documentoAdmin.getNumberOfPages()).toBeGreaterThan(documentoAluno.getNumberOfPages());
  });

  it("migra a flag de apostila para cursos já salvos no navegador", () => {
    const catalogo = catalogoInicial();
    const cursosAntigos = catalogo.map(({ apostilaDisponivel: _flag, ...curso }) => curso);
    const dados = { cursos: cursosAntigos, matriculas: {}, aluno: null };

    const migrados = atualizarDados(dados, VERSAO_DOS_DADOS - 1, catalogo);

    expect(migrados.cursos.every((curso) => curso.apostilaDisponivel === true)).toBe(true);
  });
});
