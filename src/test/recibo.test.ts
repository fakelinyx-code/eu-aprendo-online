import { describe, expect, it } from "vitest";

import { gerarCodigoRecibo } from "@/data/recibo";

describe("Código do recibo", () => {
  it("usa o ID do pagamento e os quatro primeiros caracteres da matrícula em maiúsculas", () => {
    expect(gerarCodigoRecibo("123456789", "a1b2c3d4-uuid")).toBe("EAO-123456789-A1B2");
  });
});
