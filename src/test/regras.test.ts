import { describe, expect, it } from "vitest";

import { atualizarDados, VERSAO_DOS_DADOS, validarCurso, validarDados } from "@/data/backup";
import { catalogoInicial } from "@/data/catalogo";
import { aprovado, calcularNota, contarAcertos, modulosDoCurso, progressoDoCurso } from "@/data/regras";

describe("Notas das provas", () => {
  it("dá nota de 0 a 10 proporcional aos acertos", () => {
    expect(calcularNota(0, 10)).toBe(0);
    expect(calcularNota(7, 10)).toBe(7);
    expect(calcularNota(10, 10)).toBe(10);
  });

  it("aprova com nota 7,0 (70%) ou mais e reprova abaixo disso", () => {
    expect(aprovado(7)).toBe(true);
    expect(aprovado(10)).toBe(true);
    expect(aprovado(6.9)).toBe(false);
    expect(aprovado(calcularNota(6, 10))).toBe(false);
  });

  it("conta como acerto apenas a alternativa correta", () => {
    const questoes = [
      { pergunta: "a", opcoes: ["x", "y"], correta: 1 },
      { pergunta: "b", opcoes: ["x", "y"], correta: 0 },
    ];
    expect(contarAcertos(questoes, { 0: 1, 1: 1 })).toBe(1);
  });
});

describe("Catálogo inicial e padrão unificado de todos os 14 cursos", () => {
  const cursos = catalogoInicial();

  it("tem exatamente os 14 cursos pedidos", () => {
    expect(cursos.map((c) => c.titulo)).toEqual([
      "Curso de Excel do Zero",
      "Assistente Administrativo",
      "Atendimento ao Cliente e CRM",
      "Marketing Digital na Prática",
      "Recursos Humanos e Depto. Pessoal",
      "Logística e Controle de Estoque",
      "Gestão Financeira Empresarial",
      "Suporte Técnico e Redes",
      "Vendas Consultivas e Negociação",
      "Noções de Segurança do Trabalho",
      "Power BI para Negócios",
      "Recepção em Clínicas e Saúde",
      "Compras e Gestão de Fornecedores",
      "Empreendedorismo e MEI",
    ]);
  });

  it("tem introdução sem exercício, 14 aulas, prova de revisão no meio e prova final em todos os 14 cursos", () => {
    for (const curso of cursos) {
      expect(validarCurso(curso)).toBeNull();

      const modulos = modulosDoCurso(curso);
      expect(modulos.map((m) => m.etapas.length)).toEqual([1, 4, 3, 1, 4, 3, 1]);
      expect(modulos[0]?.nome).toBe("Introdução");
      expect(modulos[3]?.nome).toBe("Revisão do Curso");
      expect(modulos[6]?.nome).toBe("Avaliação");

      const intro = curso.grade[0]!;
      expect(intro.tipo).toBe("aula");
      expect(curso.grade[8]?.tipo).toBe("prova");
      expect(curso.grade[8]?.titulo).toBe("Prova de Revisão");
      expect(curso.grade[16]?.tipo).toBe("prova");
      expect(curso.grade[16]?.titulo).toBe("Prova Final");
      if (intro.tipo === "aula") expect(intro.exercicio).toBeUndefined();

      const aulas = curso.grade.filter((e) => e.titulo.startsWith("Aula "));
      expect(aulas).toHaveLength(14);
      for (const aula of aulas) {
        if (aula.tipo === "aula") expect(aula.exercicio).toBeDefined();
      }

      const provas = curso.grade.filter((e) => e.tipo === "prova");
      expect(provas).toHaveLength(2);
      for (const prova of provas) expect(prova.questoes).toHaveLength(10);
    }
  });

  it("calcula o progresso pelas etapas concluídas", () => {
    const curso = cursos[1]!;
    const quatroPrimeiras = curso.grade.slice(0, 4).map((e) => e.id);
    const matricula = { matriculadoEm: "2026-01-01", concluidas: quatroPrimeiras, notas: {} };
    expect(progressoDoCurso(curso, matricula)).toBe(Math.round((4 / 17) * 100));
    expect(progressoDoCurso(curso, undefined)).toBe(0);
  });
});

describe("Backup e migração", () => {
  it("aceita um backup completo e recusa um arquivo em outro formato", () => {
    const dados = { cursos: catalogoInicial(), matriculas: {}, aluno: { nome: "Ana", email: "ana@exemplo.com" } };
    expect(validarDados(JSON.parse(JSON.stringify(dados)))).toEqual(dados);
    expect(validarDados({ cursos: "nada" })).toBeNull();
  });

  it("vem com apostila em PDF no Curso de Excel do Zero e migra dados antigos", () => {
    const catalogo = catalogoInicial();
    const excel = catalogo.find((c) => c.id === "excel-do-zero")!;
    expect(excel.apostila).toMatch(/excel-do-zero-apostila\.pdf$/);

    const semApostila = catalogo.map(({ apostila: _apostila, ...curso }) => curso);
    const antigos = { cursos: semApostila, matriculas: {}, aluno: null };
    expect(atualizarDados(antigos, VERSAO_DOS_DADOS, catalogo)).toBe(antigos);

    const antigo = { ...excel, grade: excel.grade.slice(-1) };
    const dados = {
      cursos: [antigo],
      matriculas: {
        "excel-do-zero": { matriculadoEm: "2026-01-01", concluidas: ["etapa-antiga"], notas: {}, concluidoEm: "2026-02-01" },
      },
      aluno: null,
    };
    const novos = atualizarDados(dados, 2, catalogo);
    expect(novos.cursos[0]?.grade).toHaveLength(17);
    expect(novos.matriculas["excel-do-zero"]).toEqual({ matriculadoEm: "2026-01-01", concluidas: [], notas: {} });
  });

  it("substitui capas antigas persistidas pelas capas oficiais sem alterar cursos personalizados", () => {
    const catalogo = catalogoInicial();
    const oficial = catalogo[0]!;
    const personalizado = {
      ...oficial,
      id: "curso-personalizado",
      imagem: "https://exemplo.com/capa.jpg",
    };
    const dados = {
      cursos: [
        { ...oficial, imagem: "https://picsum.photos/seed/old-cover/640/400" },
        personalizado,
      ],
      matriculas: {},
      aluno: null,
    };

    const atualizados = atualizarDados(dados, VERSAO_DOS_DADOS, catalogo);

    expect(atualizados.cursos[0]?.imagem).toBe(oficial.imagem);
    expect(atualizados.cursos[1]?.imagem).toBe(personalizado.imagem);
  });
});
