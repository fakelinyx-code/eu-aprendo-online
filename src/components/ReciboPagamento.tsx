import { useState } from "react";

import { gerarCodigoRecibo, type MatriculaPagamento } from "@/data/recibo";
import { formatarPreco } from "@/data/regras";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export function ReciboPagamento({
  matricula,
  cursoTitulo,
}: {
  matricula: MatriculaPagamento;
  cursoTitulo: string;
}) {
  const [aberto, setAberto] = useState(false);
  const codigo =
    matricula.mp_payment_id === null
      ? "Indisponível"
      : gerarCodigoRecibo(matricula.mp_payment_id, matricula.id);
  const dataAprovacao = matricula.updated_at
    ? new Date(matricula.updated_at).toLocaleString("pt-BR")
    : "Indisponível";

  return (
    <Dialog open={aberto} onOpenChange={setAberto}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline">
          <i className="fa-solid fa-receipt" aria-hidden="true" /> Ver Recibo
        </Button>
      </DialogTrigger>
      <DialogContent className="recibo-dialog-content max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader className="no-print">
          <DialogTitle>Recibo de Pagamento</DialogTitle>
          <DialogDescription>Comprovante de pagamento do curso.</DialogDescription>
        </DialogHeader>
        <section className="recibo-impressao rounded-xl border bg-card p-6 sm:p-10">
          <header className="flex items-center gap-3 border-b pb-5">
            <img src="/favicon.svg" alt="" width="44" height="44" />
            <div>
              <p className="font-display text-xl font-extrabold">EuAprendoOnline</p>
              <p className="text-sm text-muted-foreground">Recibo de pagamento</p>
            </div>
          </header>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm text-muted-foreground">Código de Verificação</p>
              <p className="break-all font-mono text-lg font-bold">{codigo}</p>
            </div>
            <span className="rounded-full bg-success px-4 py-2 text-center text-sm font-extrabold text-success-foreground">
              PAGAMENTO APROVADO
            </span>
          </div>
          <dl className="mt-7 grid gap-5 sm:grid-cols-2">
            <div>
              <dt className="text-sm text-muted-foreground">Nome do Curso</dt>
              <dd className="mt-1 font-semibold">{cursoTitulo}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted-foreground">E-mail do Aluno</dt>
              <dd className="mt-1 break-all font-semibold">{matricula.user_email}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted-foreground">Valor Pago</dt>
              <dd className="mt-1 font-semibold">
                {matricula.valor === null ? "Indisponível" : formatarPreco(matricula.valor)}
              </dd>
            </div>
            <div>
              <dt className="text-sm text-muted-foreground">Data/Hora da aprovação</dt>
              <dd className="mt-1 font-semibold">{dataAprovacao}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-sm text-muted-foreground">ID da transação Mercado Pago</dt>
              <dd className="mt-1 break-all font-mono font-semibold">
                {matricula.mp_payment_id ?? "Indisponível"}
              </dd>
            </div>
          </dl>
          <p className="mt-8 border-t pt-5 text-sm text-muted-foreground">
            Guarde este recibo. O código de verificação identifica esta matrícula e este pagamento.
          </p>
        </section>
        <DialogFooter className="no-print">
          <Button type="button" onClick={() => window.print()}>
            <i className="fa-solid fa-print" aria-hidden="true" /> Imprimir / Salvar PDF
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
