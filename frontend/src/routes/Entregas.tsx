// entregas a las organizaciones: paginado y filtrado por el back (useListadoPaginado)
// cada fila se despliega y muestra de q lote sale cada producto
// permisos: todos ven. el coordinador arma entregas y cambia el estado de las pendientes
import { useState } from "react";
import { useLocation } from "react-router-dom";
import { Alert, Button, DatePicker, Segmented, Table } from "antd";
import EncabezadoPagina from "../components/EncabezadoPagina";
import Vacio from "../components/Vacio";
import type { TableColumnsType } from "antd";
import { PlusOutlined } from "@ant-design/icons";
import AccionesEntrega from "../components/AccionesEntrega";
import BotonExpandir from "../components/BotonExpandir";
import FechaCorta from "../components/FechaCorta";
import FormularioEntrega from "../components/FormularioEntrega";
import ItemsDeEntrega from "../components/ItemsDeEntrega";
import SelectConBusqueda from "../components/SelectConBusqueda";
import { useAuth } from "../hooks/useAuth";
import { useListadoPaginado } from "../hooks/useListadoPaginado";
import { mensajeDeError, ROL } from "../services/auth";
import {
  cambiarEstadoEntrega,
  ESTADO_ENTREGA,
  listarEntregas,
  TEXTO_ESTADO_ENTREGA,
  type EstadoEntrega,
  type FiltrosEntregas,
  type ResumenEntrega,
} from "../services/entregas";
import { listarOrganizaciones, type Organizacion } from "../services/organizaciones";
import { aFechaApi } from "../utils/fechas";
import { TONO_ESTADO_ENTREGA } from "../utils/colores";
import Etiqueta from "../components/Etiqueta";
import BarraHerramientas from "../components/BarraHerramientas";
import EsqueletoListado from "../components/EsqueletoListado";

// afuera del componente para q sean siempre las mismas funciones
const cargarEntregas = async (filtros: FiltrosEntregas) => {
  const { entregas, total } = await listarEntregas(filtros);
  return { items: entregas, total };
};
const buscarOrganizaciones = async (texto: string) =>
  (await listarOrganizaciones({ pagina: 1, limite: 20, ...(texto ? { busqueda: texto } : {}) })).organizaciones;
const opcionOrganizacion = (o: Organizacion) => ({ value: o._id, label: o.nombre });

// el filtro de estado, en plural (es "ver las pendientes"); "TODAS" = sin filtro
const OPCIONES_ESTADO: { value: EstadoEntrega | "TODAS"; label: string }[] = [
  { value: "TODAS", label: "Todas" },
  { value: "PENDIENTE", label: "Pendientes" },
  { value: "ENTREGADA", label: "Entregadas" },
  { value: "CANCELADA", label: "Canceladas" },
];

export default function Entregas() {
  const { usuario } = useAuth();
  const esCoordinador = usuario?.rol === ROL.COORDINADOR;

  const [organizacion, setOrganizacion] = useState<string | undefined>(undefined);
  const [estado, setEstado] = useState<EstadoEntrega | undefined>(undefined);
  const [rango, setRango] = useState<{ desde: string; hasta: string } | undefined>(undefined);
  const listado = useListadoPaginado(cargarEntregas, { organizacion, estado, ...rango });
  // si llega desde un boton del panel ("Registrar donación", "Nueva entrega"), el formulario ya arranca abierto
  const location = useLocation();
  const [armando, setArmando] = useState(() => (location.state as { nuevo?: boolean } | null)?.nuevo === true);

  const cambiarEstado = async (entrega: ResumenEntrega, nuevo: "ENTREGADA" | "CANCELADA") => {
    try {
      await cambiarEstadoEntrega(entrega._id, nuevo);
      listado.recargar();
    } catch (e) {
      // ej 409: otro coordinador ya la cambio
      listado.setError(mensajeDeError(e));
    }
  };

  const columnas: TableColumnsType<ResumenEntrega> = [
    { title: "Organización", key: "organizacion", render: (_, entrega) => entrega.organizacion.nombre },
    { title: "Fecha", dataIndex: "fecha", render: (fecha: string) => <FechaCorta fecha={fecha} /> },
    {
      title: "Estado",
      dataIndex: "estado",
      render: (valor: EstadoEntrega) => <Etiqueta tono={TONO_ESTADO_ENTREGA[valor]}>{TEXTO_ESTADO_ENTREGA[valor]}</Etiqueta>,
    },
    { title: "Productos", dataIndex: "cantidadProductos" },
    ...(esCoordinador
      ? [
          {
            title: "Acciones",
            key: "acciones",
            // solo las pendientes: entregada y cancelada son estados finales
            render: (_: unknown, entrega: ResumenEntrega) =>
              entrega.estado === ESTADO_ENTREGA.PENDIENTE && (
                <AccionesEntrega
                  nombre={entrega.organizacion.nombre}
                  onEntregada={() => cambiarEstado(entrega, "ENTREGADA")}
                  onCancelar={() => cambiarEstado(entrega, "CANCELADA")}
                />
              ),
          },
        ]
      : []),
  ];

  return (
    <>
      <EncabezadoPagina
        titulo="Entregas"
        ilustracion="entregas"
        seccion="Distribución"
        acciones={
      esCoordinador && (
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setArmando(true)}>
          Nueva entrega
        </Button>
      )
        }
      />

      <section className="hoja">
      <BarraHerramientas total={listado.total} cargando={listado.cargando} textoTotal={(total) => (total === 1 ? "1 entrega" : `${total} entregas`)}>
        <SelectConBusqueda
          buscar={buscarOrganizaciones}
          aOpcion={opcionOrganizacion}
          value={organizacion}
          onChange={setOrganizacion}
          placeholder="Todas las organizaciones"
          allowClear
          aria-label="Filtrar por organización"
          style={{ width: 260 }}
        />
        {/* los estados a la vista: se pasa de uno a otro con un toque (es el mismo filtro q antes) */}
        <Segmented<EstadoEntrega | "TODAS">
          aria-label="Filtrar por estado"
          options={OPCIONES_ESTADO}
          value={estado ?? "TODAS"}
          onChange={(valor) => setEstado(valor === "TODAS" ? undefined : valor)}
        />
        <DatePicker.RangePicker
          format="DD/MM/YYYY"
          placeholder={["Fecha desde", "Fecha hasta"]}
          onChange={(fechas) =>
            setRango(fechas?.[0] && fechas[1] ? { desde: aFechaApi(fechas[0]), hasta: aFechaApi(fechas[1]) } : undefined)
          }
        />
      </BarraHerramientas>

      {listado.error && (
        <Alert
          type="error"
          showIcon
          title={listado.error}
          closable
          onClose={() => listado.setError(null)}
          style={{ marginBottom: 16 }}
        />
      )}

      <Table
        locale={{ emptyText: listado.cargando ? <EsqueletoListado forma="tabla" /> : <Vacio texto="No hay entregas para mostrar" ayuda="Si filtraste por estado o fechas, probá sacando el filtro." /> }}
        rowKey="_id"
        scroll={{ x: "max-content" }}
        columns={columnas}
        dataSource={listado.items}
        loading={listado.cargando && listado.items.length > 0}
        expandable={{
          expandedRowRender: (entrega) => <ItemsDeEntrega id={entrega._id} />,
          expandIcon: ({ expanded, onExpand, record }) => (
            <BotonExpandir
              abierto={expanded}
              texto={`los productos de ${record.organizacion.nombre}`}
              onClick={(e) => onExpand(record, e)}
            />
          ),
        }}
        pagination={{
          current: listado.pagina,
          pageSize: listado.limite,
          total: listado.total,
          showSizeChanger: false,
          onChange: (nueva) => listado.setPagina(nueva),
        }}
      />

      {armando && (
        <FormularioEntrega
          onCerrar={() => setArmando(false)}
          onGuardado={() => {
            setArmando(false);
            listado.recargar();
          }}
        />
      )}
      </section>
    </>
  );
}
