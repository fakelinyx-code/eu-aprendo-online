import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState, type ChangeEvent } from "react";
import { toast } from "sonner";

import { CursoEditor, cursoVazio } from "@/components/CursoEditor";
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
import { deliverFile } from "@/data/download";
import { formatarPreco } from "@/data/regras";
import type { Curso } from "@/data/types";
import { usePortal } from "@/store/portal";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Painel Admin — EuAprendoOnline" },
      { name: "description", content: "Cadastre, edite e exclua cursos e faça o backup do portal." },
      { property: "og:title", content: "Painel Admin — EuAprendoOnline" },
      { property: "og:description", content: "Cadastre, edite e exclua cursos e faça o backup do portal." },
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

function PainelAdmin() {
  const { cursos, pronto, salvarCurso, excluirCurso, restaurarCatalogo, exportarBackup, importarBackup } = usePortal();
  const [edicao, setEdicao] = useState<{ curso: Curso; novo: boolean } | null>(null);
  const [confirmacao, setConfirmacao] = useState<Confirmacao | null>(null);
  const arquivo = useRef<HTMLInputElement>(null);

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
    if (importarBackup(texto)) toast.success("Backup importado: cursos, matrículas e dados do aluno foram restaurados.");
    else toast.error("Este arquivo não é um backup válido do portal.");
  }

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
        Gerencie o catálogo. Tudo fica salvo neste navegador; use o backup para levar os dados a outro aparelho.
      </p>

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
          <i className="fa-solid fa-clock-rotate-left" aria-hidden="true" /> Restaurar catálogo inicial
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
            <li key={curso.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-4">
              <div className="min-w-0">
                <p className="truncate font-semibold">{curso.titulo}</p>
                <p className="truncate text-sm text-muted-foreground">
                  {curso.categoria} · {curso.cargaHoraria} h · {formatarPreco(curso.preco)} · {curso.grade.length} etapas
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
                      texto: "O curso sai da vitrine e as matrículas e o progresso nele são apagados.",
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

      <AlertDialog open={confirmacao !== null} onOpenChange={(aberto) => !aberto && setConfirmacao(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{confirmacao?.titulo}</AlertDialogTitle>
            <AlertDialogDescription>{confirmacao?.texto}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={() => confirmacao?.acao()}>{confirmacao?.botao}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
