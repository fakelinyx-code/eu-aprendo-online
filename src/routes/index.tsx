import { Link, createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { CheckoutDialog } from "@/components/CheckoutDialog";
import { filtrarCursos, montarBusca, type Busca } from "@/data/busca";
import { faixaDePreco, formatarPreco } from "@/data/regras";
import type { Curso } from "@/data/types";
import { getSupabaseClient } from "@/lib/supabaseClient";
import { cn } from "@/lib/utils";
import { usePortal } from "@/store/portal";

const DESCRICAO =
  "Cursos de qualificação profissional com aulas, exercícios, provas e certificado. Estude no seu ritmo.";

const FAIXAS = [
  {
    titulo: "Comece por aqui",
    texto: "Cursos rápidos e acessíveis para dar o primeiro passo hoje.",
  },
  {
    titulo: "Cursos intermediários: os mais completos",
    texto: "Formações com habilidades práticas para aplicar no trabalho na mesma semana.",
  },
  {
    titulo: "Formações completas",
    texto: "Para quem quer ir fundo: mais horas de estudo e conteúdo aprofundado.",
  },
] as const;

const botaoCta =
  "inline-flex items-center justify-center gap-2 rounded-[10px] border-2 border-accent bg-accent px-4 py-2 text-sm font-extrabold text-accent-foreground transition-colors hover:bg-gold";
const botaoContorno =
  "inline-flex items-center justify-center gap-2 rounded-[10px] border-2 border-primary px-4 py-2 text-sm font-extrabold text-primary transition-colors hover:bg-secondary";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  validateSearch: (search: Record<string, unknown>): Busca => {
    const q = search["q"];
    const categoria = search["categoria"];
    const ordem = search["ordem"];
    return montarBusca(
      typeof q === "string" ? q : undefined,
      typeof categoria === "string" ? categoria : undefined,
      typeof ordem === "string" ? ordem : undefined,
    );
  },
  head: () => ({
    meta: [
      { title: "EuAprendoOnline — Cursos de qualificação profissional" },
      { name: "description", content: DESCRICAO },
      { property: "og:title", content: "EuAprendoOnline — Cursos de qualificação profissional" },
      { property: "og:description", content: DESCRICAO },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Vitrine,
});

interface CartaoProps {
  curso: Curso;
  matriculado: boolean;
  premium: boolean;
  onComprar: () => void;
}

function Cartao({ curso, matriculado, premium, onComprar }: CartaoProps) {
  const gratuito = curso.gratuito === true || curso.preco <= 0;
  const aulas = curso.grade.filter(
    (etapa) => etapa.tipo === "aula" && etapa.modulo !== "Introdução",
  ).length;
  return (
    <li
      className={cn(
        "flex flex-col overflow-hidden rounded-[14px] border transition-[translate,box-shadow] duration-150 hover:-translate-y-1 motion-reduce:transition-none",
        premium
          ? "border-gold bg-premium-card text-premium-foreground hover:shadow-gold"
          : "bg-card hover:shadow-soft",
      )}
    >
      <div className="group relative aspect-video overflow-hidden bg-[#101A2B]">
        <img
          src={curso.imagem}
          alt={curso.titulo}
          width={640}
          height={400}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          onError={(event) => {
            event.currentTarget.onerror = null;
            event.currentTarget.style.display = "none";
          }}
        />
        {(curso.apostilaDisponivel || curso.apostila) && (
          <span className="absolute left-2.5 top-2.5 rounded-full bg-accent px-2.5 py-0.5 text-xs font-extrabold text-accent-foreground">
            Apostila em PDF
          </span>
        )}
        {matriculado && (
          <span className="absolute right-2.5 top-2.5 rounded-full bg-primary px-2.5 py-0.5 text-xs font-extrabold text-primary-foreground">
            Matriculado
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-3.5">
        <small className={premium ? "text-premium-muted" : "text-muted-foreground"}>
          {curso.categoria}
        </small>
        <h3 className="font-sans text-[17px] font-extrabold leading-snug">{curso.titulo}</h3>
        <small className={premium ? "text-premium-muted" : "text-muted-foreground"}>
          {curso.cargaHoraria}h · {aulas} {aulas === 1 ? "aula" : "aulas"} · Certificado
        </small>
        <p
          className={cn(
            "line-clamp-3 text-sm",
            premium ? "text-premium-muted" : "text-muted-foreground",
          )}
        >
          {curso.descricao}
        </p>
        <div className="mt-auto grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 pt-2">
          <b className={cn("text-2xl font-extrabold", premium ? "text-gold" : "text-price")}>
            {gratuito ? "Gratuito" : formatarPreco(curso.preco)}
          </b>
          {matriculado ? (
            <Link to="/curso/$cursoId" params={{ cursoId: curso.id }} className={botaoContorno}>
              <i className="fa-solid fa-play" aria-hidden="true" /> Acessar
            </Link>
          ) : (
            <button type="button" className={botaoCta} onClick={onComprar}>
              {gratuito ? "Matricular-se grátis" : "Matricular-se"}
            </button>
          )}
        </div>
      </div>
    </li>
  );
}

function Vitrine() {
  const {
    cursos,
    matriculas,
    authUserId,
    abrirLogin,
    loginAberto,
    refrescarMatriculas,
    configuracaoPrecosErro,
    validarCupom,
  } = usePortal();
  const busca = Route.useSearch();
  const navegarAqui = Route.useNavigate();
  const [checkout, setCheckout] = useState<Curso | null>(null);
  const [pendente, setPendente] = useState<string | null>(null);

  const visiveis = useMemo(() => filtrarCursos(cursos, busca), [cursos, busca]);
  const menorPreco = useMemo(() => Math.min(...cursos.map((c) => c.preco)), [cursos]);
  const existemGratuitos = cursos.some((curso) => curso.gratuito || curso.preco <= 0);
  const menorPrecoPago = useMemo(() => {
    const precosPagos = cursos
      .filter((curso) => !curso.gratuito && curso.preco > 0)
      .map((curso) => curso.preco);
    return precosPagos.length > 0 ? Math.min(...precosPagos) : null;
  }, [cursos]);

  // Quem clicou em "Matricular-se" sem estar identificado segue para o pagamento logo após se identificar.
  useEffect(() => {
    if (!pendente || loginAberto) return;
    if (authUserId) {
      const curso = cursos.find((c) => c.id === pendente);
      if (curso) setCheckout(curso);
    }
    setPendente(null);
  }, [pendente, loginAberto, authUserId, cursos]);

  function comprar(curso: Curso) {
    if (!authUserId) {
      setPendente(curso.id);
      abrirLogin();
      return;
    }
    setCheckout(curso);
  }

  async function iniciarCheckout(curso: Curso, cupomCodigo?: string) {
    const { data, error } = await getSupabaseClient().auth.getSession();
    if (error) throw error;
    if (!data.session) throw new Error("Sua sessão expirou. Confirme seu e-mail novamente.");

    const response = await fetch("/api/checkout/mercadopago", {
      method: "POST",
      headers: {
        authorization: `Bearer ${data.session.access_token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ cursoId: curso.id, cupom_codigo: cupomCodigo }),
    });

    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      throw new Error("Resposta inválida ao iniciar o checkout.");
    }

    const record =
      typeof payload === "object" && payload !== null ? (payload as Record<string, unknown>) : {};
    if (!response.ok) {
      throw new Error(
        typeof record["error"] === "string"
          ? record["error"]
          : "Não foi possível iniciar o pagamento.",
      );
    }
    if (record["matricula_gratuita"] === true) {
      await refrescarMatriculas();
      setCheckout(null);
      toast.success("Matrícula gratuita confirmada. O curso já está liberado para sua conta.");
      return;
    }
    const initPoint = record["init_point"];
    if (typeof initPoint !== "string")
      throw new Error("O Mercado Pago não retornou o endereço do checkout.");

    const checkoutUrl = new URL(initPoint);
    const hostSeguro =
      checkoutUrl.protocol === "https:" &&
      (checkoutUrl.hostname === "mercadopago.com" ||
        checkoutUrl.hostname.endsWith(".mercadopago.com") ||
        checkoutUrl.hostname === "mercadopago.com.br" ||
        checkoutUrl.hostname.endsWith(".mercadopago.com.br"));
    if (!hostSeguro) throw new Error("O endereço de checkout retornado não é confiável.");

    window.location.assign(checkoutUrl.href);
  }

  return (
    <>
      <section className="bg-hero text-primary-foreground">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:py-14">
          <h1 className="max-w-2xl text-[clamp(1.9rem,5vw,3.1rem)] leading-[1.1]">
            Aprenda uma profissão no seu ritmo e cabendo no seu bolso
          </h1>
          <p className="mt-3.5 max-w-xl text-lg text-primary-foreground/90">
            {cursos.length > 0
              ? existemGratuitos
                ? menorPrecoPago === null
                  ? "Cursos gratuitos. "
                  : `Cursos gratuitos e pagos a partir de ${formatarPreco(menorPrecoPago)}. `
                : `Cursos a partir de ${formatarPreco(menorPreco)}. `
              : ""}
            Aulas diretas, exercícios corrigidos na hora, prova final e certificado.
          </p>
          {configuracaoPrecosErro && (
            <p role="alert" className="mt-3 text-sm font-semibold text-accent">
              Não foi possível atualizar os preços. Os valores exibidos podem estar desatualizados.
            </p>
          )}
          <a href="#catalogo" className={cn(botaoCta, "mt-6 px-5 py-2.5 text-base")}>
            Ver cursos de entrada
          </a>
          <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm font-bold text-primary-foreground/90">
            <li>✓ 14 aulas por curso</li>
            <li>✓ Apostila em PDF</li>
            <li>✓ Certificado</li>
          </ul>
        </div>
      </section>

      <div
        id="catalogo"
        className="mx-auto flex max-w-6xl scroll-mt-40 flex-wrap items-center justify-between gap-3 px-4 pt-6"
      >
        <b>
          {visiveis.length} {visiveis.length === 1 ? "curso encontrado" : "cursos encontrados"}
        </b>
        <label className="flex items-center gap-2">
          Ordenar:
          <select
            className="rounded-lg border bg-card px-3 py-2"
            value={busca.ordem ?? "asc"}
            onChange={(e) =>
              void navegarAqui({
                to: ".",
                search: montarBusca(busca.q, busca.categoria, e.target.value),
                replace: true,
              })
            }
          >
            <option value="asc">Menor preço</option>
            <option value="desc">Maior preço</option>
          </select>
        </label>
      </div>

      {visiveis.length === 0 && (
        <div className="mx-auto max-w-6xl px-4 py-8">
          <div className="rounded-[14px] border border-dashed p-10 text-center">
            <p className="font-bold">Nenhum curso encontrado.</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Tente outra palavra ou escolha outra categoria.
            </p>
            <Link to="/" className={cn(botaoContorno, "mt-4")}>
              Limpar filtros
            </Link>
          </div>
        </div>
      )}

      {FAIXAS.map((faixa, n) => {
        const lista = visiveis.filter((curso) => faixaDePreco(curso.preco) === n);
        if (lista.length === 0) return null;
        const premium = n === 2;
        return (
          <section
            key={faixa.titulo}
            className={cn(
              "py-8",
              n === 1 && "border-y bg-card",
              premium && "bg-premium py-11 text-premium-foreground",
            )}
          >
            <div className="mx-auto max-w-6xl px-4">
              <h2 className="text-[28px]">{faixa.titulo}</h2>
              <p
                className={cn(
                  "mb-5 mt-1",
                  premium ? "text-premium-muted" : "text-muted-foreground",
                )}
              >
                {faixa.texto}
              </p>
              <ul className="grid grid-cols-[repeat(auto-fill,minmax(250px,1fr))] gap-[18px]">
                {lista.map((curso) => (
                  <Cartao
                    key={curso.id}
                    curso={curso}
                    matriculado={Boolean(matriculas[curso.id])}
                    premium={premium}
                    onComprar={() => comprar(curso)}
                  />
                ))}
              </ul>
            </div>
          </section>
        );
      })}

      <CheckoutDialog
        curso={checkout}
        onFechar={() => setCheckout(null)}
        onConfirmar={iniciarCheckout}
        validarCupom={validarCupom}
      />
    </>
  );
}
