import { useState } from "react";

import { LeitorAudioAula } from "@/components/LeitorAudioAula";
import { QuestaoCampo } from "@/components/Questao";
import { Button } from "@/components/ui/button";
import { NOTA_MINIMA, aprovado, calcularNota, contarAcertos } from "@/data/regras";
import type { Aula, Prova } from "@/data/types";

function formatarNota(nota: number): string {
  return nota.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

interface AulaProps {
  aula: Aula;
  concluida: boolean;
  onConcluir: () => void;
}

export function AulaView({ aula, concluida, onConcluir }: AulaProps) {
  const [resposta, setResposta] = useState<number | undefined>(undefined);
  const [corrigida, setCorrigida] = useState(false);
  const exercicio = aula.exercicio;
  const acertou = exercicio ? resposta === exercicio.correta : false;
  const podeConcluir = !exercicio || corrigida;

  return (
    <div className="space-y-6">
      <LeitorAudioAula texto={aula.conteudo} />

      {exercicio && (
        <div className="space-y-4 rounded-2xl border bg-muted p-4 sm:p-5">
          <h3 className="text-lg font-semibold">
            <i className="fa-solid fa-pen-to-square mr-2 text-primary" aria-hidden="true" />
            Exercício de fixação
          </h3>
          <QuestaoCampo
            nome={`${aula.id}-exercicio`}
            questao={exercicio}
            resposta={resposta}
            corrigida={corrigida}
            onResponder={setResposta}
          />
          {corrigida && (
            <div
              role="status"
              className={
                acertou
                  ? "rounded-lg border border-success bg-success/10 p-3 text-sm"
                  : "rounded-lg border border-destructive bg-destructive/10 p-3 text-sm"
              }
            >
              <p className="font-bold">{acertou ? "Resposta correta!" : "Resposta incorreta."}</p>
              <p className="mt-1">{exercicio.explicacao}</p>
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            {!corrigida ? (
              <Button disabled={resposta === undefined} onClick={() => setCorrigida(true)}>
                <i className="fa-solid fa-spell-check" aria-hidden="true" /> Corrigir exercício
              </Button>
            ) : (
              <Button
                variant="outline"
                onClick={() => {
                  setCorrigida(false);
                  setResposta(undefined);
                }}
              >
                <i className="fa-solid fa-rotate-left" aria-hidden="true" /> Tentar de novo
              </Button>
            )}
          </div>
        </div>
      )}

      {concluida ? (
        <p className="font-semibold text-success">
          <i className="fa-solid fa-circle-check mr-2" aria-hidden="true" />
          Aula concluída
        </p>
      ) : (
        <div className="space-y-2">
          <Button size="lg" disabled={!podeConcluir} onClick={onConcluir}>
            <i className="fa-solid fa-check" aria-hidden="true" /> Marcar como concluída
          </Button>
          {!podeConcluir && (
            <p className="text-sm text-muted-foreground">Corrija o exercício para liberar a conclusão da aula.</p>
          )}
        </div>
      )}
    </div>
  );
}

interface ProvaProps {
  prova: Prova;
  melhorNota: number | undefined;
  onResultado: (nota: number) => void;
}

export function ProvaView({ prova, melhorNota, onResultado }: ProvaProps) {
  const [respostas, setRespostas] = useState<Record<number, number>>({});
  const [nota, setNota] = useState<number | undefined>(undefined);
  const corrigida = nota !== undefined;
  const respondidas = Object.keys(respostas).length;
  const total = prova.questoes.length;

  function enviar() {
    const resultado = calcularNota(contarAcertos(prova.questoes, respostas), total);
    setNota(resultado);
    onResultado(resultado);
  }

  return (
    <div className="space-y-6">
      <p className="text-muted-foreground">
        {total} questões objetivas. A nota vai de 0 a 10 e a aprovação exige nota igual ou maior que{" "}
        {formatarNota(NOTA_MINIMA)} (70%).
        {melhorNota !== undefined && (
          <span className="font-semibold text-foreground"> Sua melhor nota até agora: {formatarNota(melhorNota)}.</span>
        )}
      </p>

      <div className="space-y-6">
        {prova.questoes.map((questao, i) => (
          <QuestaoCampo
            key={i}
            nome={`${prova.id}-q${i}`}
            numero={i + 1}
            questao={questao}
            resposta={respostas[i]}
            corrigida={corrigida}
            onResponder={(opcao) => setRespostas((r) => ({ ...r, [i]: opcao }))}
          />
        ))}
      </div>

      {corrigida && (
        <div
          role="status"
          className={
            aprovado(nota)
              ? "rounded-2xl border border-success bg-success/10 p-4"
              : "rounded-2xl border border-destructive bg-destructive/10 p-4"
          }
        >
          <p className="font-display text-3xl font-semibold">Nota {formatarNota(nota)}</p>
          <p className="mt-1 font-semibold">
            {aprovado(nota)
              ? "Aprovado! Esta etapa foi marcada como concluída."
              : `Reprovado. Você precisa de pelo menos ${formatarNota(NOTA_MINIMA)} (70%). Revise as aulas e tente de novo.`}
          </p>
        </div>
      )}

      {!corrigida ? (
        <div className="space-y-2">
          <Button size="lg" disabled={respondidas < total} onClick={enviar}>
            <i className="fa-solid fa-paper-plane" aria-hidden="true" /> Enviar prova para correção
          </Button>
          <p className="text-sm text-muted-foreground">
            {respondidas} de {total} questões respondidas.
          </p>
        </div>
      ) : (
        <Button
          variant="outline"
          onClick={() => {
            setRespostas({});
            setNota(undefined);
          }}
        >
          <i className="fa-solid fa-rotate-left" aria-hidden="true" /> Refazer prova
        </Button>
      )}
    </div>
  );
}
