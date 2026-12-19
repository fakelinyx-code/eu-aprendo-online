import { useEffect, useMemo, useRef, useState } from "react";

import { Conteudo, extrairTrechosDeLeitura } from "@/components/Conteudo";
import { Button } from "@/components/ui/button";

type EstadoLeitura = "parado" | "lendo" | "pausado" | "concluido";

interface OpcaoDeVoz {
  id: string;
  nome: string;
  voz: SpeechSynthesisVoice | null;
  tom: number;
}

export const VELOCIDADES = [
  { rotulo: "0.75x", rate: 1 },
  { rotulo: "1x", rate: 1.25 },
  { rotulo: "1.25x", rate: 1.5 },
  { rotulo: "1.5x", rate: 1.75 },
  { rotulo: "1.75x", rate: 2 },
  { rotulo: "2x", rate: 2.25 },
] as const;

function prioridadeDaVoz(voice: SpeechSynthesisVoice): number {
  const nome = voice.name.toLocaleLowerCase("pt-BR");
  const idioma = voice.lang.replace(/_/g, "-").toLowerCase();
  const googlePtBr =
    nome.includes("google português do brasil") ||
    (nome.includes("google") && (idioma === "pt-br" || /pt[-_]br/i.test(voice.name)));

  if (googlePtBr) return 0;
  if (nome.includes("microsoft francisca")) return 1;
  if (nome.includes("luciana")) return 2;
  if (nome.includes("maria")) return 3;
  return 4;
}

export function opcoesDeVoz(voices: SpeechSynthesisVoice[]): OpcaoDeVoz[] {
  const vozesPtBr = voices.filter(
    (voice) => voice.lang.replace(/_/g, "-").toLowerCase() === "pt-br",
  );
  const portugues = vozesPtBr.length
    ? vozesPtBr
    : voices.filter((voice) => voice.lang.toLowerCase().startsWith("pt"));
  const ordenadas = portugues
    .map((voice, indice) => ({ voice, indice }))
    .sort(
      (a, b) =>
        prioridadeDaVoz(a.voice) - prioridadeDaVoz(b.voice) || a.indice - b.indice,
    )
    .map(({ voice }) => voice);

  if (ordenadas.length === 0) {
    return [
      {
        id: "pt-br-padrao",
        nome: "Padrão do navegador — português (Brasil)",
        voz: null,
        tom: 1,
      },
    ];
  }

  return ordenadas.map((voice): OpcaoDeVoz => ({
    id: `pt-${voice.voiceURI || `${voice.name}-${voice.lang}`}`,
    nome: `${voice.name} (${voice.lang})`,
    voz: voice,
    tom: 1,
  }));
}

export function LeitorAudioAula({ texto }: { texto: string }) {
  const trechos = useMemo(() => extrairTrechosDeLeitura(texto), [texto]);
  const sintetizadorRef = useRef<SpeechSynthesis | null>(null);
  const versaoLeituraRef = useRef(0);
  const opcoesRef = useRef<OpcaoDeVoz[]>([]);
  const vozSelecionadaRef = useRef("");
  const velocidadeRef = useRef(1.25);
  const deslocamentoFalaRef = useRef(0);
  const [disponivel, setDisponivel] = useState(false);
  const [vozes, setVozes] = useState<OpcaoDeVoz[]>([]);
  const [vozSelecionada, setVozSelecionada] = useState("");
  const [velocidade, setVelocidade] = useState<(typeof VELOCIDADES)[number]["rotulo"]>("1x");
  const [estado, setEstado] = useState<EstadoLeitura>("parado");
  const [trechoAtual, setTrechoAtual] = useState<number | null>(null);
  const [erro, setErro] = useState("");

  opcoesRef.current = vozes;
  vozSelecionadaRef.current = vozSelecionada;
  velocidadeRef.current = VELOCIDADES.find((item) => item.rotulo === velocidade)?.rate ?? 1.25;

  useEffect(() => {
    if (
      typeof window === "undefined" ||
      !("speechSynthesis" in window) ||
      typeof SpeechSynthesisUtterance === "undefined"
    ) {
      setDisponivel(false);
      return;
    }

    const sintetizador = window.speechSynthesis;
    sintetizadorRef.current = sintetizador;
    setDisponivel(true);

    function atualizarVozes() {
      const opcoes = opcoesDeVoz(sintetizador.getVoices());
      setVozes(opcoes);
      setVozSelecionada((selecionada) =>
        opcoes.some((opcao) => opcao.id === selecionada) ? selecionada : opcoes[0]?.id ?? "",
      );
    }

    atualizarVozes();
    sintetizador.addEventListener("voiceschanged", atualizarVozes);

    return () => {
      versaoLeituraRef.current += 1;
      sintetizador.removeEventListener("voiceschanged", atualizarVozes);
      sintetizador.cancel();
      sintetizadorRef.current = null;
    };
  }, [texto]);

  function iniciarDe(indiceInicial: number, deslocamentoInicial = 0, manterPausado = false) {
    const sintetizador = sintetizadorRef.current;
    if (!disponivel || !sintetizador || trechos.length === 0) {
      setErro("A leitura em voz alta não está disponível neste navegador.");
      return;
    }
    const sintetizadorAtivo = sintetizador;

    const versao = ++versaoLeituraRef.current;
    sintetizadorAtivo.cancel();
    setErro("");
    setEstado(manterPausado ? "pausado" : "lendo");
    setTrechoAtual(indiceInicial);

    function falar(indice: number, deslocamento = 0) {
      if (versao !== versaoLeituraRef.current) return;
      if (indice >= trechos.length) {
        setEstado("concluido");
        setTrechoAtual(null);
        deslocamentoFalaRef.current = 0;
        return;
      }

      const textoCompleto = trechos[indice] ?? "";
      const inicio = Math.max(0, Math.min(deslocamento, textoCompleto.length));
      if (inicio >= textoCompleto.length) {
        falar(indice + 1);
        return;
      }

      const voz =
        opcoesRef.current.find((opcao) => opcao.id === vozSelecionadaRef.current) ??
        opcoesRef.current[0];
      const fala = new SpeechSynthesisUtterance(textoCompleto.slice(inicio));
      fala.lang = "pt-BR";
      fala.rate = velocidadeRef.current;
      fala.pitch = voz?.tom ?? 1;
      fala.voice = voz?.voz ?? null;
      deslocamentoFalaRef.current = inicio;
      fala.onstart = () => {
        if (versao !== versaoLeituraRef.current) return;
        deslocamentoFalaRef.current = inicio;
        if (manterPausado) sintetizadorAtivo.pause();
        setEstado(manterPausado ? "pausado" : "lendo");
        setTrechoAtual(indice);
      };
      fala.onboundary = (evento) => {
        if (versao !== versaoLeituraRef.current || evento.charLength <= 0) return;
        deslocamentoFalaRef.current = inicio + evento.charIndex + evento.charLength;
      };
      fala.onend = () => {
        if (versao === versaoLeituraRef.current) {
          deslocamentoFalaRef.current = 0;
          falar(indice + 1);
        }
      };
      fala.onerror = (evento) => {
        if (versao !== versaoLeituraRef.current || evento.error === "canceled" || evento.error === "interrupted") {
          return;
        }
        setEstado("parado");
        setTrechoAtual(null);
        setErro(`Não foi possível continuar a narração (${evento.error}). Tente iniciar novamente.`);
      };

      try {
        sintetizadorAtivo.speak(fala);
        if (manterPausado) sintetizadorAtivo.pause();
      } catch {
        if (versao !== versaoLeituraRef.current) return;
        setEstado("parado");
        setTrechoAtual(null);
        setErro("O navegador não conseguiu iniciar a narração. Tente novamente.");
      }
    }

    falar(indiceInicial, deslocamentoInicial);
  }

  function mudarVoz(id: string) {
    vozSelecionadaRef.current = id;
    setVozSelecionada(id);
    if ((estado === "lendo" || estado === "pausado") && trechoAtual !== null) {
      iniciarDe(trechoAtual, deslocamentoFalaRef.current, estado === "pausado");
    }
  }

  function mudarVelocidade(rotulo: string) {
    const opcao = VELOCIDADES.find((item) => item.rotulo === rotulo);
    if (!opcao) return;
    velocidadeRef.current = opcao.rate;
    setVelocidade(opcao.rotulo);
    if ((estado === "lendo" || estado === "pausado") && trechoAtual !== null) {
      iniciarDe(trechoAtual, deslocamentoFalaRef.current, estado === "pausado");
    }
  }

  function pausar() {
    if (estado !== "lendo") return;
    sintetizadorRef.current?.pause();
    setEstado("pausado");
  }

  function continuar() {
    if (estado !== "pausado") return;
    sintetizadorRef.current?.resume();
    setEstado("lendo");
  }

  function parar() {
    versaoLeituraRef.current += 1;
    sintetizadorRef.current?.cancel();
    deslocamentoFalaRef.current = 0;
    setEstado("parado");
    setTrechoAtual(null);
    setErro("");
  }

  return (
    <section className="space-y-5" aria-label="Leitor de áudio da aula">
      <div className="space-y-4 rounded-2xl border bg-muted/40 p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" onClick={() => iniciarDe(0)} disabled={!disponivel || trechos.length === 0}>
            <i className="fa-solid fa-volume-high" aria-hidden="true" /> Ouvir aula
          </Button>
          <Button type="button" variant="outline" onClick={pausar} disabled={estado !== "lendo"}>
            <i className="fa-solid fa-pause" aria-hidden="true" /> Pausar
          </Button>
          <Button type="button" variant="outline" onClick={continuar} disabled={estado !== "pausado"}>
            <i className="fa-solid fa-play" aria-hidden="true" /> Continuar
          </Button>
          <Button type="button" variant="outline" onClick={parar} disabled={estado === "parado" && trechoAtual === null}>
            <i className="fa-solid fa-stop" aria-hidden="true" /> Parar / Reiniciar
          </Button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1.5 text-sm font-medium">
            Voz em português
            <select
              className="h-10 rounded-md border border-input bg-background px-3 text-foreground"
              value={vozSelecionada}
              onChange={(event) => mudarVoz(event.target.value)}
              disabled={!disponivel}
            >
              {vozes.map((voz) => (
                <option key={voz.id} value={voz.id}>
                  {voz.nome}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            Velocidade
            <select
              className="h-10 rounded-md border border-input bg-background px-3 text-foreground"
              value={velocidade}
              onChange={(event) => mudarVelocidade(event.target.value)}
              disabled={!disponivel}
            >
              {VELOCIDADES.map(({ rotulo }) => (
                <option key={rotulo} value={rotulo}>
                  {rotulo}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p className="text-xs text-muted-foreground">
          Mudanças de voz ou velocidade durante a leitura reiniciam do ponto atual.
        </p>

        <p className="text-sm text-muted-foreground" role="status" aria-live="polite">
          {!disponivel
            ? "A narração não é compatível com este navegador."
            : estado === "lendo" && trechoAtual !== null
              ? `Lendo trecho ${trechoAtual + 1} de ${trechos.length}.`
              : estado === "pausado"
                ? "Narração pausada."
                : estado === "concluido"
                  ? "Leitura da aula concluída."
                  : "Escolha Ouvir aula ou use o alto-falante ao lado de um trecho para começar dali."}
        </p>
        {erro && (
          <p className="text-sm text-destructive" role="alert">
            {erro}
          </p>
        )}
      </div>

      <Conteudo
        texto={texto}
        {...(disponivel ? { onOuvirTrecho: iniciarDe } : {})}
        trechoAtivo={trechoAtual}
      />
    </section>
  );
}
