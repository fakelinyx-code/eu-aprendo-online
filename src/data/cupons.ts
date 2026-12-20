export interface CupomAplicado {
  codigo: string;
  desconto_percentual: number;
}

export interface CupomDesempenho extends CupomAplicado {
  vendedor_nome: string;
  comissao_percentual: number;
  ativo: boolean;
  created_at: string | null;
  vendas: number;
  total_faturado: number;
  comissao_a_pagar: number;
}

export interface NovoCupom {
  codigo: string;
  vendedor_nome: string;
  desconto_percentual: number;
  comissao_percentual: number;
}

export function normalizarCodigoCupom(codigo: string): string {
  return codigo.trim().toUpperCase();
}

export function codigoCupomValido(codigo: string): boolean {
  return /^[A-Z0-9]{3,32}$/.test(normalizarCodigoCupom(codigo));
}

export function calcularPrecoComDesconto(preco: number, descontoPercentual: number): number {
  return Number((preco * (1 - descontoPercentual / 100)).toFixed(2));
}
