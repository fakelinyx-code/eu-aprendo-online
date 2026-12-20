export interface MatriculaPagamento {
  id: string;
  user_id: string;
  user_email: string;
  curso_id: string;
  status: string;
  valor: number | null;
  mp_payment_id: string | null;
  updated_at: string | null;
  nome_certificado?: string | null;
  cupom_codigo?: string | null;
  valor_pago?: number | null;
}

export function gerarCodigoRecibo(
  mpPaymentId: string | number,
  matriculaId: string | number,
): string {
  return `EAO-${mpPaymentId}-${String(matriculaId).slice(0, 4).toUpperCase()}`;
}
