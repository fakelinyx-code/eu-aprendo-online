import { Button } from "@/components/ui/button";

interface Props {
  cursoId: string;
  className?: string;
}

export function BotaoApostila({ cursoId, className }: Props) {
  return (
    <Button asChild variant="outline" className={className}>
      <a
        href={`/apostila/${encodeURIComponent(cursoId)}?imprimir=1`}
        target="_blank"
        rel="noopener noreferrer"
      >
        <i className="fa-solid fa-file-pdf" aria-hidden="true" />
        Baixar Apostila em PDF
      </a>
    </Button>
  );
}
