// panel del coordinador: los numeros del dia, lo q hay q atender (entregas y vencimientos) y graficos de los ultimos meses
// el stock completo no va aca: ya esta en su pantalla
// todo sale de un solo pedido al back (GET /api/panel)
import { useEffect, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { Alert, Col, Row, Skeleton, Statistic, Typography, theme } from "antd";
import { Link } from "react-router-dom";
import BloqueFecha from "../components/BloqueFecha";
import EncabezadoPagina from "../components/EncabezadoPagina";
import GraficoBarras from "../components/GraficoBarras";
import GraficoPorMes from "../components/GraficoPorMes";
import Tarjeta from "../components/Tarjeta";
import TagVencimiento from "../components/TagVencimiento";
import Etiqueta from "../components/Etiqueta";
import Vacio from "../components/Vacio";
import { COLORES } from "../configs/tema";
import { mensajeDeError } from "../services/auth";
import { formatearCantidad, TEXTO_CATEGORIA } from "../services/productos";
import { obtenerResumenPanel, type ResumenPanel } from "../services/panel";
import { diasHasta, formatearFecha } from "../utils/fechas";

// cuando es una entrega pendiente: las atrasadas en rojo (lo primero q hay q resolver), las de hoy en naranja
function TagCuando({ fecha }: { fecha: string }) {
  const dias = diasHasta(fecha);
  if (dias < 0) return <Etiqueta tono="rojo">Atrasada</Etiqueta>;
  if (dias === 0) return <Etiqueta tono="naranja">Hoy</Etiqueta>;
  if (dias === 1) return <Etiqueta tono="azul">Mañana</Etiqueta>;
  return <Etiqueta tono="azul">En {dias} días</Etiqueta>;
}

interface SeccionPanelProps {
  titulo: string;
  link: ReactNode;
  // una aclaracion de q cuenta el grafico (ej "Últimos 6 meses"): va pegada al grafico, no en otro lado
  nota?: string;
  children: ReactNode;
}

// una seccion de la hoja del panel: titulo a la izquierda, link a la pantalla completa a la derecha, el contenido abajo
function SeccionPanel({ titulo, link, nota, children }: SeccionPanelProps) {
  return (
    <section>
      <div className="seccion-encabezado">
        <Typography.Title level={2} className="seccion-titulo">
          {titulo}
        </Typography.Title>
        {link}
      </div>
      {nota && <Typography.Paragraph type="secondary">{nota}</Typography.Paragraph>}
      {children}
    </section>
  );
}

const productos = (valor: number) => (valor === 1 ? "1 producto" : `${valor} productos`);
const entregas = (valor: number) => (valor === 1 ? "1 entrega" : `${valor} entregas`);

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
      <EncabezadoPagina variante="hero" titulo="Panel del coordinador" ilustracion="panel">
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
          // las secciones en la misma hoja (no en tarjetas): cada una con su titulo y un link a la pantalla completa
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
                          {/* la fecha ya se ve en el bloque de calendario: escrita, solo para el lector de pantalla */}
                          <span className="solo-lector">{formatearFecha(entrega.fecha)}</span>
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
              <SeccionPanel
                titulo="Donaciones y entregas por mes"
                nota="Los últimos 6 meses. Una entrega cuenta cuando se marca como entregada."
                link={<Link to="/donaciones">Ver donaciones</Link>}
              >
                {cargando ? (
                  <Skeleton active paragraph={{ rows: 5 }} />
                ) : (
                  resumen && <GraficoPorMes titulo="Donaciones y entregas por mes" datos={resumen.porMes} />
                )}
              </SeccionPanel>
            </Col>
            <Col xs={24} lg={12}>
              <SeccionPanel
                titulo="Organizaciones que más recibieron"
                nota="Entregas hechas en los últimos 6 meses."
                link={<Link to="/entregas">Ver entregas</Link>}
              >
                {cargando ? (
                  <Skeleton active paragraph={{ rows: 4 }} />
                ) : resumen?.organizacionesConMasEntregas.length ? (
                  <GraficoBarras
                    etiqueta="Organizaciones que más recibieron"
                    datos={resumen.organizacionesConMasEntregas.map((o) => ({ clave: o.nombre, nombre: o.nombre, valor: o.entregas }))}
                    textoValor={entregas}
                  />
                ) : (
                  <Vacio texto="Todavía no hay entregas hechas en los últimos 6 meses" />
                )}
              </SeccionPanel>
            </Col>
            <Col xs={24} lg={12}>
              <SeccionPanel
                titulo="Productos con stock por categoría"
                nota="Cuántos productos tienen algo para entregar. Lo vencido no cuenta."
                link={<Link to="/stock">Ver stock</Link>}
              >
                {cargando ? (
                  <Skeleton active paragraph={{ rows: 4 }} />
                ) : (
                  resumen && (
                    // todas las categorias, tambien las vacias: asi se ve de q falta
                    <GraficoBarras
                      etiqueta="Productos con stock por categoría"
                      datos={resumen.productosPorCategoria.map((c) => ({
                        clave: c.categoria,
                        nombre: TEXTO_CATEGORIA[c.categoria],
                        valor: c.productos,
                      }))}
                      textoValor={productos}
                    />
                  )
                )}
              </SeccionPanel>
            </Col>
          </Row>
        )}
      </section>
    </>
  );
}
