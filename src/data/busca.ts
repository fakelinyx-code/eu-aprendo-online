import type { Curso } from "./types";

/** Filtros da vitrine guardados no endereço da página. */
export interface Busca {
  q?: string;
  categoria?: string;
  ordem?: "desc";
}

/** Monta os filtros da vitrine deixando de fora os que estão vazios. */
export function montarBusca(q: string | undefined, categoria: string | undefined, ordem: string | undefined): Busca {
  const busca: Busca = {};
  if (q?.trim()) busca.q = q.trim();
  if (categoria) busca.categoria = categoria;
  if (ordem === "desc") busca.ordem = "desc";
  return busca;
}

function semAcento(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

/** Cursos que combinam com o texto e a categoria, do menor para o maior preço (ou o contrário com ordem "desc"). */
export function filtrarCursos(cursos: Curso[], busca: Busca): Curso[] {
  const termo = semAcento(busca.q?.trim() ?? "");
  const sentido = busca.ordem === "desc" ? -1 : 1;
  return cursos
    .filter((curso) => {
      if (busca.categoria && curso.categoria !== busca.categoria) return false;
      if (!termo) return true;
      return semAcento(`${curso.titulo} ${curso.descricao} ${curso.categoria}`).includes(termo);
    })
    .sort((a, b) => sentido * (a.preco - b.preco));
}
