import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { validarCurso } from "@/data/backup";
import { QUESTOES_POR_PROVA } from "@/data/regras";
import type { Curso, Etapa, Questao } from "@/data/types";

function questaoVazia(): Questao {
  return { pergunta: "", opcoes: ["", "", "", ""], correta: 0 };
}

export function cursoVazio(): Curso {
  const id = `curso-${Date.now()}`;
  return {
    id,
    titulo: "",
    categoria: "",
    cargaHoraria: 20,
    preco: 49.9,
    descricao: "",
    imagem: `https://picsum.photos/seed/${id}/640/400`,
    grade: [],
  };
}

interface QuestaoProps {
  rotulo: string;
  nome: string;
  questao: Questao;
  onMudar: (questao: Questao) => void;
}

function QuestaoEditor({ rotulo, nome, questao, onMudar }: QuestaoProps) {
  return (
    <div className="space-y-2 rounded-lg border bg-background p-3">
      <Label htmlFor={`${nome}-pergunta`}>{rotulo}</Label>
      <Input
        id={`${nome}-pergunta`}
        placeholder="Pergunta"
        value={questao.pergunta}
        onChange={(e) => onMudar({ ...questao, pergunta: e.target.value })}
      />
      <p className="text-xs text-muted-foreground">Marque a alternativa correta.</p>
      {questao.opcoes.map((opcao, i) => (
        <div key={i} className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2">
          <input
            type="radio"
            name={`${nome}-correta`}
            className="size-4 accent-primary"
            aria-label={`Alternativa ${i + 1} é a correta`}
            checked={questao.correta === i}
            onChange={() => onMudar({ ...questao, correta: i })}
          />
          <Input
            aria-label={`${rotulo}, alternativa ${i + 1}`}
            placeholder={`Alternativa ${i + 1}`}
            value={opcao}
            onChange={(e) =>
              onMudar({ ...questao, opcoes: questao.opcoes.map((o, j) => (j === i ? e.target.value : o)) })
            }
          />
        </div>
      ))}
    </div>
  );
}

interface Props {
  inicial: Curso;
  novo: boolean;
  onSalvar: (curso: Curso) => void;
  onCancelar: () => void;
}

export function CursoEditor({ inicial, novo, onSalvar, onCancelar }: Props) {
  const [curso, setCurso] = useState<Curso>(inicial);
  const [erro, setErro] = useState("");

  function mudarEtapa(indice: number, etapa: Etapa) {
    setCurso((c) => ({ ...c, grade: c.grade.map((e, i) => (i === indice ? etapa : e)) }));
  }

  function adicionarEtapa(tipo: "aula" | "prova") {
    const id = `${curso.id}-etapa-${Date.now()}`;
    const etapa: Etapa =
      tipo === "aula"
        ? { id, tipo: "aula", titulo: "", conteudo: "", exercicio: { ...questaoVazia(), explicacao: "" } }
        : {
            id,
            tipo: "prova",
            titulo: "Prova",
            questoes: Array.from({ length: QUESTOES_POR_PROVA }, questaoVazia),
          };
    setCurso((c) => ({ ...c, grade: [...c.grade, etapa] }));
  }

  function moverEtapa(indice: number, passo: number) {
    setCurso((c) => {
      const destino = indice + passo;
      const grade = [...c.grade];
      const atual = grade[indice];
      const outra = grade[destino];
      if (!atual || !outra) return c;
      grade[indice] = outra;
      grade[destino] = atual;
      return { ...c, grade };
    });
  }

  function salvar() {
    const limpo: Curso = {
      ...curso,
      titulo: curso.titulo.trim(),
      categoria: curso.categoria.trim(),
      descricao: curso.descricao.trim(),
      imagem: curso.imagem.trim(),
    };
    limpo.grade = curso.grade.map((etapa) => {
      const { modulo, ...resto } = etapa;
      const nome = modulo?.trim();
      const base: Etapa = nome ? { ...resto, modulo: nome } : resto;
      if (base.tipo === "aula" && !base.exercicio) {
        const { exercicio: _exercicio, ...semExercicio } = base;
        return semExercicio;
      }
      return base;
    });
    const apostila = curso.apostila?.trim();
    if (apostila) limpo.apostila = apostila;
    else delete limpo.apostila;
    const problema = validarCurso(limpo);
    if (problema) {
      setErro(problema);
      return;
    }
    onSalvar(limpo);
  }

  return (
    <section className="space-y-6 rounded-2xl border bg-card p-4 shadow-soft sm:p-6">
      <h2 className="text-2xl font-semibold">{novo ? "Novo curso" : "Editar curso"}</h2>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="curso-titulo">Título</Label>
          <Input id="curso-titulo" value={curso.titulo} onChange={(e) => setCurso({ ...curso, titulo: e.target.value })} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="curso-categoria">Categoria</Label>
          <Input
            id="curso-categoria"
            value={curso.categoria}
            onChange={(e) => setCurso({ ...curso, categoria: e.target.value })}
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="curso-carga">Carga horária (h)</Label>
            <Input
              id="curso-carga"
              type="number"
              min={1}
              value={Number.isFinite(curso.cargaHoraria) ? curso.cargaHoraria : ""}
              onChange={(e) => setCurso({ ...curso, cargaHoraria: e.target.valueAsNumber })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="curso-preco">Preço (R$)</Label>
            <Input
              id="curso-preco"
              type="number"
              min={0}
              step="0.01"
              value={Number.isFinite(curso.preco) ? curso.preco : ""}
              onChange={(e) => setCurso({ ...curso, preco: e.target.valueAsNumber })}
            />
          </div>
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="curso-descricao">Descrição</Label>
          <Textarea
            id="curso-descricao"
            rows={3}
            value={curso.descricao}
            onChange={(e) => setCurso({ ...curso, descricao: e.target.value })}
          />
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="curso-imagem">Endereço da imagem</Label>
          <Input id="curso-imagem" value={curso.imagem} onChange={(e) => setCurso({ ...curso, imagem: e.target.value })} />
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="curso-apostila">Apostila em PDF (link, opcional)</Label>
          <Input
            id="curso-apostila"
            placeholder="https://..."
            value={curso.apostila ?? ""}
            onChange={(e) => setCurso({ ...curso, apostila: e.target.value })}
          />
          <p className="text-xs text-muted-foreground">
            Cole o endereço de um PDF publicado na internet. Os alunos matriculados veem o botão da apostila na sala de
            aula.
          </p>
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="text-xl font-semibold">Grade de etapas</h3>
        {curso.grade.length === 0 && (
          <p className="text-sm text-muted-foreground">Nenhuma etapa ainda. Adicione aulas e provas abaixo.</p>
        )}
        {curso.grade.map((etapa, i) => (
          <div key={etapa.id} className="space-y-3 rounded-xl border bg-muted p-3 sm:p-4">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
              <p className="truncate text-sm font-bold uppercase tracking-wide text-primary">
                Etapa {i + 1} · {etapa.tipo === "aula" ? "Aula" : "Prova"}
              </p>
              <div className="flex shrink-0 gap-1">
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label={`Subir etapa ${i + 1}`}
                  disabled={i === 0}
                  onClick={() => moverEtapa(i, -1)}
                >
                  <i className="fa-solid fa-arrow-up" aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label={`Descer etapa ${i + 1}`}
                  disabled={i === curso.grade.length - 1}
                  onClick={() => moverEtapa(i, 1)}
                >
                  <i className="fa-solid fa-arrow-down" aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label={`Remover etapa ${i + 1}`}
                  onClick={() => setCurso((c) => ({ ...c, grade: c.grade.filter((_, j) => j !== i) }))}
                >
                  <i className="fa-solid fa-trash text-destructive" aria-hidden="true" />
                </Button>
              </div>
            </div>
            <Input
              aria-label={`Módulo da etapa ${i + 1}`}
              placeholder="Módulo (opcional), por exemplo: Módulo 1 — Básico"
              value={etapa.modulo ?? ""}
              onChange={(e) => mudarEtapa(i, { ...etapa, modulo: e.target.value })}
            />
            <Input
              aria-label={`Título da etapa ${i + 1}`}
              placeholder="Título da etapa"
              value={etapa.titulo}
              onChange={(e) => mudarEtapa(i, { ...etapa, titulo: e.target.value })}
            />
            {etapa.tipo === "aula" ? (
              <>
                <Textarea
                  aria-label={`Conteúdo da etapa ${i + 1}`}
                  placeholder="Conteúdo da aula"
                  rows={4}
                  value={etapa.conteudo}
                  onChange={(e) => mudarEtapa(i, { ...etapa, conteudo: e.target.value })}
                />
                <p className="text-xs text-muted-foreground">
                  No conteúdo, comece a linha com ## para título, ### para subtítulo, - para lista, 1. para passos e
                  &gt; para destaque. Use **texto** para negrito.
                </p>
                {etapa.exercicio ? (
                  <>
                    <QuestaoEditor
                      rotulo="Exercício"
                      nome={`${etapa.id}-exercicio`}
                      questao={etapa.exercicio}
                      onMudar={(q) => mudarEtapa(i, { ...etapa, exercicio: { ...etapa.exercicio!, ...q } })}
                    />
                    <Textarea
                      aria-label={`Explicação do exercício da etapa ${i + 1}`}
                      placeholder="Explicação mostrada depois da correção"
                      rows={2}
                      value={etapa.exercicio.explicacao}
                      onChange={(e) =>
                        mudarEtapa(i, { ...etapa, exercicio: { ...etapa.exercicio!, explicacao: e.target.value } })
                      }
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        const { exercicio: _exercicio, ...semExercicio } = etapa;
                        mudarEtapa(i, semExercicio);
                      }}
                    >
                      <i className="fa-solid fa-xmark" aria-hidden="true" /> Remover exercício desta etapa
                    </Button>
                  </>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-dashed bg-background p-3 text-sm">
                    <span className="text-muted-foreground">Etapa sem exercício de fixação (ex.: introdução).</span>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        mudarEtapa(i, { ...etapa, exercicio: { ...questaoVazia(), explicacao: "" } })
                      }
                    >
                      <i className="fa-solid fa-plus" aria-hidden="true" /> Adicionar exercício
                    </Button>
                  </div>
                )}
              </>
            ) : (
              <div className="space-y-3">
                {etapa.questoes.map((questao, j) => (
                  <QuestaoEditor
                    key={j}
                    rotulo={`Questão ${j + 1}`}
                    nome={`${etapa.id}-q${j}`}
                    questao={questao}
                    onMudar={(q) =>
                      mudarEtapa(i, { ...etapa, questoes: etapa.questoes.map((antiga, k) => (k === j ? q : antiga)) })
                    }
                  />
                ))}
              </div>
            )}
          </div>
        ))}
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={() => adicionarEtapa("aula")}>
            <i className="fa-solid fa-plus" aria-hidden="true" /> Adicionar aula
          </Button>
          <Button type="button" variant="outline" onClick={() => adicionarEtapa("prova")}>
            <i className="fa-solid fa-plus" aria-hidden="true" /> Adicionar prova (10 questões)
          </Button>
        </div>
      </div>

      {erro && (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive">
          {erro}
        </p>
      )}
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onCancelar}>
          Cancelar
        </Button>
        <Button type="button" onClick={salvar}>
          <i className="fa-solid fa-floppy-disk" aria-hidden="true" /> Salvar curso
        </Button>
      </div>
    </section>
  );
}
