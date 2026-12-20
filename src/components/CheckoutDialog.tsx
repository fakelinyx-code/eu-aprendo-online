import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatarPreco } from "@/data/regras";
import { calcularPrecoComDesconto, type CupomAplicado } from "@/data/cupons";
import type { Curso } from "@/data/types";

interface Props {
  curso: Curso | null;
  onFechar: () => void;
  onConfirmar: (curso: Curso, cupomCodigo?: string) => Promise<void>;
  validarCupom: (codigo: string) => Promise<CupomAplicado>;
}

function mensagemErro(error: unknown): string {
  return error instanceof Error ? error.message : "Não foi possível iniciar o pagamento.";
}

export function CheckoutDialog({ curso, onFechar, onConfirmar, validarCupom }: Props) {
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [codigoCupom, setCodigoCupom] = useState("");
  const [cupom, setCupom] = useState<CupomAplicado | null>(null);
  const [validandoCupom, setValidandoCupom] = useState(false);

  useEffect(() => {
    setErro("");
    setCodigoCupom("");
    setCupom(null);
  }, [curso?.id]);

  if (!curso) return null;
  const cursoAtual = curso;
  const gratuito = cursoAtual.gratuito === true || cursoAtual.preco <= 0;
  const precoFinal = cupom
    ? calcularPrecoComDesconto(cursoAtual.preco, cupom.desconto_percentual)
    : cursoAtual.preco;

  async function iniciarCheckout() {
    setCarregando(true);
    setErro("");
    try {
      await onConfirmar(cursoAtual, cupom?.codigo);
    } catch (error) {
      setErro(mensagemErro(error));
    } finally {
      setCarregando(false);
    }
  }

  async function aplicarCupom() {
    const codigo = codigoCupom.trim().toUpperCase();
    if (!codigo) {
      setErro("Informe um código promocional.");
      return;
    }

    setValidandoCupom(true);
    setErro("");
    try {
      const cupomValidado = await validarCupom(codigo);
      setCupom(cupomValidado);
      setCodigoCupom(cupomValidado.codigo);
    } catch (error) {
      setCupom(null);
      setErro(mensagemErro(error));
    } finally {
      setValidandoCupom(false);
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
          <div className="text-right">
            {cupom && (
              <p className="text-sm text-muted-foreground line-through">
                {formatarPreco(cursoAtual.preco)}
              </p>
            )}
            <p className="font-display text-2xl font-semibold text-primary">
              {gratuito ? "Gratuito" : formatarPreco(precoFinal)}
            </p>
          </div>
        </div>

        {!gratuito && (
          <div className="space-y-2">
            <label htmlFor="checkout-cupom" className="text-sm font-medium">
              Possui código promocional?
            </label>
            <div className="flex gap-2">
              <input
                id="checkout-cupom"
                className="h-10 min-w-0 flex-1 rounded-md border border-input bg-background px-3 text-sm uppercase"
                value={codigoCupom}
                onChange={(evento) => {
                  setCodigoCupom(evento.target.value.toUpperCase());
                  setCupom(null);
                  setErro("");
                }}
                maxLength={32}
                autoComplete="off"
                disabled={carregando || validandoCupom}
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => void aplicarCupom()}
                disabled={carregando || validandoCupom}
              >
                {validandoCupom ? "Validando…" : "Aplicar"}
              </Button>
            </div>
            {cupom && (
              <p className="text-sm font-medium text-green-700">
                Cupom {cupom.codigo} aplicado: {cupom.desconto_percentual}% de desconto
              </p>
            )}
          </div>
        )}

        {erro && (
          <p role="alert" className="text-sm font-medium text-destructive">
            {erro}
          </p>
        )}

        <Button
          className="w-full"
          size="lg"
          onClick={() => void iniciarCheckout()}
          disabled={carregando || validandoCupom}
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
