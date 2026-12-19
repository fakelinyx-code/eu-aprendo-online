import type { ReactNode } from "react";

/**
 * Mostra o texto de uma aula. Linhas simples viram parágrafos; o texto também aceita:
 * "## Título", "### Subtítulo", "- item", "1. passo", "> destaque" e **negrito**.
 */

function comNegrito(texto: string): ReactNode[] {
  return texto.split("**").map((parte, i) => (i % 2 === 1 ? <strong key={i}>{parte}</strong> : parte));
}

type Bloco =
  | { tipo: "h2"; texto: string }
  | { tipo: "h3"; texto: string }
  | { tipo: "p"; texto: string }
  | { tipo: "destaque"; texto: string }
  | { tipo: "ul"; itens: string[] }
  | { tipo: "ol"; itens: string[] };

interface ConteudoProps {
  texto: string;
  onOuvirTrecho?: (indice: number) => void;
  trechoAtivo?: number | null;
}

function emBlocos(conteudo: string): Bloco[] {
  const blocos: Bloco[] = [];
  for (const bruta of conteudo.split("\n")) {
    const linha = bruta.trim();
    if (!linha) continue;
    const ultimo = blocos.at(-1);
    const numerada = /^\d+\.\s+(.*)$/.exec(linha);
    if (linha.startsWith("### ")) blocos.push({ tipo: "h3", texto: linha.slice(4) });
    else if (linha.startsWith("## ")) blocos.push({ tipo: "h2", texto: linha.slice(3) });
    else if (linha.startsWith("> ")) blocos.push({ tipo: "destaque", texto: linha.slice(2) });
    else if (linha.startsWith("- ")) {
      if (ultimo?.tipo === "ul") ultimo.itens.push(linha.slice(2));
      else blocos.push({ tipo: "ul", itens: [linha.slice(2)] });
    } else if (numerada) {
      const item = numerada[1] ?? "";
      if (ultimo?.tipo === "ol") ultimo.itens.push(item);
      else blocos.push({ tipo: "ol", itens: [item] });
    } else blocos.push({ tipo: "p", texto: linha });
  }
  return blocos;
}

export function extrairTrechosDeLeitura(texto: string): string[] {
  return emBlocos(texto)
    .flatMap((bloco) => (bloco.tipo === "ul" || bloco.tipo === "ol" ? bloco.itens : [bloco.texto]))
    .map((trecho) => trecho.replace(/\*\*/g, "").trim())
    .filter(Boolean);
}

export function Conteudo({ texto, onOuvirTrecho, trechoAtivo = null }: ConteudoProps) {
  let proximoIndice = 0;

  function botaoOuvir(indice: number, trecho: string) {
    if (!onOuvirTrecho) return null;
    return (
      <button
        type="button"
        className="ml-2 inline-flex size-8 shrink-0 items-center justify-center rounded-full text-primary hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-label={`Ouvir a partir deste trecho: ${trecho.replace(/\*\*/g, "").slice(0, 100)}`}
        title="Ouvir a partir deste trecho"
        onClick={() => onOuvirTrecho(indice)}
      >
        <i className="fa-solid fa-volume-high" aria-hidden="true" />
      </button>
    );
  }

  return (
    <div className="space-y-4 leading-relaxed text-foreground/90">
      {emBlocos(texto).map((bloco, i) => {
        switch (bloco.tipo) {
          case "h2":
          case "h3":
          case "p":
          case "destaque": {
            const indice = proximoIndice++;
            const ativo = trechoAtivo === indice;
            const classeAtiva = ativo ? "rounded-lg bg-primary/10 ring-1 ring-primary/30" : "";
            const conteudoDoBloco =
              bloco.tipo === "h2" ? (
                <h3 className="pt-3 text-xl font-extrabold text-foreground">{comNegrito(bloco.texto)}</h3>
              ) : bloco.tipo === "h3" ? (
                <h4 className="pt-1 font-extrabold text-primary">{comNegrito(bloco.texto)}</h4>
              ) : bloco.tipo === "destaque" ? (
                <aside className="rounded-xl border-l-4 border-accent bg-accent/10 p-4 text-sm">
                  {comNegrito(bloco.texto)}
                </aside>
              ) : (
                <p>{comNegrito(bloco.texto)}</p>
              );
            return (
              <div key={i} className={`group flex items-start rounded-lg px-1 transition-colors ${classeAtiva}`}>
                <div className="min-w-0 flex-1">{conteudoDoBloco}</div>
                {botaoOuvir(indice, bloco.texto)}
              </div>
            );
          }
          case "ul":
          case "ol": {
            const Lista = bloco.tipo;
            return (
              <Lista key={i} className={bloco.tipo === "ul" ? "list-disc space-y-1.5 pl-6" : "list-decimal space-y-1.5 pl-6"}>
                {bloco.itens.map((item, j) => {
                  const indice = proximoIndice++;
                  const ativo = trechoAtivo === indice;
                  return (
                    <li
                      key={j}
                      className={`rounded-md px-1 transition-colors ${ativo ? "bg-primary/10 ring-1 ring-primary/30" : ""}`}
                    >
                      <div className="flex items-start">
                        <span className="min-w-0 flex-1">{comNegrito(item)}</span>
                        {botaoOuvir(indice, item)}
                      </div>
                    </li>
                  );
                })}
              </Lista>
            );
          }
        }
      })}
    </div>
  );
}
