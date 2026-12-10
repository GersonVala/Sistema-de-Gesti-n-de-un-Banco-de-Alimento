// aviso con los lotes q vencen en los proximos dias: son los primeros q hay q entregar
// si no vence nada pronto no muestra nada (un aviso q siempre esta deja de leerse)
import { useEffect, useState } from "react";
import { Alert } from "antd";
import { mensajeDeError } from "../services/auth";
import { formatearCantidad } from "../services/productos";
import { lotesPorVencer, type LotePorVencer } from "../services/stock";
import { textoVencimiento } from "../utils/fechas";

const DIAS = 7;

export default function AvisoPorVencer() {
  const [lotes, setLotes] = useState<LotePorVencer[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    lotesPorVencer(DIAS)
      .then((respuesta) => setLotes(respuesta.lotes))
      .catch((e: unknown) => setError(mensajeDeError(e)));
  }, []);

  // si falla no lo escondo: que no aparezca el aviso no tiene q hacer creer q no vence nada
  if (error) {
    return (
      <Alert type="error" showIcon title={`No se pudieron revisar los vencimientos: ${error}`} style={{ marginBottom: 16 }} />
    );
  }
  if (lotes.length === 0) return null;

  return (
    <Alert
      type="warning"
      showIcon
      role="alert"
      title={
        lotes.length === 1
          ? `1 lote vence en los próximos ${DIAS} días`
          : `${lotes.length} lotes vencen en los próximos ${DIAS} días`
      }
      description={
        <ul style={{ margin: 0, paddingInlineStart: 20 }}>
          {lotes.map((lote) => (
            <li key={lote._id}>
              {`${lote.producto.nombre}: ${formatearCantidad(lote.cantidadDisponible, lote.producto.unidadMedida)}, ${textoVencimiento(lote.diasRestantes).toLowerCase()}`}
            </li>
          ))}
        </ul>
      }
      style={{ marginBottom: 16 }}
    />
  );
}
