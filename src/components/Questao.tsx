import type { Questao } from "@/data/types";
import { cn } from "@/lib/utils";

interface Props {
  nome: string;
  numero?: number;
  questao: Questao;
  resposta: number | undefined;
  corrigida: boolean;
  onResponder: (opcao: number) => void;
}

export function QuestaoCampo({ nome, numero, questao, resposta, corrigida, onResponder }: Props) {
  return (
    <fieldset className="space-y-3">
      <legend className="font-semibold leading-snug">
        {numero !== undefined ? `${numero}. ` : ""}
        {questao.pergunta}
      </legend>
      <div className="space-y-2">
        {questao.opcoes.map((opcao, i) => {
          const marcada = resposta === i;
          const certa = corrigida && i === questao.correta;
          const errada = corrigida && marcada && i !== questao.correta;
          return (
            <label
              key={i}
              className={cn(
                "flex cursor-pointer items-start gap-3 rounded-lg border bg-card px-3 py-2.5 text-sm transition-colors",
                !corrigida && "hover:border-primary-glow",
                marcada && !corrigida && "border-primary bg-secondary",
                certa && "border-success bg-success/10",
                errada && "border-destructive bg-destructive/10",
                corrigida && "cursor-default",
              )}
            >
              <input
                type="radio"
                name={nome}
                className="mt-0.5 size-4 shrink-0 accent-primary"
                checked={marcada}
                disabled={corrigida}
                onChange={() => onResponder(i)}
              />
              <span className="min-w-0 flex-1">{opcao}</span>
              {certa && <i className="fa-solid fa-circle-check mt-0.5 text-success" aria-label="Alternativa correta" />}
              {errada && <i className="fa-solid fa-circle-xmark mt-0.5 text-destructive" aria-label="Sua resposta, incorreta" />}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
