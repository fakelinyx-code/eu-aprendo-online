import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import { useEffect, useMemo, useState, type FormEvent } from "react";

import { montarBusca } from "@/data/busca";
import { emailEhAdmin } from "@/data/adminAuth";
import { cn } from "@/lib/utils";
import { usePortal } from "@/store/portal";

const botao =
  "inline-flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-[10px] border-2 border-primary px-3 text-sm font-extrabold text-primary transition-colors hover:bg-secondary sm:px-4";
const botaoAtivo = "bg-secondary";
const chip =
  "whitespace-nowrap rounded-full border bg-card px-3.5 py-1.5 text-sm font-semibold transition-colors hover:border-primary";
const chipAtivo = "border-primary bg-primary text-primary-foreground";

export function SiteHeader() {
  const { aluno, authUserId, authEmail, cursos, matriculas, abrirLogin } = usePortal();
  const { q, categoria, ordem } = useSearch({ strict: false });
  const navegar = useNavigate();
  const [texto, setTexto] = useState(q ?? "");
  const total = Object.keys(matriculas).length;
  const isAdmin = Boolean(authUserId && emailEhAdmin(authEmail));
  const primeiroNome = authUserId ? aluno?.nome.split(" ")[0] : undefined;
  const categorias = useMemo(() => [...new Set(cursos.map((c) => c.categoria))].sort(), [cursos]);

  // O campo acompanha a busca do endereço, que muda ao buscar, limpar os filtros ou voltar no navegador.
  useEffect(() => setTexto(q ?? ""), [q]);

  function buscar(valor: string) {
    void navegar({ to: "/", search: montarBusca(valor, categoria, ordem), hash: "catalogo" });
  }

  function aoEnviar(evento: FormEvent) {
    evento.preventDefault();
    buscar(texto);
  }

  return (
    <header className="sticky top-0 z-40 border-b bg-card">
      <div className="mx-auto max-w-6xl px-4">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2.5 py-3">
          <Link
            to="/"
            className="font-display text-[26px] font-extrabold leading-none tracking-tight text-primary"
          >
            eu<span className="text-accent">aprendo</span>online
          </Link>

          <form
            role="search"
            onSubmit={aoEnviar}
            className="order-last flex w-full overflow-hidden rounded-full border-2 bg-background focus-within:border-primary lg:order-none lg:w-auto lg:min-w-52 lg:flex-1"
          >
            <input
              type="search"
              aria-label="Buscar cursos"
              placeholder="O que você quer aprender hoje?"
              className="min-w-0 flex-1 bg-transparent px-4 py-2.5 outline-hidden"
              value={texto}
              onChange={(e) => {
                setTexto(e.target.value);
                if (!e.target.value && q) buscar("");
              }}
            />
            <button
              type="submit"
              className="bg-primary px-4 font-bold text-primary-foreground hover:bg-primary/90"
            >
              Buscar
            </button>
          </form>

          <nav aria-label="Principal" className="ml-auto flex items-center gap-2">
            <Link to="/aluno" className={botao} activeProps={{ className: botaoAtivo }}>
              <i className="fa-solid fa-book-open-reader" aria-hidden="true" />
              <span className="max-sm:sr-only">Área do Aluno</span>
              <span
                className="grid min-w-5 place-items-center rounded-full bg-accent px-1.5 text-xs font-extrabold text-accent-foreground"
                aria-label={`${total} cursos matriculados`}
              >
                {total}
              </span>
            </Link>
            {isAdmin && (
              <Link to="/admin" className={botao} activeProps={{ className: botaoAtivo }}>
                <i className="fa-solid fa-gear" aria-hidden="true" />
                <span className="max-sm:sr-only">Painel Admin</span>
              </Link>
            )}
            <button
              type="button"
              onClick={abrirLogin}
              className={cn(
                botao,
                !authUserId && "border-accent bg-accent text-accent-foreground hover:bg-gold",
              )}
            >
              <i
                className={authUserId ? "fa-solid fa-circle-user" : "fa-solid fa-right-to-bracket"}
                aria-hidden="true"
              />
              <span className="max-w-28 truncate">{primeiroNome ?? "Entrar"}</span>
            </button>
          </nav>
        </div>

        <nav aria-label="Categorias" className="flex gap-2 overflow-x-auto pb-3">
          <Link
            to="/"
            search={montarBusca(q, undefined, ordem)}
            className={cn(chip, !categoria && chipAtivo)}
          >
            Todas
          </Link>
          {categorias.map((c) => (
            <Link
              key={c}
              to="/"
              search={montarBusca(q, c, ordem)}
              className={cn(chip, c === categoria && chipAtivo)}
              aria-current={c === categoria ? "true" : undefined}
            >
              {c}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-12">
      <p className="mx-auto max-w-6xl px-4 py-8 text-center text-sm text-muted-foreground">
        © 2026 EuAprendoOnline - Plataforma de Ensino e Qualificação Profissional.
      </p>
    </footer>
  );
}
