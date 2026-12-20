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

export function ConfirmacaoFinalNomeDialog({ cursoId }: { cursoId: string }) {
  const { authUserId, nomeCertificado, nomeConfirmado, nomeTravado, travarNomeCertificado } =
    usePortal();
  const [nome, setNome] = useState(nomeCertificado);
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);
  const aberta = Boolean(authUserId && nomeConfirmado && !nomeTravado);

  useEffect(() => {
    if (aberta) {
      setNome(nomeCertificado);
      setErro("");
    }
  }, [aberta, nomeCertificado]);

  async function confirmar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const nomeLimpo = nome.trim().replace(/\s+/g, " ");
    if (nomeLimpo.length < 3) {
      setErro("Informe seu nome completo.");
      return;
    }

    setSalvando(true);
    setErro("");
    try {
      await travarNomeCertificado(cursoId, nomeLimpo);
      toast.success("Nome confirmado e travado para seus certificados.");
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Não foi possível travar seu nome.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Dialog open={aberta}>
      <DialogContent
        className="nome-certificado-dialog sm:max-w-lg [&>button]:hidden"
        aria-describedby="nome-certificado-final-descricao"
      >
        <DialogHeader>
          <DialogTitle className="text-2xl">Revisão final do nome do certificado</DialogTitle>
          <DialogDescription id="nome-certificado-final-descricao">
            Antes de emitir seu primeiro certificado, revise cuidadosamente seu nome completo.
          </DialogDescription>
        </DialogHeader>

        <p className="rounded-xl border border-accent/50 bg-accent/10 p-4 text-sm leading-relaxed">
          Revisão final antes de emitir: confira se o seu nome completo está perfeitamente escrito.
          Após confirmar esta etapa, o nome ficará travado definitivamente nos seus certificados e
          só poderá ser alterado pelo suporte.
        </p>

        <form className="space-y-4" onSubmit={(evento) => void confirmar(evento)} noValidate>
          <div className="space-y-2">
            <Label htmlFor="nome-certificado-final">Nome Completo</Label>
            <Input
              id="nome-certificado-final"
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
            <Button type="submit" disabled={salvando}>
              <i className="fa-solid fa-lock" aria-hidden="true" />
              {salvando ? "Travando nome…" : "Confirmar e Travar Nome Definitivamente"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
