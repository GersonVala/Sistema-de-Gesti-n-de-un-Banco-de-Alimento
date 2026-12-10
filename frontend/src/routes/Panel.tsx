// panel del coordinador: los numeros del dia, lo q hay q atender y las tablas de stock, entregas y vencimientos
// todo sale de un solo pedido al back (GET /api/panel)
import { useEffect, useState } from "react";
import { Alert, Card, Col, Row, Statistic, Table, Tag, Typography, theme } from "antd";
import type { TableColumnsType } from "antd";
import { Link } from "react-router-dom";
import TagVencimiento from "../components/TagVencimiento";
import { COLORES, ESPACIO_PAGINA } from "../configs/tema";
import { mensajeDeError } from "../services/auth";
import { formatearCantidad } from "../services/productos";
import { obtenerResumenPanel, type EntregaProxima, type ResumenPanel } from "../services/panel";
import type { LotePorVencer, StockProducto } from "../services/stock";
import { diasHasta, formatearFecha, hoyEnTexto } from "../utils/fechas";

// cuando es una entrega pendiente: las atrasadas en rojo, q son lo primero q hay q resolver
function TagCuando({ fecha }: { fecha: string }) {
  const dias = diasHasta(fecha);
  if (dias < 0) return <Tag color="red">Atrasada</Tag>;
  if (dias === 0) return <Tag color="gold">Hoy</Tag>;
  if (dias === 1) return <Tag color="blue">Mañana</Tag>;
  return <Tag color="blue">En {dias} días</Tag>;
}

const COLUMNAS_STOCK: TableColumnsType<StockProducto> = [
  { title: "Producto", dataIndex: "nombre" },
  { title: "Disponible", key: "disponible", render: (_, p) => formatearCantidad(p.disponible, p.unidadMedida) },
  {
    title: "Vencido",
    key: "vencido",
    // en rojo: es lo q hay q sacar del deposito
    render: (_, p) =>
      p.vencido > 0 ? <Typography.Text type="danger">{formatearCantidad(p.vencido, p.unidadMedida)}</Typography.Text> : "-",
  },
];

const COLUMNAS_ENTREGAS: TableColumnsType<EntregaProxima> = [
  { title: "Organización", key: "organizacion", render: (_, e) => e.organizacion.nombre },
  { title: "Fecha", dataIndex: "fecha", render: (fecha: string) => formatearFecha(fecha) },
  { title: "Cuándo", key: "cuando", render: (_, e) => <TagCuando fecha={e.fecha} /> },
];

const COLUMNAS_VENCER: TableColumnsType<LotePorVencer> = [
  { title: "Producto", key: "producto", render: (_, l) => l.producto.nombre },
  { title: "Cantidad", key: "cantidad", render: (_, l) => formatearCantidad(l.cantidadDisponible, l.producto.unidadMedida) },
  { title: "Vence", key: "vence", render: (_, l) => <TagVencimiento fecha={l.fechaVencimiento} /> },
];

export default function Panel() {
  const [resumen, setResumen] = useState<ResumenPanel | null>(null);
  const [error, setError] = useState<string | null>(null);
  // colores del tema, para el texto blanco de la banda
  const { token } = theme.useToken();

  useEffect(() => {
    obtenerResumenPanel()
      .then(setResumen)
      .catch((e: unknown) => setError(mensajeDeError(e)));
  }, []);

  const cargando = resumen === null && error === null;

  // los numeros de la banda: en blanco sobre el violeta y centrados
  // tabular-nums = todos los digitos del mismo ancho, asi los numeros no "bailan" cuando cambian
  const estiloNumero = {
    root: { textAlign: "center" as const },
    title: { color: token.colorTextLightSolid, opacity: 0.85 },
    content: { color: token.colorTextLightSolid, fontVariantNumeric: "tabular-nums" },
  };

  // [titulo, valor]. no sumo cantidades de stock: hay kg, litros y unidades mezclados, cuento productos
  const numeros: [string, keyof ResumenPanel][] = [
    ["Donaciones del mes", "donacionesDelMes"],
    ["Entregas pendientes", "entregasPendientes"],
    ["Productos con stock", "productosConStock"],
  ];

  return (
    <>
      {/* banda violeta de borde a borde, solo en el panel */}
      {/* el margen negativo "deshace" el padding del Layout para q llegue a los bordes de la pantalla */}
      <section
        style={{
          background: COLORES.violeta,
          margin: `-${ESPACIO_PAGINA}px -${ESPACIO_PAGINA}px ${ESPACIO_PAGINA}px`,
          padding: `48px ${ESPACIO_PAGINA}px`,
          textAlign: "center",
        }}
      >
        <div style={{ maxWidth: 960, margin: "0 auto" }}>
          <Typography.Title level={1} style={{ color: token.colorTextLightSolid, margin: 0 }}>
            Panel del coordinador
          </Typography.Title>
          <Typography.Paragraph style={{ color: token.colorTextLightSolid, opacity: 0.85, marginBottom: error ? 0 : 32 }}>
            Resumen al {hoyEnTexto()}
          </Typography.Paragraph>

          {/* si fallo, no muestro ceros: daria a entender q no hay nada cuando en realidad no se pudo saber */}
          {!error && (
            <Row gutter={[16, 24]} justify="center">
              {numeros.map(([titulo, campo]) => (
                <Col key={campo} xs={12} md={6}>
                  <Statistic title={titulo} value={resumen?.[campo] as number | undefined} loading={cargando} styles={estiloNumero} />
                </Col>
              ))}
              <Col xs={12} md={6}>
                {/* los lotes por vencer van en dorado para q resalten (es lo urgente del panel) */}
                <Statistic
                  title="Lotes por vencer (7 días)"
                  value={resumen?.lotesPorVencer.length}
                  loading={cargando}
                  styles={{ ...estiloNumero, content: { ...estiloNumero.content, color: COLORES.dorado } }}
                />
              </Col>
            </Row>
          )}
        </div>
      </section>

      {error && <Alert type="error" showIcon role="alert" title={error} style={{ marginBottom: 16 }} />}

      {resumen && resumen.solicitudesPendientes > 0 && (
        <Alert
          type="warning"
          showIcon
          style={{ marginBottom: 16 }}
          title={
            resumen.solicitudesPendientes === 1
              ? "Hay 1 solicitud de contraseña pendiente."
              : `Hay ${resumen.solicitudesPendientes} solicitudes de contraseña pendientes.`
          }
          action={<Link to="/solicitudes">Atender</Link>}
        />
      )}

      {!error && (
        <>
          <Row gutter={[16, 16]}>
            <Col xs={24} lg={12}>
              <Card title="Próximas entregas pendientes" extra={<Link to="/entregas">Ver todas</Link>}>
                <Table
                  rowKey="_id"
                  columns={COLUMNAS_ENTREGAS}
                  dataSource={resumen?.proximasEntregas}
                  loading={cargando}
                  pagination={false}
                  size="small"
                  locale={{ emptyText: "No hay entregas pendientes" }}
                />
              </Card>
            </Col>
            <Col xs={24} lg={12}>
              <Card title="Lotes que vencen en 7 días" extra={<Link to="/stock">Ver stock</Link>}>
                <Table
                  rowKey="_id"
                  columns={COLUMNAS_VENCER}
                  dataSource={resumen?.lotesPorVencer}
                  loading={cargando}
                  pagination={false}
                  size="small"
                  locale={{ emptyText: "Ningún lote vence esta semana" }}
                />
              </Card>
            </Col>
          </Row>

          <Card title="Stock disponible" extra={<Link to="/stock">Ver todo</Link>} style={{ marginTop: 16 }}>
            <Table
              rowKey="_id"
              columns={COLUMNAS_STOCK}
              dataSource={resumen?.stock}
              loading={cargando}
              pagination={false}
              size="small"
              locale={{ emptyText: "No hay stock cargado" }}
            />
          </Card>
        </>
      )}
    </>
  );
}
