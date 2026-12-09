// le digo a TS q variables de entorno existen y de q tipo son
// sin esto, import.meta.env.VITE_API_URL seria "any" y TS no me avisaria si la escribo mal
interface ImportMetaEnv {
  readonly VITE_API_URL: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
