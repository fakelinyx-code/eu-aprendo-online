import { QUESTOES_POR_PROVA } from "./regras";
import type { Aluno, Curso, DadosPortal, Etapa, Matricula, Questao } from "./types";

function ehObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

function textoOpcional(valor: unknown): boolean {
  return valor === undefined || typeof valor === "string";
}

function booleanoOpcional(valor: unknown): boolean {
  return valor === undefined || typeof valor === "boolean";
}

function ehQuestao(valor: unknown): valor is Questao {
  if (!ehObjeto(valor)) return false;
  const opcoes = valor["opcoes"];
  const correta = valor["correta"];
  return (
    typeof valor["pergunta"] === "string" &&
    Array.isArray(opcoes) &&
    opcoes.length >= 2 &&
    opcoes.every((o) => typeof o === "string") &&
    typeof correta === "number" &&
    Number.isInteger(correta) &&
    correta >= 0 &&
    correta < opcoes.length
  );
}

function ehEtapa(valor: unknown): valor is Etapa {
  if (!ehObjeto(valor)) return false;
  if (typeof valor["id"] !== "string" || typeof valor["titulo"] !== "string") return false;
  if (!textoOpcional(valor["modulo"])) return false;
  if (valor["tipo"] === "aula") {
    const exercicio = valor["exercicio"];
    const exercicioValido =
      exercicio === undefined ||
      (ehQuestao(exercicio) && typeof (exercicio as unknown as Record<string, unknown>)["explicacao"] === "string");
    return typeof valor["conteudo"] === "string" && exercicioValido;
  }
  if (valor["tipo"] === "prova") {
    const questoes = valor["questoes"];
    return Array.isArray(questoes) && questoes.length > 0 && questoes.every(ehQuestao);
  }
  return false;
}

function ehCurso(valor: unknown): valor is Curso {
  if (!ehObjeto(valor)) return false;
  const grade = valor["grade"];
  return (
    typeof valor["id"] === "string" &&
    typeof valor["titulo"] === "string" &&
    typeof valor["categoria"] === "string" &&
    typeof valor["cargaHoraria"] === "number" &&
    typeof valor["preco"] === "number" &&
    typeof valor["descricao"] === "string" &&
    typeof valor["imagem"] === "string" &&
    textoOpcional(valor["apostila"]) &&
    booleanoOpcional(valor["apostilaDisponivel"]) &&
    textoOpcional(valor["icone"]) &&
    textoOpcional(valor["cor"]) &&
    Array.isArray(grade) &&
    grade.every(ehEtapa)
  );
}

function ehMatricula(valor: unknown): valor is Matricula {
  if (!ehObjeto(valor)) return false;
  const concluidas = valor["concluidas"];
  const notas = valor["notas"];
  return (
    typeof valor["matriculadoEm"] === "string" &&
    Array.isArray(concluidas) &&
    concluidas.every((c) => typeof c === "string") &&
    ehObjeto(notas) &&
    Object.values(notas).every((n) => typeof n === "number")
  );
}

function ehAluno(valor: unknown): valor is Aluno {
  return ehObjeto(valor) && typeof valor["nome"] === "string" && typeof valor["email"] === "string";
}

/** Confere o formato de um backup (ou dos dados salvos) e devolve null quando é inválido. */
export function validarDados(valor: unknown): DadosPortal | null {
  if (!ehObjeto(valor)) return null;
  const cursos = valor["cursos"];
  const matriculas = valor["matriculas"];
  const aluno = valor["aluno"] ?? null;
  if (!Array.isArray(cursos) || !cursos.every(ehCurso)) return null;
  if (!ehObjeto(matriculas) || !Object.values(matriculas).every(ehMatricula)) return null;
  if (aluno !== null && !ehAluno(aluno)) return null;
  return { cursos, matriculas: matriculas as Record<string, Matricula>, aluno };
}

function erroDaQuestao(questao: Questao, onde: string): string | null {
  if (!questao.pergunta.trim()) return `Escreva a pergunta de ${onde}.`;
  if (questao.opcoes.some((o) => !o.trim())) return `Preencha todas as alternativas de ${onde}.`;
  if (questao.correta < 0 || questao.correta >= questao.opcoes.length) {
    return `Marque a alternativa correta de ${onde}.`;
  }
  return null;
}

/** Devolve a mensagem do primeiro problema encontrado no curso, ou null quando está tudo certo. */
export function validarCurso(curso: Curso): string | null {
  if (!curso.titulo.trim()) return "Informe o título do curso.";
  if (!curso.categoria.trim()) return "Informe a categoria do curso.";
  if (!curso.descricao.trim()) return "Escreva a descrição do curso.";
  if (!Number.isFinite(curso.cargaHoraria) || curso.cargaHoraria <= 0) return "A carga horária deve ser maior que zero.";
  if (!Number.isFinite(curso.preco) || curso.preco < 0) return "O preço não pode ser negativo.";
  if (!/^(https?:\/\/|\/)/.test(curso.imagem.trim())) {
    return "Informe um endereço de imagem válido (começando com http ou /).";
  }
  if (curso.apostila !== undefined && !/^(https?:\/\/|\/)/.test(curso.apostila)) {
    return "O endereço da apostila deve ser um link (começando com http).";
  }
  if (curso.grade.length === 0) return "Adicione pelo menos uma etapa à grade.";
  for (const [i, etapa] of curso.grade.entries()) {
    const nome = `etapa ${i + 1}`;
    if (!etapa.titulo.trim()) return `Informe o título da ${nome}.`;
    if (etapa.tipo === "aula") {
      if (!etapa.conteudo.trim()) return `Escreva o conteúdo da ${nome}.`;
      if (etapa.exercicio) {
        const erro = erroDaQuestao(etapa.exercicio, `exercício da ${nome}`);
        if (erro) return erro;
        if (!etapa.exercicio.explicacao.trim()) return `Escreva a explicação do exercício da ${nome}.`;
      }
    } else {
      if (etapa.questoes.length !== QUESTOES_POR_PROVA) {
        return `A prova da ${nome} precisa ter ${QUESTOES_POR_PROVA} questões.`;
      }
      for (const [j, questao] of etapa.questoes.entries()) {
        const erro = erroDaQuestao(questao, `questão ${j + 1} da ${nome}`);
        if (erro) return erro;
      }
    }
  }
  return null;
}

export const VERSAO_DOS_DADOS = 8;

/** Cursos do catálogo inicial cujo conteúdo foi atualizado em cada versão dos dados. */
const CURSOS_REESCRITOS_NA_V3 = ["excel-do-zero"];
const CURSOS_REESCRITOS_NA_V7 = [
  "excel-do-zero",
  "assistente-administrativo",
  "atendimento-crm",
  "marketing-digital",
  "rh-departamento-pessoal",
  "logistica-estoque",
  "gestao-financeira",
  "suporte-tecnico-redes",
  "vendas-negociacao",
  "seguranca-do-trabalho",
  "power-bi-negocios",
  "recepcao-clinicas",
  "compras-fornecedores",
  "empreendedorismo-mei",
];

/** Tira da matrícula o progresso em etapas que o curso não tem mais, e com ele a conclusão do curso. */
function semEtapasAntigas(matricula: Matricula, curso: Curso): Matricula {
  const ids = new Set(curso.grade.map((etapa) => etapa.id));
  const { concluidoEm: _concluidoEm, ...semConclusao } = matricula;
  return {
    ...semConclusao,
    concluidas: matricula.concluidas.filter((id) => ids.has(id)),
    notas: Object.fromEntries(Object.entries(matricula.notas).filter(([id]) => ids.has(id))),
  };
}

/**
 * Atualiza dados salvos e sincroniza sempre as capas oficiais do catálogo:
 * - antes da versão 2: os cursos recebem a apostila em PDF do catálogo inicial;
 * - antes da versão 3: recebem o ícone e a cor da miniatura, e o curso de Excel recebe as aulas da apostila;
 * - antes da versão 7: os 14 cursos passam a ter introdução sem exercício,
 *   14 aulas, prova de revisão no meio do curso e prova final.
 * - antes da versão 8: o catálogo marca todos os cursos com apostila gerada em PDF.
 */
export function atualizarDados(dados: DadosPortal, versao: unknown, catalogo: Curso[]): DadosPortal {
  const atual = typeof versao === "number" ? versao : 1;
  const capasDesatualizadas = dados.cursos.some((salvo) => {
    const inicial = catalogo.find((curso) => curso.id === salvo.id);
    return inicial !== undefined && salvo.imagem !== inicial.imagem;
  });
  const apostilasDesatualizadas = dados.cursos.some((salvo) => {
    const inicial = catalogo.find((curso) => curso.id === salvo.id);
    return inicial !== undefined && salvo.apostilaDisponivel !== inicial.apostilaDisponivel;
  });
  if (atual >= VERSAO_DOS_DADOS && !capasDesatualizadas && !apostilasDesatualizadas) return dados;

  const matriculas = { ...dados.matriculas };
  const cursos = dados.cursos.map((salvo) => {
    const inicial = catalogo.find((c) => c.id === salvo.id);
    if (!inicial) return salvo;
    const curso: Curso = { ...salvo, imagem: inicial.imagem };
    if (inicial.apostilaDisponivel === undefined) {
      delete curso.apostilaDisponivel;
    } else {
      curso.apostilaDisponivel = inicial.apostilaDisponivel;
    }
    const reescrito =
      (atual < 3 && CURSOS_REESCRITOS_NA_V3.includes(curso.id)) ||
      (atual < 7 && CURSOS_REESCRITOS_NA_V7.includes(curso.id));
    if ((atual < 2 || reescrito) && curso.apostila === undefined && inicial.apostila) curso.apostila = inicial.apostila;
    if (atual < 3) {
      if (curso.icone === undefined && inicial.icone) curso.icone = inicial.icone;
      if (curso.cor === undefined && inicial.cor) curso.cor = inicial.cor;
    }
    if (reescrito) {
      curso.grade = inicial.grade;
      const matricula = matriculas[curso.id];
      if (matricula) matriculas[curso.id] = semEtapasAntigas(matricula, curso);
    }
    return curso;
  });
  return { ...dados, cursos, matriculas };
}
