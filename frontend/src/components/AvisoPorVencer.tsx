// arriba del stock: los lotes q vencen en los proximos 7 dias, cada uno en un recuadro chico
// (la categoria, el producto, cuanto queda y cuando vence), el mas urgente primero
// si no vence nada no muestra nada; si no se pudo revisar, lo dice (no tener aviso no puede querer decir "no se sabe")
import { useEffect, useState } from "react";
import { Alert } from "antd";
import { ClockCircleOutlined } from "@ant-design/icons";
import CirculoCategoria from "./CirculoCategoria";
import TagVencimiento from "./TagVencimiento";
import { mensajeDeError } from "../services/auth";
import { formatearCantidad } from "../services/productos";
import { lotesPorVencer, type LotePorVencer } from "../services/stock";

const DIAS = 7;

export default function AvisoPorVencer() {
  const [lotes, setLotes] = useState<LotePorVencer[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    lotesPorVencer(DIAS)
      .then((respuesta) => setLotes(respuesta.lotes))
      .catch((e: unknown) => setError(mensajeDeError(e)));
  }, []);

  if (error) {
    return (
      <Alert type="error" showIcon title={`No se pudieron revisar los vencimientos: ${error}`} style={{ marginBottom: 16 }} />
    );
  }
  if (lotes.length === 0) return null;

  return (
    <section role="alert" className="aviso-vencer">
      <h2 className="aviso-vencer-titulo">
        <ClockCircleOutlined aria-hidden="true" />
        {lotes.length === 1 ? `1 lote vence en los próximos ${DIAS} días` : `${lotes.length} lotes vencen en los próximos ${DIAS} días`}
      </h2>
      <ul className="aviso-vencer-lotes">
        {lotes.map((lote) => (
          <li key={lote._id} className="aviso-lote">
            <CirculoCategoria categoria={lote.producto.categoria} />
            <div className="aviso-lote-textos">
              <span className="aviso-lote-nombre">{lote.producto.nombre}</span>
              {/* abajo del nombre, asi el nombre tiene todo el ancho */}
              <div className="aviso-lote-pie">
                <strong>{formatearCantidad(lote.cantidadDisponible, lote.producto.unidadMedida)}</strong>
                <TagVencimiento fecha={lote.fechaVencimiento} />
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
