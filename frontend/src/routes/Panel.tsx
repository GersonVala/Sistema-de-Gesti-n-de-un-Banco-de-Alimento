// panel del coordinador, como una grilla de bloques:
// 1. el saludo con la fecha y los dos atajos (registrar donacion, nueva entrega)
// 2. los 4 indicadores, cada uno lleva a su pantalla
// 3. lo q hay q atender: las proximas entregas (agenda) y los lotes por vencer (alertas)
// 4. los graficos de los ultimos meses
// el stock completo no va aca: ya esta en su pantalla. todo sale de un solo pedido al back (GET /api/panel)
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { Alert, Button, Col, Row, Skeleton, Typography } from "antd";
import { ClockCircleOutlined, DatabaseOutlined, ExportOutlined, ImportOutlined, PlusOutlined } from "@ant-design/icons";
import { Link, useNavigate } from "react-router-dom";
import BloqueFecha from "../components/BloqueFecha";
import EncabezadoPagina from "../components/EncabezadoPagina";
import GraficoBarras from "../components/GraficoBarras";
import GraficoPorMes from "../components/GraficoPorMes";
import CirculoCategoria from "../components/CirculoCategoria";
import Iniciales from "../components/Iniciales";
import TagVencimiento from "../components/TagVencimiento";
import TarjetaKpi from "../components/TarjetaKpi";
import Etiqueta from "../components/Etiqueta";
import Vacio from "../components/Vacio";
import { useAuth } from "../hooks/useAuth";
import { mensajeDeError } from "../services/auth";
import { formatearCantidad, TEXTO_CATEGORIA } from "../services/productos";
import { obtenerResumenPanel, type ResumenPanel } from "../services/panel";
import { TONOS } from "../utils/colores";
import { diasHasta, formatearFecha, textoHoy, textoMes } from "../utils/fechas";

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
  // link a la pantalla completa, arriba a la derecha (los bloques con "Ver más" abajo no lo usan)
  link?: ReactNode;
  // una aclaracion de q cuenta el grafico (ej "Últimos 6 meses"): va pegada al grafico, no en otro lado
  nota?: string;
  children: ReactNode;
}

// un bloque blanco del panel: titulo a la izquierda, link a la pantalla completa a la derecha, el contenido abajo
function SeccionPanel({ titulo, link, nota, children }: SeccionPanelProps) {
  return (
    <section className="panel-bloque">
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

// cuantos muestra cada lista de arriba (entregas, stock, lotes): el resto esta en su pantalla
const EN_PANEL = 5;

// el pie de las listas de arriba: cuantos se ven de cuantos hay (si no se ven todos) y "Ver más" a su pantalla
// el aria-label dice a donde va: tres links "Ver más" iguales confundirian al lector de pantalla
function VerMas({ mostrando, total, destino, que }: { mostrando: number; total: number; destino: string; que: string }) {
  return (
    <div className="panel-ver-mas">
      {total > mostrando && <Typography.Text type="secondary">{`Mostrando ${mostrando} de ${total}`}</Typography.Text>}
      <Link to={destino} aria-label={`Ver más ${que}`}>
        Ver más
      </Link>
    </div>
  );
}

const productos = (valor: number) => (valor === 1 ? "1 producto" : `${valor} productos`);
const entregas = (valor: number) => (valor === 1 ? "1 entrega" : `${valor} entregas`);

// las donaciones de este mes contra las del anterior (sale del grafico por mes: el ultimo y el anteultimo)
function comparacionMesAnterior(porMes: ResumenPanel["porMes"]): string | undefined {
  const actual = porMes.at(-1);
  const anterior = porMes.at(-2);
  if (!actual || !anterior) return undefined;
  const mes = textoMes(anterior.mes, "largo").split(" ")[0]!.toLowerCase();
  const diferencia = actual.donaciones - anterior.donaciones;
  if (diferencia === 0) return `Igual que ${mes}`;
  return diferencia > 0 ? `${diferencia} más que ${mes}` : `${-diferencia} menos que ${mes}`;
}

export default function Panel() {
  const [resumen, setResumen] = useState<ResumenPanel | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { usuario } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    obtenerResumenPanel()
      .then(setResumen)
      .catch((e: unknown) => setError(mensajeDeError(e)));
  }, []);

  const cargando = resumen === null && error === null;
  // el saludo con el primer nombre ("Carla Gómez" -> "Hola, Carla")
  const nombre = usuario?.nombre.split(" ")[0] ?? "";
  const categoriasConStock = resumen?.productosPorCategoria.filter((c) => c.productos > 0).length;

  return (
    <>
      <EncabezadoPagina
        variante="hero"
        titulo={`Hola, ${nombre}`}
        subtitulo={textoHoy()}
        ilustracion="panel"
        pestana="Panel"
        acciones={
          // los atajos abren el formulario de la otra pantalla (le aviso con el "state" de la navegacion)
          <>
            <Button type="primary" size="large" icon={<PlusOutlined />} onClick={() => navigate("/donaciones", { state: { nuevo: true } })}>
              Registrar donación
            </Button>
            <Button ghost size="large" icon={<PlusOutlined />} onClick={() => navigate("/entregas", { state: { nuevo: true } })}>
              Nueva entrega
            </Button>
          </>
        }
      />

      <div className="panel-cuerpo">
        {/* si fallo, no muestro ceros: daria a entender q no hay nada cuando en realidad no se pudo saber */}
        {error ? (
          <div className="panel-bloque">
            <Alert type="error" showIcon role="alert" title={error} />
          </div>
        ) : (
          <>
            {/* no sumo cantidades de stock: hay kg, litros y unidades mezclados, cuento productos */}
            <Row gutter={[16, 16]}>
              <Col xs={12} lg={6}>
                <TarjetaKpi
                  etiqueta="Donaciones del mes"
                  valor={resumen?.donacionesDelMes}
                  contexto={resumen ? comparacionMesAnterior(resumen.porMes) : undefined}
                  destino="/donaciones"
                  icono={<ImportOutlined />}
                />
              </Col>
              <Col xs={12} lg={6}>
                <TarjetaKpi etiqueta="Entregas pendientes" valor={resumen?.entregasPendientes} destino="/entregas" icono={<ExportOutlined />} />
              </Col>
              <Col xs={12} lg={6}>
                <TarjetaKpi
                  etiqueta="Productos con stock"
                  valor={resumen?.productosConStock}
                  contexto={categoriasConStock === undefined ? undefined : `En ${categoriasConStock} de 7 categorías`}
                  destino="/stock"
                  icono={<DatabaseOutlined />}
                />
              </Col>
              <Col xs={12} lg={6}>
                {/* lo urgente del panel: en tono de alerta */}
                <TarjetaKpi
                  etiqueta="Lotes por vencer"
                  valor={resumen?.lotesPorVencer.length}
                  contexto="En los próximos 7 días"
                  destino="/stock"
                  icono={<ClockCircleOutlined />}
                  tono="alerta"
                />
              </Col>
            </Row>

            {resumen && resumen.solicitudesPendientes > 0 && (
              <Alert
                type="warning"
                showIcon
                title={
                  resumen.solicitudesPendientes === 1
                    ? "Hay 1 solicitud de contraseña pendiente."
                    : `Hay ${resumen.solicitudesPendientes} solicitudes de contraseña pendientes.`
                }
                action={<Link to="/solicitudes">Atender</Link>}
              />
            )}

            {/* la fila de arriba: lo q la consigna pide para el panel (proximas entregas, stock disponible y lo q vence pronto) */}
            <Row gutter={[16, 16]}>
              <Col xs={24} lg={8}>
                <SeccionPanel titulo="Próximas entregas pendientes">
                  {/* una agenda: cada entrega con su fecha de calendario, a quien va y cuanto falta */}
                  {cargando ? (
                    <Skeleton active paragraph={{ rows: 3 }} />
                  ) : resumen?.proximasEntregas.length ? (
                    <ul className="lista-entregas" aria-label="Próximas entregas pendientes">
                      {resumen.proximasEntregas.slice(0, EN_PANEL).map((entrega) => (
                        <li key={entrega._id} className="lista-entregas-item">
                          <BloqueFecha fecha={entrega.fecha} />
                          <Iniciales nombre={entrega.organizacion.nombre} fondo={TONOS.violeta.fondo} color={TONOS.violeta.texto} tamano={32} />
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
                  {resumen && (
                    <VerMas
                      mostrando={Math.min(resumen.proximasEntregas.length, EN_PANEL)}
                      total={resumen.entregasPendientes}
                      destino="/entregas"
                      que="entregas pendientes"
                    />
                  )}
                </SeccionPanel>
              </Col>
              <Col xs={24} lg={8}>
                <SeccionPanel titulo="Stock disponible">
                  {/* cuanto hay para entregar de cada producto, con su unidad (no se ordena por cantidad: kilos y litros no se comparan) */}
                  {cargando ? (
                    <Skeleton active paragraph={{ rows: 3 }} />
                  ) : resumen?.stock.productos.length ? (
                    <ul className="lista-lotes" aria-label="Stock disponible">
                      {resumen.stock.productos.slice(0, EN_PANEL).map((producto) => (
                        <li key={producto._id} className="lista-lotes-item">
                          <CirculoCategoria categoria={producto.categoria} />
                          <div className="lista-lotes-textos">
                            <span className="lista-lotes-nombre">{producto.nombre}</span>
                            <strong>{formatearCantidad(producto.disponible, producto.unidadMedida)}</strong>
                          </div>
                          {/* lo vencido no se puede entregar: aparte y en rojo, para q se vea q hay q descartarlo */}
                          {producto.vencido > 0 && (
                            <Etiqueta tono="rojo">{`Vencido: ${formatearCantidad(producto.vencido, producto.unidadMedida)}`}</Etiqueta>
                          )}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <Vacio texto="No hay stock cargado" />
                  )}
                  {resumen && (
                    <VerMas
                      mostrando={Math.min(resumen.stock.productos.length, EN_PANEL)}
                      total={resumen.stock.total}
                      destino="/stock"
                      que="stock disponible"
                    />
                  )}
                </SeccionPanel>
              </Col>
              <Col xs={24} lg={8}>
                <SeccionPanel titulo="Lotes que vencen en 7 días">
                  {/* alertas: el icono de la categoria, el producto, cuanto queda (lo importante, en negrita) y cuando vence */}
                  {cargando ? (
                    <Skeleton active paragraph={{ rows: 3 }} />
                  ) : resumen?.lotesPorVencer.length ? (
                    <ul className="lista-lotes" aria-label="Lotes que vencen en 7 días">
                      {resumen.lotesPorVencer.slice(0, EN_PANEL).map((lote) => {
                        return (
                          <li key={lote._id} className="lista-lotes-item">
                            <CirculoCategoria categoria={lote.producto.categoria} />
                            <div className="lista-lotes-textos">
                              <span className="lista-lotes-nombre">{lote.producto.nombre}</span>
                              <strong>{formatearCantidad(lote.cantidadDisponible, lote.producto.unidadMedida)}</strong>
                            </div>
                            <TagVencimiento fecha={lote.fechaVencimiento} />
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <Vacio texto="Ningún lote vence esta semana" />
                  )}
                  {resumen && (
                    <VerMas
                      mostrando={Math.min(resumen.lotesPorVencer.length, EN_PANEL)}
                      total={resumen.lotesPorVencer.length}
                      destino="/stock"
                      que="lotes por vencer"
                    />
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
          </>
        )}
      </div>
    </>
  );
}
