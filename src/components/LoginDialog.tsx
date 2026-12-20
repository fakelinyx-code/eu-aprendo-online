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
import { getSupabaseClient } from "@/lib/supabaseClient";
import { usePortal } from "@/store/portal";

function mensagemErro(error: unknown): string {
  return error instanceof Error ? error.message : "Não foi possível concluir a autenticação.";
}

export function LoginDialog() {
  const {
    aluno,
    authUserId,
    authEmail,
    authErro,
    nomeCertificado,
    loginAberto,
    fecharLogin,
    salvarAluno,
    sairDoAluno,
  } = usePortal();
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [codigo, setCodigo] = useState("");
  const [etapa, setEtapa] = useState<"email" | "codigo">("email");
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);

  useEffect(() => {
    if (!loginAberto) {
      setEtapa("email");
      setCodigo("");
      return;
    }
    if (etapa === "codigo") return;
    setNome(aluno?.nome ?? "");
    setEmail(authEmail ?? aluno?.email ?? "");
    setCodigo("");
    setErro("");
  }, [loginAberto, aluno, authEmail, etapa]);

  async function enviarCodigo(evento: FormEvent) {
    evento.preventDefault();
    const nomeLimpo = nome.trim();
    const emailLimpo = email.trim();
    if (nomeLimpo.length < 3) {
      setErro("Informe seu nome completo.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailLimpo)) {
      setErro("Informe um e-mail válido.");
      return;
    }

    setCarregando(true);
    setErro("");
    try {
      const { error } = await getSupabaseClient().auth.signInWithOtp({
        email: emailLimpo,
        options: {
          shouldCreateUser: true,
          data: { full_name: nomeLimpo },
        },
      });
      if (error) throw error;
      setEtapa("codigo");
      toast.success(`Enviamos um código de confirmação para ${emailLimpo}.`);
    } catch (error) {
      setErro(mensagemErro(error));
    } finally {
      setCarregando(false);
    }
  }

  async function confirmarCodigo(evento: FormEvent) {
    evento.preventDefault();
    const emailLimpo = email.trim();
    const token = codigo.replace(/\s/g, "");
    if (!/^\d{6}$/.test(token)) {
      setErro("Informe o código de 6 dígitos enviado por e-mail.");
      return;
    }

    setCarregando(true);
    setErro("");
    try {
      const { data, error } = await getSupabaseClient().auth.verifyOtp({
        email: emailLimpo,
        token,
        type: "email",
      });
      if (error) throw error;
      if (!data.user || !data.session)
        throw new Error("O Supabase não confirmou a sessão do aluno.");

      const metadata = data.user.user_metadata;
      const nomePerfil =
        metadata["nome_confirmado"] === true
          ? typeof metadata["nome_certificado"] === "string"
            ? metadata["nome_certificado"]
            : typeof metadata["full_name"] === "string"
              ? metadata["full_name"]
              : nome.trim()
          : nome.trim();
      salvarAluno(
        { nome: nomePerfil, email: data.user.email ?? emailLimpo },
        data.user.id,
        metadata["nome_confirmado"] === true,
        metadata["nome_travado"] === true,
      );
      toast.success(`Olá, ${nomePerfil.split(" ")[0] ?? nomePerfil}! E-mail confirmado.`);
      fecharLogin();
    } catch (error) {
      setErro(mensagemErro(error));
    } finally {
      setCarregando(false);
    }
  }

  async function sair() {
    setCarregando(true);
    setErro("");
    try {
      await sairDoAluno();
      fecharLogin();
      toast("Você saiu da sua conta.");
    } catch (error) {
      setErro(mensagemErro(error));
    } finally {
      setCarregando(false);
    }
  }

  return (
    <Dialog open={loginAberto} onOpenChange={(aberto) => !aberto && fecharLogin()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-2xl">
            {authUserId
              ? "Conta do aluno"
              : etapa === "codigo"
                ? "Confirme seu e-mail"
                : "Entrar ou cadastrar"}
          </DialogTitle>
          <DialogDescription>
            {authUserId
              ? "Sua conta está autenticada pelo Supabase."
              : etapa === "codigo"
                ? `Digite o código de 6 dígitos enviado para ${email}.`
                : "Enviaremos um código de confirmação para validar seu e-mail. Seu nome será usado nos certificados."}
          </DialogDescription>
        </DialogHeader>

        {authUserId ? (
          <div className="space-y-4">
            <p className="rounded-lg bg-secondary p-3 text-sm">
              {nomeCertificado || aluno?.nome || "Aluno"} · {authEmail ?? aluno?.email}
            </p>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={sair} disabled={carregando}>
                <i className="fa-solid fa-right-from-bracket" aria-hidden="true" /> Sair
              </Button>
            </DialogFooter>
          </div>
        ) : (
          <form
            onSubmit={etapa === "email" ? enviarCodigo : confirmarCodigo}
            className="space-y-4"
            noValidate
          >
            {etapa === "email" ? (
              <>
                <div className="space-y-2">
                  <Label htmlFor="aluno-nome">Nome completo</Label>
                  <Input
                    id="aluno-nome"
                    value={nome}
                    onChange={(event) => setNome(event.target.value)}
                    autoComplete="name"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="aluno-email">E-mail</Label>
                  <Input
                    id="aluno-email"
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    autoComplete="email"
                    required
                  />
                </div>
              </>
            ) : (
              <div className="space-y-2">
                <Label htmlFor="aluno-codigo">Código de confirmação</Label>
                <Input
                  id="aluno-codigo"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={codigo}
                  onChange={(event) => setCodigo(event.target.value.replace(/\D/g, "").slice(0, 6))}
                  required
                />
              </div>
            )}

            {(erro || authErro) && (
              <p role="alert" className="text-sm font-medium text-destructive">
                {erro || authErro}
              </p>
            )}

            <DialogFooter className="gap-2">
              {etapa === "codigo" && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setEtapa("email");
                    setErro("");
                  }}
                  disabled={carregando}
                >
                  Alterar e-mail
                </Button>
              )}
              <Button type="submit" disabled={carregando}>
                <i
                  className={etapa === "email" ? "fa-solid fa-envelope" : "fa-solid fa-check"}
                  aria-hidden="true"
                />
                {carregando
                  ? "Aguarde…"
                  : etapa === "email"
                    ? "Enviar código"
                    : "Confirmar e continuar"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
