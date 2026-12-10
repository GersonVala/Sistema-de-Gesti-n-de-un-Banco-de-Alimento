import { Spin } from "antd";

// pantalla completa con el spinner, mientras se verifica la sesion guardada (al recargar la pagina)
// sin esto, por un instante se veria el login aunque la persona si tenga sesion
export default function Cargando() {
  return (
    <div role="status" aria-label="Verificando tu sesión">
      <Spin fullscreen />
    </div>
  );
}
