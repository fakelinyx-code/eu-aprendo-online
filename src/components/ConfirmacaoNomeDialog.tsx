import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { usePortal } from "@/store/portal";

export function ConfirmacaoNomeDialog() {
  const {
    authUserId,
    nomeCertificado,
    nomeConfirmado,
    confirmarNomeCertificado,
    cancelarEdicaoNomeCertificado,
    edicaoNomeAberta,
  } = usePortal();
  const [nome, setNome] = useState(nomeCertificado);
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);
  const obrigatoria = !nomeConfirmado;
  const aberta = Boolean(authUserId && (obrigatoria || edicaoNomeAberta));

  useEffect(() => {
    if (aberta) {
      setNome(nomeCertificado);
      setErro("");
    }
  }, [aberta, nomeCertificado]);

  async function confirmar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (nome.trim().length < 3) {
      setErro("Informe seu nome completo.");
      return;
    }

    setSalvando(true);
    setErro("");
    try {
      await confirmarNomeCertificado(nome);
      toast.success(
        obrigatoria ? "Nome confirmado para o certificado." : "Nome do certificado atualizado.",
      );
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Não foi possível salvar seu nome.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Dialog
      open={aberta}
      onOpenChange={(open) => {
        if (!open && !obrigatoria) cancelarEdicaoNomeCertificado();
      }}
    >
      <DialogContent
        className={`nome-certificado-dialog sm:max-w-lg ${obrigatoria ? "[&>button]:hidden" : ""}`}
        aria-describedby="nome-certificado-descricao"
      >
        <DialogHeader>
          <DialogTitle className="text-2xl">
            Confirme seu nome completo para o certificado
          </DialogTitle>
          <DialogDescription id="nome-certificado-descricao">
            Este nome será usado nos certificados dos cursos concluídos.
          </DialogDescription>
        </DialogHeader>

        <p className="rounded-xl border border-accent/50 bg-accent/10 p-4 text-sm leading-relaxed">
          Digite seu nome completo exatamente como deseja que apareça assinado no seu certificado.
          Confira acentos e sobrenomes para evitar enganos.
        </p>

        <form className="space-y-4" onSubmit={(evento) => void confirmar(evento)} noValidate>
          <div className="space-y-2">
            <Label htmlFor="nome-certificado">Nome Completo</Label>
            <Input
              id="nome-certificado"
              autoComplete="name"
              maxLength={120}
              value={nome}
              onChange={(evento) => setNome(evento.target.value)}
              disabled={salvando}
              required
            />
          </div>

          <div
            className="rounded-xl border bg-white px-4 py-5 text-center"
            aria-live="polite"
            aria-label="Pré-visualização do nome no certificado"
          >
            <p className="text-xs font-semibold uppercase tracking-widest text-[#09244B]">
              Pré-visualização
            </p>
            <p className="font-certificado-assinatura mt-2 text-4xl text-[#9A8442]">
              {nome.trim() || "Seu nome aparecerá aqui"}
            </p>
          </div>

          {erro && (
            <p role="alert" className="text-sm font-medium text-destructive">
              {erro}
            </p>
          )}

          <DialogFooter className="gap-2">
            {!obrigatoria && (
              <Button
                type="button"
                variant="outline"
                onClick={cancelarEdicaoNomeCertificado}
                disabled={salvando}
              >
                Cancelar
              </Button>
            )}
            <Button type="submit" disabled={salvando}>
              <i className="fa-solid fa-check" aria-hidden="true" />
              {salvando ? "Salvando…" : "Confirmar Nome e Continuar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
