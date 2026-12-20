export interface ConfiguracaoPrecoCurso {
  curso_id: string;
  preco: number;
  gratuito: boolean;
}

export interface ConfiguracaoPrecoAdmin extends ConfiguracaoPrecoCurso {
  titulo: string;
}

function isConfiguracaoPreco(value: unknown): value is ConfiguracaoPrecoCurso {
  if (typeof value !== "object" || value === null) return false;
  const config = value as Record<string, unknown>;
  return (
    typeof config["curso_id"] === "string" &&
    typeof config["preco"] === "number" &&
    Number.isFinite(config["preco"]) &&
    config["preco"] >= 0 &&
    typeof config["gratuito"] === "boolean"
  );
}

function isConfiguracaoPrecoAdmin(value: unknown): value is ConfiguracaoPrecoAdmin {
  if (typeof value !== "object" || value === null) return false;
  const config = value as Record<string, unknown>;
  return isConfiguracaoPreco(value) && typeof config["titulo"] === "string";
}

export function validarConfiguracoesPreco(value: unknown): ConfiguracaoPrecoCurso[] {
  if (!Array.isArray(value) || !value.every(isConfiguracaoPreco)) {
    throw new Error("Resposta inválida ao carregar os preços dos cursos.");
  }
  return value;
}

export function validarConfiguracoesPrecoAdmin(value: unknown): ConfiguracaoPrecoAdmin[] {
  if (!Array.isArray(value)) {
    throw new Error("Resposta inválida ao carregar os preços dos cursos.");
  }

  return value.map((item) => {
    if (!isConfiguracaoPrecoAdmin(item)) {
      throw new Error("Resposta inválida ao carregar os preços dos cursos.");
    }

    return {
      curso_id: item.curso_id,
      titulo: item.titulo,
      preco: item.preco,
      gratuito: item.gratuito,
    };
  });
}
