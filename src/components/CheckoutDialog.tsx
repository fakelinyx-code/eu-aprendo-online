import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatarPreco } from "@/data/regras";
import type { Curso } from "@/data/types";

interface Props {
  curso: Curso | null;
  onFechar: () => void;
  onConfirmar: (curso: Curso) => Promise<void>;
}

function mensagemErro(error: unknown): string {
  return error instanceof Error ? error.message : "Não foi possível iniciar o pagamento.";
}

export function CheckoutDialog({ curso, onFechar, onConfirmar }: Props) {
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);

  if (!curso) return null;
  const cursoAtual = curso;
  const gratuito = cursoAtual.gratuito === true || cursoAtual.preco <= 0;

  async function iniciarCheckout() {
    setCarregando(true);
    setErro("");
    try {
      await onConfirmar(cursoAtual);
    } catch (error) {
      setErro(mensagemErro(error));
    } finally {
      setCarregando(false);
    }
  }

  return (
    <Dialog
      open
      onOpenChange={(aberto) => {
        if (!aberto && !carregando) {
          setErro("");
          onFechar();
        }
      }}
    >
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-2xl">Finalizar matrícula</DialogTitle>
          <DialogDescription>
            {gratuito
              ? "Este curso está gratuito. Confirme sua matrícula para liberar o acesso."
              : "Você será redirecionado ao Checkout Pro do Mercado Pago. O curso só será liberado após a confirmação do pagamento."}
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl bg-secondary p-4">
          <div className="min-w-0">
            <p className="truncate font-semibold">{cursoAtual.titulo}</p>
            <p className="text-sm text-muted-foreground">
              {cursoAtual.categoria} · {cursoAtual.cargaHoraria} horas
            </p>
          </div>
          <p className="font-display text-2xl font-semibold text-primary">
            {gratuito ? "Gratuito" : formatarPreco(cursoAtual.preco)}
          </p>
        </div>

        {erro && (
          <p role="alert" className="text-sm font-medium text-destructive">
            {erro}
          </p>
        )}

        <Button
          className="w-full"
          size="lg"
          onClick={() => void iniciarCheckout()}
          disabled={carregando}
        >
          <i className={gratuito ? "fa-solid fa-check" : "fa-solid fa-lock"} aria-hidden="true" />
          {carregando
            ? gratuito
              ? "Confirmando matrícula…"
              : "Conectando ao Mercado Pago…"
            : gratuito
              ? "Confirmar matrícula gratuita"
              : "Ir para pagamento seguro"}
        </Button>
      </DialogContent>
    </Dialog>
  );
}
