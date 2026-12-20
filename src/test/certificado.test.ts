import { describe, expect, it } from "vitest";

import { gerarCodigoAutenticidadeCertificado } from "@/data/certificado";

describe("Código de autenticidade do certificado", () => {
  it("gera um identificador estável no formato EAO-CERT", () => {
    const codigo = gerarCodigoAutenticidadeCertificado(
      "user-123",
      "excel-do-zero",
      "2026-12-20T12:00:00.000Z",
    );

    expect(codigo).toMatch(/^EAO-CERT-[A-Z0-9]{14}$/);
    expect(codigo).toBe(
      gerarCodigoAutenticidadeCertificado("user-123", "excel-do-zero", "2026-12-20T12:00:00.000Z"),
    );
    expect(codigo).not.toBe(
      gerarCodigoAutenticidadeCertificado("user-456", "excel-do-zero", "2026-12-20T12:00:00.000Z"),
    );
  });
});
