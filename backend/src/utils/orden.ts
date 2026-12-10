// como ordenar textos "como una persona": locale es = reglas del español, strength 1 = ignora mayusculas y tildes
// (sin esto mongo ordena por codigo de caracter: "Zapata" antes q "ana" y "Ángela" al final de todo)
// se usa con .collation(ORDEN_ALFABETICO) en los listados ordenados por nombre
export const ORDEN_ALFABETICO = { locale: "es", strength: 1 } as const;
