import { describe, expect, it } from "vitest";

import { opcoesDeVoz, VELOCIDADES } from "@/components/LeitorAudioAula";

function voz(name: string, lang: string): SpeechSynthesisVoice {
  return {
    default: false,
    lang,
    localService: true,
    name,
    voiceURI: name,
  };
}

describe("Leitor de áudio", () => {
  it("prioriza Google pt-BR e mantém as outras vozes portuguesas disponíveis", () => {
    const opcoes = opcoesDeVoz([
      voz("Microsoft Maria", "pt-BR"),
      voz("Google português do Brasil", "pt_BR"),
      voz("Microsoft Francisca", "pt-BR"),
      voz("Luciana", "pt-BR"),
      voz("English Voice", "en-US"),
    ]);

    expect(opcoes.map((opcao) => opcao.voz?.name)).toEqual([
      "Google português do Brasil",
      "Microsoft Francisca",
      "Luciana",
      "Microsoft Maria",
    ]);
  });

  it("usa a ordem de vozes femininas quando não há voz Google", () => {
    const opcoes = opcoesDeVoz([
      voz("Voz padrão", "pt-BR"),
      voz("Maria", "pt-BR"),
      voz("Luciana", "pt-BR"),
      voz("Microsoft Francisca", "pt-BR"),
    ]);

    expect(opcoes.map((opcao) => opcao.voz?.name)).toEqual([
      "Microsoft Francisca",
      "Luciana",
      "Maria",
      "Voz padrão",
    ]);
  });

  it("mapeia rótulos de velocidade aos valores de fala solicitados", () => {
    expect(VELOCIDADES).toEqual([
      { rotulo: "0.75x", rate: 1 },
      { rotulo: "1x", rate: 1.25 },
      { rotulo: "1.25x", rate: 1.5 },
      { rotulo: "1.5x", rate: 1.75 },
      { rotulo: "1.75x", rate: 2 },
      { rotulo: "2x", rate: 2.25 },
    ]);
  });
});
