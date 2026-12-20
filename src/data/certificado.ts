export function gerarCodigoAutenticidadeCertificado(
  userId: string,
  cursoId: string,
  concluidoEm: string,
): string {
  const entrada = `${userId}|${cursoId}|${concluidoEm}`;
  let hashA = 0x811c9dc5;
  let hashB = 0x9e3779b9;

  for (let indice = 0; indice < entrada.length; indice += 1) {
    const caractere = entrada.charCodeAt(indice);
    hashA = Math.imul(hashA ^ caractere, 0x01000193);
    hashB = Math.imul(hashB ^ caractere, 0x85ebca6b);
  }

  const codigo = [hashA, hashB]
    .map((hash) => (hash >>> 0).toString(36).toUpperCase().padStart(7, "0"))
    .join("");
  return `EAO-CERT-${codigo}`;
}
