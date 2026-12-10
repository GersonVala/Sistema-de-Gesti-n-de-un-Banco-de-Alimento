// panel del coordinador: los numeros del dia, lo q hay q atender y las tablas de stock, entregas y vencimientos
// todo sale de un solo pedido al back (GET /api/panel)
import { useEffect, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { Alert, Col, Row, Skeleton, Statistic, Table, Tag, Typography, theme } from "antd";
import type { TableColumnsType } from "antd";
import { Link } from "react-router-dom";
import BloqueFecha from "../components/BloqueFecha";
import EncabezadoPagina from "../components/EncabezadoPagina";
import Tarjeta from "../components/Tarjeta";
import TagVencimiento from "../components/TagVencimiento";
import Vacio from "../components/Vacio";
import { COLORES } from "../configs/tema";
import { mensajeDeError } from "../services/auth";
import { formatearCantidad } from "../services/productos";
import { obtenerResumenPanel, type ResumenPanel } from "../services/panel";
import type { StockProducto } from "../services/stock";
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

// una seccion de la hoja del panel: titulo a la izquierda, link a la pantalla completa a la derecha, la tabla abajo
function SeccionPanel({ titulo, link, children }: { titulo: string; link: ReactNode; children: ReactNode }) {
  return (
    <section>
      <div className="seccion-encabezado">
        <Typography.Title level={2} className="seccion-titulo">
          {titulo}
        </Typography.Title>
        {link}
      </div>
      {children}
    </section>
  );
}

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

  // los numeros de la banda: en blanco sobre el violeta
  // tabular-nums = todos los digitos del mismo ancho, asi los numeros no "bailan" cuando cambian
  const estiloNumero = {
    title: { color: token.colorTextLightSolid, opacity: 0.85 },
    content: {
      color: token.colorTextLightSolid,
      fontVariantNumeric: "tabular-nums",
      fontFamily: '"Anton", sans-serif',
      fontSize: 40,
      lineHeight: 1.15,
    },
  };

  // [titulo, valor]. no sumo cantidades de stock: hay kg, litros y unidades mezclados, cuento productos
  const numeros: [string, keyof ResumenPanel][] = [
    ["Donaciones del mes", "donacionesDelMes"],
    ["Entregas pendientes", "entregasPendientes"],
    ["Productos con stock", "productosConStock"],
  ];

  return (
    <>
      <EncabezadoPagina titulo="Panel del coordinador" descripcion={`Resumen al ${hoyEnTexto()}`} ilustracion="panel">
        {/* si fallo, no muestro ceros: daria a entender q no hay nada cuando en realidad no se pudo saber */}
        {!error && (
          <Row gutter={[16, 24]}>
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
      </EncabezadoPagina>

      <section className="hoja">
        {error && <Alert type="error" showIcon role="alert" title={error} />}

        {resumen && resumen.solicitudesPendientes > 0 && (
          <Alert
            type="warning"
            showIcon
            style={{ marginBottom: 24 }}
            title={
              resumen.solicitudesPendientes === 1
                ? "Hay 1 solicitud de contraseña pendiente."
                : `Hay ${resumen.solicitudesPendientes} solicitudes de contraseña pendientes.`
            }
            action={<Link to="/solicitudes">Atender</Link>}
          />
        )}

        {!error && (
          // tres secciones en la misma hoja (no tres tarjetas): cada una con su titulo y un link a la pantalla completa
          <Row gutter={[32, 32]}>
            <Col xs={24} lg={12}>
              <SeccionPanel titulo="Próximas entregas pendientes" link={<Link to="/entregas">Ver todas</Link>}>
                {/* una lista: cada entrega con su fecha de calendario y cuanto falta */}
                {cargando ? (
                  <Skeleton active paragraph={{ rows: 3 }} />
                ) : resumen?.proximasEntregas.length ? (
                  <ul className="lista-entregas" aria-label="Próximas entregas pendientes">
                    {resumen.proximasEntregas.map((entrega) => (
                      <li key={entrega._id} className="lista-entregas-item">
                        <BloqueFecha fecha={entrega.fecha} />
                        <div className="lista-entregas-textos">
                          <span className="lista-entregas-nombre">{entrega.organizacion.nombre}</span>
                          <Typography.Text type="secondary">{formatearFecha(entrega.fecha)}</Typography.Text>
                        </div>
                        <TagCuando fecha={entrega.fecha} />
                      </li>
                    ))}
                  </ul>
                ) : (
                  <Vacio texto="No hay entregas pendientes" />
                )}
              </SeccionPanel>
            </Col>
            <Col xs={24} lg={12}>
              <SeccionPanel titulo="Lotes que vencen en 7 días" link={<Link to="/stock">Ver stock</Link>}>
                {/* recuadros chicos: cada lote es "algo para resolver" (entregarlo antes de q venza) */}
                {cargando ? (
                  <Skeleton active paragraph={{ rows: 3 }} />
                ) : resumen?.lotesPorVencer.length ? (
                  <ul className="grilla" aria-label="Lotes que vencen en 7 días" style={{ "--grilla-min": "180px" } as CSSProperties}>
                    {resumen.lotesPorVencer.map((lote) => (
                      <li key={lote._id}>
                        <Tarjeta
                          nivelTitulo={3}
                          titulo={lote.producto.nombre}
                          subtitulo={formatearCantidad(lote.cantidadDisponible, lote.producto.unidadMedida)}
                        >
                          <TagVencimiento fecha={lote.fechaVencimiento} />
                        </Tarjeta>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <Vacio texto="Ningún lote vence esta semana" />
                )}
              </SeccionPanel>
            </Col>
            <Col span={24}>
              <SeccionPanel titulo="Stock disponible" link={<Link to="/stock">Ver todo</Link>}>
                <Table
                  rowKey="_id"
                  scroll={{ x: "max-content" }}
                  columns={COLUMNAS_STOCK}
                  dataSource={resumen?.stock}
                  loading={cargando}
                  pagination={false}
                  size="small"
                  locale={{ emptyText: <Vacio texto="No hay stock cargado" /> }}
                />
              </SeccionPanel>
            </Col>
          </Row>
        )}
      </section>
    </>
  );
}
