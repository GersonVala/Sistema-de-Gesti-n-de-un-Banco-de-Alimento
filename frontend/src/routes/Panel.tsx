import { useEffect, useState } from "react";
import { Card, Col, Row, Statistic, Table, Tag, Typography, theme } from "antd";
import type { TableColumnsType } from "antd";
import { COLORES, ESPACIO_PAGINA } from "../configs/tema";
import {
  obtenerResumenPanel,
  type EntregaProxima,
  type LoteAVencer,
  type ResumenPanel,
  type StockProducto,
} from "../services/panel";
import { diasHasta, formatearFecha, hoyEnTexto } from "../utils/fechas";

// columnas de cada tabla. dataIndex = q campo del objeto muestra
const COLUMNAS_STOCK: TableColumnsType<StockProducto> = [
  { title: "Producto", dataIndex: "producto" },
  { title: "Cantidad", dataIndex: "cantidad" },
  { title: "Unidad", dataIndex: "unidadMedida" },
];

const COLUMNAS_ENTREGAS: TableColumnsType<EntregaProxima> = [
  { title: "Organización", dataIndex: "organizacion" },
  // render = como mostrar el valor, aca la fecha formateada en vez del texto ISO
  { title: "Fecha", dataIndex: "fecha", render: (fecha: string) => formatearFecha(fecha) },
  { title: "Estado", dataIndex: "estado", render: (estado: string) => <Tag color="gold">{estado}</Tag> },
];

const COLUMNAS_VENCER: TableColumnsType<LoteAVencer> = [
  { title: "Producto", dataIndex: "producto" },
  { title: "Cantidad", dataIndex: "cantidadDisponible" },
  { title: "Vence", dataIndex: "fechaVencimiento", render: (fecha: string) => formatearFecha(fecha) },
  {
    title: "Faltan",
    dataIndex: "fechaVencimiento",
    // rojo si vence en 3 dias o menos, naranja si no
    render: (fecha: string) => {
      const dias = diasHasta(fecha);
      return <Tag color={dias <= 3 ? "red" : "orange"}>{dias} días</Tag>;
    },
  },
];

// panel del coordinador: stock disponible, proximas entregas y productos proximos a vencer
export default function Panel() {
  // useState = dato q cuando cambia hace q react vuelva a dibujar la pantalla
  // arranca en null xq al principio todavia no hay datos
  const [resumen, setResumen] = useState<ResumenPanel | null>(null);
  // colores del tema, para el texto blanco de la banda
  const { token } = theme.useToken();

  // useEffect con [] al final = se ejecuta UNA vez cuando aparece la pantalla
  // aca pido los datos (cuando este la api van a venir de ahi)
  useEffect(() => {
    async function cargar() {
      const datos = await obtenerResumenPanel();
      setResumen(datos);
    }
    cargar();
  }, []);

  // mientras resumen es null las tablas muestran el "cargando"
  const cargando = resumen === null;

  // estilos de los numeros de la banda: todo en blanco sobre el violeta y centrado
  // en antd 6 el color va en styles (valueStyle quedo viejo)
  // tabular-nums = todos los digitos del mismo ancho, asi los numeros no "bailan" cuando cambian
  const estiloNumero = {
    root: { textAlign: "center" as const },
    title: { color: token.colorTextLightSolid, opacity: 0.85 },
    content: { color: token.colorTextLightSolid, fontVariantNumeric: "tabular-nums" },
  };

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
        {/* el contenido de la banda va centrado y con ancho maximo, asi en pantallas grandes no queda desparramado */}
        <div style={{ maxWidth: 960, margin: "0 auto" }}>
          {/* h1: es el titulo principal de la pagina */}
          <Typography.Title level={1} style={{ color: token.colorTextLightSolid, margin: 0 }}>
            Panel del coordinador
          </Typography.Title>
          <Typography.Paragraph style={{ color: token.colorTextLightSolid, opacity: 0.85, marginBottom: 32 }}>
            Resumen al {hoyEnTexto()}
          </Typography.Paragraph>

          {/* 3 numeros. xs=24 en celu uno abajo del otro, md=8 en compu un tercio cada uno */}
          {/* no sumo las cantidades de stock xq hay kg, litros y unidades mezclados, cuento productos */}
          <Row gutter={[16, 24]} justify="center">
            <Col xs={24} md={8}>
              <Statistic title="Productos con stock" value={resumen?.stock.length ?? 0} styles={estiloNumero} />
            </Col>
            <Col xs={24} md={8}>
              <Statistic title="Entregas próximas" value={resumen?.proximasEntregas.length ?? 0} styles={estiloNumero} />
            </Col>
            <Col xs={24} md={8}>
              {/* los lotes por vencer van en dorado para q resalten (es lo urgente del panel) */}
              <Statistic
                title="Lotes por vencer (7 días)"
                value={resumen?.lotesPorVencer.length ?? 0}
                styles={{ ...estiloNumero, content: { ...estiloNumero.content, color: COLORES.dorado } }}
              />
            </Col>
          </Row>
        </div>
      </section>

      <Card title="Stock disponible">
        {/* rowKey = campo unico de cada fila (react lo necesita para las listas) */}
        <Table
          rowKey="producto"
          columns={COLUMNAS_STOCK}
          dataSource={resumen?.stock}
          loading={cargando}
          pagination={false}
          size="small"
        />
      </Card>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col xs={24} lg={12}>
          <Card title="Próximas entregas">
            <Table
              rowKey="_id"
              columns={COLUMNAS_ENTREGAS}
              dataSource={resumen?.proximasEntregas}
              loading={cargando}
              pagination={false}
              size="small"
            />
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card title="Productos próximos a vencer">
            <Table
              rowKey="_id"
              columns={COLUMNAS_VENCER}
              dataSource={resumen?.lotesPorVencer}
              loading={cargando}
              pagination={false}
              size="small"
            />
          </Card>
        </Col>
      </Row>
    </>
  );
}
