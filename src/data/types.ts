export interface Questao {
  pergunta: string;
  opcoes: string[];
  correta: number;
}

export interface Exercicio extends Questao {
  explicacao: string;
}

export interface Aula {
  id: string;
  tipo: "aula";
  /** Nome do módulo a que a etapa pertence; etapas seguidas com o mesmo módulo ficam agrupadas. */
  modulo?: string;
  titulo: string;
  conteudo: string;
  exercicio?: Exercicio;
}

export interface Prova {
  id: string;
  tipo: "prova";
  modulo?: string;
  titulo: string;
  questoes: Questao[];
}

export type Etapa = Aula | Prova;

export interface Curso {
  id: string;
  titulo: string;
  categoria: string;
  cargaHoraria: number;
  preco: number;
  gratuito?: boolean;
  descricao: string;
  imagem: string;
  /** Ícone (classes do Font Awesome) e cor de fundo da miniatura; sem eles, a miniatura usa a imagem. */
  icone?: string;
  cor?: string;
  /** Endereço do PDF com a apostila do curso, quando houver. */
  apostila?: string;
  /** Indica que o catálogo pode gerar uma apostila em PDF para o curso. */
  apostilaDisponivel?: boolean;
  grade: Etapa[];
}

export interface Matricula {
  matriculadoEm: string;
  concluidas: string[];
  notas: Record<string, number>;
  concluidoEm?: string;
}

export interface Aluno {
  nome: string;
  email: string;
}

export interface DadosPortal {
  cursos: Curso[];
  matriculas: Record<string, Matricula>;
  aluno: Aluno | null;
}
