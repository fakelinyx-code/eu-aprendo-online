import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { toast } from "sonner";

import { CursoEditor, cursoVazio } from "@/components/CursoEditor";
import { ReciboPagamento } from "@/components/ReciboPagamento";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { emailEhAdmin } from "@/data/adminAuth";
import {
  codigoCupomValido,
  normalizarCodigoCupom,
  type CupomDesempenho,
  type NovoCupom,
} from "@/data/cupons";
import type { ConfiguracaoPrecoAdmin } from "@/data/cursoConfig";
import { deliverFile } from "@/data/download";
import { gerarCodigoRecibo } from "@/data/recibo";
import { formatarPreco } from "@/data/regras";
import type { MatriculaPagamento } from "@/data/recibo";
import type { Curso } from "@/data/types";
import { usePortal } from "@/store/portal";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Painel Admin — EuAprendoOnline" },
      {
        name: "description",
        content: "Cadastre, edite e exclua cursos e faça o backup do portal.",
      },
      { property: "og:title", content: "Painel Admin — EuAprendoOnline" },
      {
        property: "og:description",
        content: "Cadastre, edite e exclua cursos e faça o backup do portal.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: PainelAdmin,
});

interface Confirmacao {
  titulo: string;
  texto: string;
  botao: string;
  acao: () => void;
}

interface EdicaoPrecoCurso extends ConfiguracaoPrecoAdmin {
  precoTexto: string;
}

function PainelAdmin() {
  const {
    cursos,
    pronto,
    authEmail,
    authUserId,
    salvarCurso,
    excluirCurso,
    restaurarCatalogo,
    exportarBackup,
    importarBackup,
    buscarMatriculas,
    listarMatriculasRecentes,
    liberarAcesso,
    revogarAcesso,
    listarConfiguracoesPreco,
    salvarConfiguracaoPreco,
    corrigirNomeCertificadoAluno,
    listarCupons,
    criarCupom,
    definirCupomAtivo,
    excluirCupom,
  } = usePortal();
  const navegar = useNavigate();
  const autorizado = Boolean(authUserId && emailEhAdmin(authEmail));
  const [edicao, setEdicao] = useState<{ curso: Curso; novo: boolean } | null>(null);
  const [confirmacao, setConfirmacao] = useState<Confirmacao | null>(null);
  const [termoMatricula, setTermoMatricula] = useState("");
  const [resultadosMatriculas, setResultadosMatriculas] = useState<MatriculaPagamento[] | null>(
    null,
  );
  const [buscandoMatriculas, setBuscandoMatriculas] = useState(false);
  const [precosCursos, setPrecosCursos] = useState<EdicaoPrecoCurso[] | null>(null);
  const [carregandoPrecos, setCarregandoPrecos] = useState(false);
  const [salvandoPreco, setSalvandoPreco] = useState<string | null>(null);
  const [emailLiberacao, setEmailLiberacao] = useState("");
  const [cursoLiberacao, setCursoLiberacao] = useState("");
  const [liberandoAcesso, setLiberandoAcesso] = useState(false);
  const [emailCorrecaoNome, setEmailCorrecaoNome] = useState("");
  const [novoNomeCertificado, setNovoNomeCertificado] = useState("");
  const [salvandoNomeCertificado, setSalvandoNomeCertificado] = useState(false);
  const [matriculasRecentes, setMatriculasRecentes] = useState<MatriculaPagamento[] | null>(null);
  const [carregandoRecentes, setCarregandoRecentes] = useState(false);
  const [cupons, setCupons] = useState<CupomDesempenho[] | null>(null);
  const [carregandoCupons, setCarregandoCupons] = useState(false);
  const [salvandoCupom, setSalvandoCupom] = useState(false);
  const [acaoCupom, setAcaoCupom] = useState<string | null>(null);
  const [codigoNovoCupom, setCodigoNovoCupom] = useState("");
  const [vendedorNovoCupom, setVendedorNovoCupom] = useState("");
  const [descontoNovoCupom, setDescontoNovoCupom] = useState("10");
  const [comissaoNovoCupom, setComissaoNovoCupom] = useState("30");
  const arquivo = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (pronto && !autorizado) {
      void navegar({ to: "/", replace: true });
    }
  }, [autorizado, navegar, pronto]);

  useEffect(() => {
    if (!pronto || !autorizado) return;
    let ativo = true;
    setCarregandoPrecos(true);
    void listarConfiguracoesPreco()
      .then((cursosConfig) => {
        if (ativo) {
          setPrecosCursos(
            cursosConfig.map((curso) => ({ ...curso, precoTexto: String(curso.preco) })),
          );
        }
      })
      .catch((error: unknown) => {
        if (ativo) {
          const mensagem = error instanceof Error ? error.message : "Erro desconhecido.";
          toast.error(`Não foi possível carregar os preços: ${mensagem}`);
        }
      })
      .finally(() => {
        if (ativo) setCarregandoPrecos(false);
      });

    return () => {
      ativo = false;
    };
  }, [autorizado, listarConfiguracoesPreco, pronto]);

  useEffect(() => {
    if (!pronto || !autorizado) return;
    let ativo = true;
    setCarregandoRecentes(true);
    void listarMatriculasRecentes()
      .then((matriculas) => {
        if (ativo) setMatriculasRecentes(matriculas);
      })
      .catch((error: unknown) => {
        if (ativo) {
          const mensagem = error instanceof Error ? error.message : "Erro desconhecido.";
          toast.error(`Não foi possível carregar as matrículas recentes: ${mensagem}`);
        }
      })
      .finally(() => {
        if (ativo) setCarregandoRecentes(false);
      });

    return () => {
      ativo = false;
    };
  }, [autorizado, listarMatriculasRecentes, pronto]);

  useEffect(() => {
    if (!pronto || !autorizado) return;
    let ativo = true;
    setCarregandoCupons(true);
    void listarCupons()
      .then((lista) => {
        if (ativo) setCupons(lista);
      })
      .catch((error: unknown) => {
        if (ativo) {
          const mensagem = error instanceof Error ? error.message : "Erro desconhecido.";
          toast.error(`Não foi possível carregar os códigos promocionais: ${mensagem}`);
          setCupons(null);
        }
      })
      .finally(() => {
        if (ativo) setCarregandoCupons(false);
      });

    return () => {
      ativo = false;
    };
  }, [autorizado, listarCupons, pronto]);

  function exportar() {
    const blob = new Blob([exportarBackup()], { type: "application/json" });
    const dia = new Date().toISOString().slice(0, 10);
    void deliverFile(blob, `euaprendoonline-backup-${dia}.json`);
  }

  async function importar(evento: ChangeEvent<HTMLInputElement>) {
    const escolhido = evento.target.files?.[0];
    evento.target.value = "";
    if (!escolhido) return;
    const texto = await escolhido.text();
    if (importarBackup(texto))
      toast.success("Backup importado: cursos, matrículas e dados do aluno foram restaurados.");
    else toast.error("Este arquivo não é um backup válido do portal.");
  }

  async function consultarMatriculas(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (!termoMatricula.trim()) {
      toast.error("Informe um código de recibo, ID de pagamento ou e-mail.");
      return;
    }

    setBuscandoMatriculas(true);
    setResultadosMatriculas(null);
    try {
      setResultadosMatriculas(await buscarMatriculas(termoMatricula));
    } catch (error) {
      const mensagem = error instanceof Error ? error.message : "Erro desconhecido.";
      toast.error(`Não foi possível consultar as matrículas: ${mensagem}`);
    } finally {
      setBuscandoMatriculas(false);
    }
  }

  async function salvarPrecoCurso(curso: EdicaoPrecoCurso) {
    const preco = Number(curso.precoTexto);
    if (!Number.isFinite(preco) || preco < 0) {
      toast.error("Informe um preço válido, igual ou maior que zero.");
      return;
    }

    setSalvandoPreco(curso.curso_id);
    try {
      const atualizado = await salvarConfiguracaoPreco(curso.curso_id, preco, curso.gratuito);
      setPrecosCursos(
        (atuais) =>
          atuais?.map((item) =>
            item.curso_id === atualizado.curso_id
              ? {
                  ...item,
                  preco: atualizado.preco,
                  precoTexto: String(atualizado.preco),
                  gratuito: atualizado.gratuito,
                }
              : item,
          ) ?? null,
      );
      toast.success(`Preço de "${curso.titulo}" salvo.`);
    } catch (error) {
      const mensagem = error instanceof Error ? error.message : "Erro desconhecido.";
      toast.error(`Não foi possível salvar o preço: ${mensagem}`);
    } finally {
      setSalvandoPreco(null);
    }
  }

  async function submeterLiberacao(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const email = emailLiberacao.trim().toLowerCase();
    if (!email || !cursoLiberacao) {
      toast.error("Informe o e-mail e selecione um curso.");
      return;
    }

    setLiberandoAcesso(true);
    try {
      const quantidade = await liberarAcesso(email, cursoLiberacao);
      toast.success(
        quantidade === 1
          ? `Acesso liberado para ${email}.`
          : `Acesso liberado para ${email} em ${quantidade} cursos.`,
      );
      setEmailLiberacao("");
      setCursoLiberacao("");
      setMatriculasRecentes(await listarMatriculasRecentes());
    } catch (error) {
      const mensagem = error instanceof Error ? error.message : "Erro desconhecido.";
      toast.error(`Não foi possível liberar o acesso: ${mensagem}`);
    } finally {
      setLiberandoAcesso(false);
    }
  }

  async function submeterCorrecaoNome(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const email = emailCorrecaoNome.trim().toLowerCase();
    const nome = novoNomeCertificado.trim().replace(/\s+/g, " ");
    if (!email || nome.length < 3) {
      toast.error("Informe um e-mail válido e o nome completo.");
      return;
    }

    setSalvandoNomeCertificado(true);
    try {
      await corrigirNomeCertificadoAluno(email, nome);
      setEmailCorrecaoNome("");
      setNovoNomeCertificado("");
      toast.success(`Nome do certificado atualizado para ${email}.`);
    } catch (error) {
      const mensagem = error instanceof Error ? error.message : "Erro desconhecido.";
      toast.error(`Não foi possível atualizar o nome: ${mensagem}`);
    } finally {
      setSalvandoNomeCertificado(false);
    }
  }

  async function submeterNovoCupom(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const codigo = normalizarCodigoCupom(codigoNovoCupom);
    const vendedorNome = vendedorNovoCupom.trim().replace(/\s+/g, " ");
    const desconto = Number(descontoNovoCupom);
    const comissao = Number(comissaoNovoCupom);
    if (!codigoCupomValido(codigo)) {
      toast.error("O código deve conter de 3 a 32 letras ou números.");
      return;
    }
    if (
      vendedorNome.length < 2 ||
      !Number.isFinite(desconto) ||
      desconto < 0 ||
      desconto > 95 ||
      !Number.isFinite(comissao) ||
      comissao < 0 ||
      comissao > 100
    ) {
      toast.error("Informe o vendedor, desconto de 0 a 95% e comissão de 0 a 100%.");
      return;
    }

    const novoCupom: NovoCupom = {
      codigo,
      vendedor_nome: vendedorNome,
      desconto_percentual: desconto,
      comissao_percentual: comissao,
    };
    setSalvandoCupom(true);
    try {
      await criarCupom(novoCupom);
      setCupons(await listarCupons());
      setCodigoNovoCupom("");
      setVendedorNovoCupom("");
      toast.success(`Código ${codigo} criado.`);
    } catch (error) {
      const mensagem = error instanceof Error ? error.message : "Erro desconhecido.";
      toast.error(`Não foi possível criar o código promocional: ${mensagem}`);
    } finally {
      setSalvandoCupom(false);
    }
  }

  async function alternarCupom(cupom: CupomDesempenho) {
    setAcaoCupom(cupom.codigo);
    try {
      await definirCupomAtivo(cupom.codigo, !cupom.ativo);
      setCupons(await listarCupons());
      toast.success(`Código ${cupom.codigo} ${cupom.ativo ? "desativado" : "ativado"}.`);
    } catch (error) {
      const mensagem = error instanceof Error ? error.message : "Erro desconhecido.";
      toast.error(`Não foi possível atualizar o código ${cupom.codigo}: ${mensagem}`);
    } finally {
      setAcaoCupom(null);
    }
  }

  async function removerCupom(cupom: CupomDesempenho) {
    setAcaoCupom(cupom.codigo);
    try {
      await excluirCupom(cupom.codigo);
      setCupons(await listarCupons());
      toast.success(`Código ${cupom.codigo} excluído.`);
    } catch (error) {
      const mensagem = error instanceof Error ? error.message : "Erro desconhecido.";
      toast.error(`Não foi possível excluir o código ${cupom.codigo}: ${mensagem}`);
    } finally {
      setAcaoCupom(null);
    }
  }

  async function revogarMatricula(matricula: MatriculaPagamento) {
    try {
      await revogarAcesso(matricula.id);
      setMatriculasRecentes((atuais) => atuais?.filter((item) => item.id !== matricula.id) ?? null);
      toast.success(`Acesso removido de ${matricula.user_email}.`);
    } catch (error) {
      const mensagem = error instanceof Error ? error.message : "Erro desconhecido.";
      toast.error(`Não foi possível revogar o acesso: ${mensagem}`);
    }
  }

  if (!pronto || !autorizado) return null;

  if (edicao) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10">
        <CursoEditor
          key={edicao.curso.id}
          inicial={edicao.curso}
          novo={edicao.novo}
          onCancelar={() => setEdicao(null)}
          onSalvar={(curso) => {
            salvarCurso(curso);
            setEdicao(null);
            toast.success(`Curso "${curso.titulo}" salvo.`);
          }}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="text-3xl font-semibold sm:text-4xl">Painel Admin</h1>
      <p className="mt-2 text-muted-foreground">
        Gerencie o catálogo. Tudo fica salvo neste navegador; use o backup para levar os dados a
        outro aparelho.
      </p>

      <section className="mt-8 rounded-2xl border bg-card p-5">
        <h2 className="text-2xl font-semibold">Corrigir Nome no Certificado de Aluno</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Corrija o nome confirmado de um aluno. A alteração será aplicada ao próximo acesso e aos
          certificados emitidos depois da atualização.
        </p>
        <form
          className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]"
          onSubmit={(evento) => void submeterCorrecaoNome(evento)}
        >
          <Input
            type="email"
            autoComplete="email"
            value={emailCorrecaoNome}
            onChange={(evento) => setEmailCorrecaoNome(evento.target.value)}
            placeholder="aluno@email.com"
            aria-label="E-mail do aluno para corrigir o nome"
            required
            disabled={salvandoNomeCertificado}
          />
          <Input
            type="text"
            autoComplete="name"
            maxLength={120}
            value={novoNomeCertificado}
            onChange={(evento) => setNovoNomeCertificado(evento.target.value)}
            placeholder="Maria da Silva Santos"
            aria-label="Novo nome completo para o certificado"
            required
            disabled={salvandoNomeCertificado}
          />
          <Button type="submit" disabled={salvandoNomeCertificado}>
            {salvandoNomeCertificado ? "Atualizando…" : "Atualizar Nome do Certificado"}
          </Button>
        </form>
      </section>

      <section className="mt-8 rounded-2xl border bg-card p-5">
        <h2 className="text-2xl font-semibold">
          Códigos Promocionais &amp; Comissões de Vendedores
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Crie cupons de desconto e acompanhe vendas pagas e comissões calculadas sobre o valor
          efetivamente recebido.
        </p>
        <form
          className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.2fr_1.5fr_1fr_1fr_auto]"
          onSubmit={(evento) => void submeterNovoCupom(evento)}
        >
          <label className="grid gap-1 text-sm font-medium">
            Código do cupom
            <Input
              value={codigoNovoCupom}
              onChange={(evento) => setCodigoNovoCupom(normalizarCodigoCupom(evento.target.value))}
              placeholder="CARLOS15"
              maxLength={32}
              required
              disabled={salvandoCupom}
            />
          </label>
          <label className="grid gap-1 text-sm font-medium">
            Nome do vendedor
            <Input
              value={vendedorNovoCupom}
              onChange={(evento) => setVendedorNovoCupom(evento.target.value)}
              placeholder="Carlos Silva"
              maxLength={120}
              required
              disabled={salvandoCupom}
            />
          </label>
          <label className="grid gap-1 text-sm font-medium">
            Desconto para aluno (%)
            <Input
              type="number"
              min="0"
              max="95"
              step="0.01"
              value={descontoNovoCupom}
              onChange={(evento) => setDescontoNovoCupom(evento.target.value)}
              required
              disabled={salvandoCupom}
            />
          </label>
          <label className="grid gap-1 text-sm font-medium">
            Comissão vendedor (%)
            <Input
              type="number"
              min="0"
              max="100"
              step="0.01"
              value={comissaoNovoCupom}
              onChange={(evento) => setComissaoNovoCupom(evento.target.value)}
              required
              disabled={salvandoCupom}
            />
          </label>
          <Button className="self-end" type="submit" disabled={salvandoCupom}>
            {salvandoCupom ? "Criando…" : "Criar Código Promocional"}
          </Button>
        </form>

        <h3 className="mt-8 text-lg font-semibold">Desempenho e pagamento por código</h3>
        {carregandoCupons ? (
          <p className="mt-3 text-sm text-muted-foreground">Carregando códigos promocionais…</p>
        ) : cupons === null ? (
          <p role="alert" className="mt-3 text-sm text-destructive">
            Não foi possível carregar o relatório de cupons.
          </p>
        ) : cupons.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">
            Nenhum código promocional cadastrado.
          </p>
        ) : (
          <ul className="mt-3 divide-y rounded-xl border">
            {cupons.map((cupom) => (
              <li
                key={cupom.codigo}
                className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1.3fr)_repeat(4,minmax(7rem,1fr))_auto]"
              >
                <div className="min-w-0">
                  <p className="font-semibold">
                    {cupom.codigo} · {cupom.vendedor_nome}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Desconto {cupom.desconto_percentual}% · Comissão {cupom.comissao_percentual}%
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {cupom.ativo ? "Ativo" : "Inativo"}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Vendas pagas</p>
                  <p className="font-medium">{cupom.vendas}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Total faturado</p>
                  <p className="font-medium">{formatarPreco(cupom.total_faturado)}</p>
                </div>
                <div className="lg:col-span-2">
                  <p className="text-xs text-muted-foreground">Comissão a pagar</p>
                  <p className="font-semibold text-primary">
                    {formatarPreco(cupom.comissao_a_pagar)}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 lg:justify-end">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={acaoCupom !== null || salvandoCupom}
                    onClick={() => void alternarCupom(cupom)}
                  >
                    {acaoCupom === cupom.codigo
                      ? "Salvando…"
                      : cupom.ativo
                        ? "Desativar"
                        : "Ativar"}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={acaoCupom !== null || salvandoCupom}
                    onClick={() =>
                      setConfirmacao({
                        titulo: "Excluir código promocional?",
                        texto: `O código ${cupom.codigo} será removido. As vendas e matrículas existentes serão preservadas.`,
                        botao: "Excluir código",
                        acao: () => void removerCupom(cupom),
                      })
                    }
                  >
                    Excluir
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-8 rounded-2xl border bg-card p-5">
        <h2 className="text-2xl font-semibold">Consultar matrículas e recibos</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Busque por código de recibo, ID da transação Mercado Pago ou e-mail do aluno.
        </p>
        <form
          className="mt-4 flex flex-col gap-2 sm:flex-row"
          role="search"
          onSubmit={consultarMatriculas}
        >
          <Input
            value={termoMatricula}
            onChange={(evento) => setTermoMatricula(evento.target.value)}
            placeholder="EAO-123456789-A1B2, pagamento ou e-mail"
            aria-label="Código de recibo, ID Mercado Pago ou e-mail"
            disabled={!pronto || buscandoMatriculas}
          />
          <Button type="submit" disabled={!pronto || buscandoMatriculas}>
            <i className="fa-solid fa-magnifying-glass" aria-hidden="true" />
            {buscandoMatriculas ? "Consultando…" : "Consultar"}
          </Button>
        </form>
        {resultadosMatriculas !== null &&
          (resultadosMatriculas.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">Nenhuma matrícula encontrada.</p>
          ) : (
            <ul className="mt-4 divide-y rounded-xl border">
              {resultadosMatriculas.map((matricula) => {
                const cursoTitulo =
                  cursos.find((curso) => curso.id === matricula.curso_id)?.titulo ??
                  matricula.curso_id;
                return (
                  <li
                    key={matricula.id}
                    className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold">{cursoTitulo}</p>
                      <p className="break-all text-sm text-muted-foreground">
                        {matricula.user_email} · {matricula.status}
                      </p>
                      <p className="mt-1 break-all text-xs text-muted-foreground">
                        Pagamento: {matricula.mp_payment_id ?? "sem transação"} · Valor:{" "}
                        {matricula.valor === null ? "—" : formatarPreco(matricula.valor)}
                      </p>
                      {matricula.status === "pago" && matricula.mp_payment_id !== null && (
                        <p className="mt-1 break-all font-mono text-xs">
                          Código: {gerarCodigoRecibo(matricula.mp_payment_id, matricula.id)}
                        </p>
                      )}
                    </div>
                    {matricula.status === "pago" && matricula.mp_payment_id !== null && (
                      <ReciboPagamento matricula={matricula} cursoTitulo={cursoTitulo} />
                    )}
                  </li>
                );
              })}
            </ul>
          ))}
      </section>

      <section className="mt-8 rounded-2xl border bg-card p-5">
        <h2 className="text-2xl font-semibold">Liberar acesso manualmente</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Se ainda não houver uma conta com esse e-mail, ela será preparada para o aluno entrar pelo
          código OTP.
        </p>
        <form
          className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]"
          onSubmit={(evento) => void submeterLiberacao(evento)}
        >
          <Input
            type="email"
            autoComplete="email"
            value={emailLiberacao}
            onChange={(evento) => setEmailLiberacao(evento.target.value)}
            placeholder="aluno@exemplo.com"
            aria-label="E-mail do aluno para liberar acesso"
            required
            disabled={liberandoAcesso}
          />
          <select
            className="h-10 rounded-md border border-input bg-background px-3 text-sm"
            value={cursoLiberacao}
            onChange={(evento) => setCursoLiberacao(evento.target.value)}
            aria-label="Curso para liberar"
            required
            disabled={liberandoAcesso}
          >
            <option value="" disabled>
              Selecione um curso
            </option>
            <option value="todos">Todos os cursos</option>
            {cursos.map((curso) => (
              <option key={curso.id} value={curso.id}>
                {curso.titulo}
              </option>
            ))}
          </select>
          <Button type="submit" disabled={liberandoAcesso}>
            {liberandoAcesso ? "Liberando…" : "Liberar Acesso"}
          </Button>
        </form>

        <h3 className="mt-8 text-lg font-semibold">Matrículas ativas recentes</h3>
        {carregandoRecentes ? (
          <p className="mt-3 text-sm text-muted-foreground">Carregando matrículas…</p>
        ) : matriculasRecentes === null ? (
          <p role="alert" className="mt-3 text-sm text-destructive">
            Não foi possível carregar as matrículas recentes.
          </p>
        ) : matriculasRecentes.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">Nenhuma matrícula ativa encontrada.</p>
        ) : (
          <ul className="mt-3 divide-y rounded-xl border">
            {matriculasRecentes.map((matricula) => {
              const cursoTitulo =
                cursos.find((curso) => curso.id === matricula.curso_id)?.titulo ??
                matricula.curso_id;
              return (
                <li
                  key={matricula.id}
                  className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="font-semibold">{cursoTitulo}</p>
                    <p className="break-all text-sm text-muted-foreground">
                      {matricula.user_email} · atualizado{" "}
                      {matricula.updated_at
                        ? new Date(matricula.updated_at).toLocaleString("pt-BR")
                        : "sem data"}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() =>
                      setConfirmacao({
                        titulo: "Revogar acesso ao curso?",
                        texto: `O aluno ${matricula.user_email} perderá o acesso a "${cursoTitulo}".`,
                        botao: "Revogar acesso",
                        acao: () => void revogarMatricula(matricula),
                      })
                    }
                  >
                    Revogar
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="mt-8 rounded-2xl border bg-card p-5">
        <h2 className="text-2xl font-semibold">Gerenciar Preços e Cursos Grátis</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Os valores salvos são aplicados imediatamente na vitrine e no checkout.
        </p>
        {carregandoPrecos ? (
          <p className="mt-4 text-sm text-muted-foreground">Carregando preços…</p>
        ) : precosCursos === null ? (
          <p role="alert" className="mt-4 text-sm text-destructive">
            Não foi possível carregar a configuração de preços.
          </p>
        ) : (
          <ul className="mt-4 divide-y rounded-xl border">
            {precosCursos.map((curso) => (
              <li
                key={curso.curso_id}
                className="grid gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_10rem_8rem_auto] sm:items-center"
              >
                <p className="font-semibold">{curso.titulo}</p>
                <label className="flex items-center gap-2 text-sm">
                  <span>R$</span>
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    value={curso.precoTexto}
                    aria-label={`Preço de ${curso.titulo}`}
                    disabled={salvandoPreco !== null}
                    onChange={(evento) => {
                      const precoTexto = evento.target.value;
                      setPrecosCursos(
                        (atuais) =>
                          atuais?.map((item) =>
                            item.curso_id === curso.curso_id ? { ...item, precoTexto } : item,
                          ) ?? null,
                      );
                    }}
                  />
                </label>
                <label className="flex items-center gap-2 text-sm font-semibold">
                  <input
                    type="checkbox"
                    className="size-4 accent-primary"
                    checked={curso.gratuito || Number(curso.precoTexto) <= 0}
                    disabled={salvandoPreco !== null}
                    onChange={(evento) =>
                      setPrecosCursos(
                        (atuais) =>
                          atuais?.map((item) =>
                            item.curso_id === curso.curso_id
                              ? { ...item, gratuito: evento.target.checked }
                              : item,
                          ) ?? null,
                      )
                    }
                  />
                  Gratuito
                </label>
                <Button
                  type="button"
                  variant="outline"
                  disabled={salvandoPreco !== null}
                  onClick={() => void salvarPrecoCurso(curso)}
                >
                  {salvandoPreco === curso.curso_id ? "Salvando…" : "Salvar"}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="mt-6 flex flex-wrap gap-2">
        <Button disabled={!pronto} onClick={() => setEdicao({ curso: cursoVazio(), novo: true })}>
          <i className="fa-solid fa-plus" aria-hidden="true" /> Novo curso
        </Button>
        <Button variant="outline" disabled={!pronto} onClick={exportar}>
          <i className="fa-solid fa-download" aria-hidden="true" /> Exportar backup
        </Button>
        <Button variant="outline" disabled={!pronto} onClick={() => arquivo.current?.click()}>
          <i className="fa-solid fa-upload" aria-hidden="true" /> Importar backup
        </Button>
        <input
          ref={arquivo}
          type="file"
          accept="application/json,.json"
          className="hidden"
          aria-label="Arquivo de backup"
          onChange={importar}
        />
        <Button
          variant="outline"
          disabled={!pronto}
          onClick={() =>
            setConfirmacao({
              titulo: "Restaurar o catálogo inicial?",
              texto:
                "O catálogo volta a ter os 14 cursos originais. Cursos criados e alterações feitas por você serão perdidos.",
              botao: "Restaurar",
              acao: () => {
                restaurarCatalogo();
                toast.success("Catálogo inicial de 14 cursos restaurado.");
              },
            })
          }
        >
          <i className="fa-solid fa-clock-rotate-left" aria-hidden="true" /> Restaurar catálogo
          inicial
        </Button>
      </div>

      <h2 className="mt-10 text-2xl font-semibold">Cursos cadastrados ({cursos.length})</h2>
      {cursos.length === 0 ? (
        <p className="mt-4 rounded-2xl border border-dashed p-8 text-center text-muted-foreground">
          Nenhum curso no catálogo. Crie um curso ou restaure o catálogo inicial.
        </p>
      ) : (
        <ul className="mt-4 divide-y rounded-2xl border bg-card">
          {cursos.map((curso) => (
            <li
              key={curso.id}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-4"
            >
              <div className="min-w-0">
                <p className="truncate font-semibold">{curso.titulo}</p>
                <p className="truncate text-sm text-muted-foreground">
                  {curso.categoria} · {curso.cargaHoraria} h · {formatarPreco(curso.preco)} ·{" "}
                  {curso.grade.length} etapas
                </p>
              </div>
              <div className="flex shrink-0 gap-1">
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label={`Editar ${curso.titulo}`}
                  onClick={() => setEdicao({ curso, novo: false })}
                >
                  <i className="fa-solid fa-pen" aria-hidden="true" />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label={`Excluir ${curso.titulo}`}
                  onClick={() =>
                    setConfirmacao({
                      titulo: `Excluir "${curso.titulo}"?`,
                      texto:
                        "O curso sai da vitrine e as matrículas e o progresso nele são apagados.",
                      botao: "Excluir",
                      acao: () => {
                        excluirCurso(curso.id);
                        toast.success(`Curso "${curso.titulo}" excluído.`);
                      },
                    })
                  }
                >
                  <i className="fa-solid fa-trash text-destructive" aria-hidden="true" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <AlertDialog
        open={confirmacao !== null}
        onOpenChange={(aberto) => !aberto && setConfirmacao(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{confirmacao?.titulo}</AlertDialogTitle>
            <AlertDialogDescription>{confirmacao?.texto}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={() => confirmacao?.acao()}>
              {confirmacao?.botao}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
