// la barra de arriba de cada listado: los filtros a la izquierda y cuantos resultados hay a la derecha
// (antes el total estaba abajo, al lado de la paginacion: arriba se lee antes de recorrer la lista)
// extra: algo mas a la derecha (ej el selector grilla / lista)
import type { ReactNode } from "react";
import { Space, Typography } from "antd";

interface BarraHerramientasProps {
  total: number;
  cargando: boolean;
  // el total en palabras: "1 donante", "14 donantes"
  textoTotal: (total: number) => string;
  extra?: ReactNode;
  children?: ReactNode;
}

export default function BarraHerramientas({ total, cargando, textoTotal, extra, children }: BarraHerramientasProps) {
  // mientras llega la primera pagina el total todavia no se sabe: no muestro "0 donantes"
  const cantidad = cargando && total === 0 ? null : textoTotal(total);
  return (
    <div className="barra-herramientas">
      <Space wrap className="barra-filtros">
        {children}
      </Space>
      <div className="barra-derecha">
        {/* aria-live: al filtrar, el lector de pantalla avisa cuantos resultados quedaron */}
        <Typography.Text type="secondary" className="barra-cantidad" aria-live="polite">
          {cantidad}
        </Typography.Text>
        {extra}
      </div>
    </div>
  );
}
