// arma la expresion regular para buscar "por parte del nombre" en mongo
// si no hay nada para buscar devuelve undefined (y el listado no filtra por nombre)
export function regexDeBusqueda(texto: unknown): RegExp | undefined {
  if (typeof texto !== "string" || texto.trim() === "") return undefined;
  // escapo los caracteres especiales de las regex: lo q escribe la persona se busca TAL CUAL
  // sin esto "(" rompe la regex (error 500) y "." encuentra cualquier caracter.
  // ademas evita q alguien mande una regex armada a proposito para colgar la base
  const escapado = texto.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  // "i" = sin importar mayusculas
  return new RegExp(escapado, "i");
}
