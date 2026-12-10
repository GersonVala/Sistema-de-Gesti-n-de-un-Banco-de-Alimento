// campañas de recoleccion: paginado y filtrado por el back (useListadoPaginado)
// permisos: el coordinador ve todas y las maneja. el voluntario ve SOLO las suyas ("Mis campañas") y no edita
import { useState } from "react";
import { Alert, Button, Flex, Input, Popconfirm, Select, Space, Table, Tag, Typography } from "antd";
import EncabezadoPagina from "../components/EncabezadoPagina";
import Vacio from "../components/Vacio";
import type { TableColumnsType } from "antd";
import { DeleteOutlined, EditOutlined, PlusOutlined } from "@ant-design/icons";
import FormularioCampania from "../components/FormularioCampania";
import { useAuth } from "../hooks/useAuth";
import { useListadoPaginado } from "../hooks/useListadoPaginado";
import { useValorDemorado } from "../hooks/useValorDemorado";
import { mensajeDeError, ROL } from "../services/auth";
import {
  eliminarCampania,
  estadoCampania,
  listarCampanias,
  OPCIONES_ESTADO_CAMPANIA,
  TEXTO_ESTADO_CAMPANIA,
  type Campania,
  type EstadoCampania,
  type FiltrosCampanias,
  type Voluntario,
} from "../services/campanias";
import { formatearFecha } from "../utils/fechas";

// "default" = gris en antd
const COLOR_ESTADO: Record<EstadoCampania, string> = {
  PROXIMA: "blue",
  EN_CURSO: "green",
  FINALIZADA: "default",
};

// afuera del componente para q sea siempre la misma funcion (lo pide useListadoPaginado)
const cargarCampanias = async (filtros: FiltrosCampanias) => {
  const { campanias, total } = await listarCampanias(filtros);
  return { items: campanias, total };
};

// una campaña de un dia muestra una sola fecha
function textoFechas({ fechaInicio, fechaFin }: Campania): string {
  return fechaInicio === fechaFin ? formatearFecha(fechaInicio) : `${formatearFecha(fechaInicio)} al ${formatearFecha(fechaFin)}`;
}

export default function Campanias() {
  const { usuario } = useAuth();
  const esCoordinador = usuario?.rol === ROL.COORDINADOR;

  const [textoBusqueda, setTextoBusqueda] = useState("");
  const busqueda = useValorDemorado(textoBusqueda.trim(), 300);
  const [estado, setEstado] = useState<EstadoCampania | undefined>(undefined);
  const listado = useListadoPaginado(cargarCampanias, { estado, busqueda: busqueda || undefined });

  // null = cerrado, {} = nueva, { campania } = editar esa
  const [formulario, setFormulario] = useState<{ campania?: Campania } | null>(null);

  const borrar = async (campania: Campania) => {
    try {
      await eliminarCampania(campania._id);
      listado.recargarTrasBorrar();
    } catch (e) {
      listado.setError(mensajeDeError(e));
    }
  };

  const columnas: TableColumnsType<Campania> = [
    {
      title: "Nombre",
      dataIndex: "nombre",
      // la descripcion es opcional: si esta, va abajo del nombre en gris
      render: (nombre: string, campania) => (
        <>
          <div>{nombre}</div>
          {campania.descripcion && <Typography.Text type="secondary">{campania.descripcion}</Typography.Text>}
        </>
      ),
    },
    { title: "Lugar", dataIndex: "lugar" },
    { title: "Fechas", key: "fechas", render: (_, campania) => textoFechas(campania) },
    {
      title: "Estado",
      key: "estado",
      render: (_, campania) => {
        const valor = estadoCampania(campania);
        return <Tag color={COLOR_ESTADO[valor]}>{TEXTO_ESTADO_CAMPANIA[valor]}</Tag>;
      },
    },
    {
      title: "Voluntarios",
      dataIndex: "voluntarios",
      render: (voluntarios: Voluntario[]) =>
        voluntarios.length === 0 ? (
          <Typography.Text type="secondary">Sin voluntarios</Typography.Text>
        ) : (
          <Flex wrap gap={4}>
            {voluntarios.map((voluntario) => (
              <Tag key={voluntario._id}>{voluntario.nombre}</Tag>
            ))}
          </Flex>
        ),
    },
    ...(esCoordinador
      ? [
          {
            title: "Acciones",
            key: "acciones",
            render: (_: unknown, campania: Campania) => (
              <Space>
                <Button
                  size="small"
                  icon={<EditOutlined />}
                  aria-label={`Editar ${campania.nombre}`}
                  onClick={() => setFormulario({ campania })}
                >
                  Editar
                </Button>
                <Popconfirm
                  title={`¿Borrar ${campania.nombre}?`}
                  description="Esta acción no se puede deshacer."
                  okText="Sí, borrar"
                  cancelText="Cancelar"
                  okButtonProps={{ danger: true }}
                  onConfirm={() => borrar(campania)}
                >
                  <Button size="small" danger icon={<DeleteOutlined />} aria-label={`Borrar ${campania.nombre}`}>
                    Borrar
                  </Button>
                </Popconfirm>
              </Space>
            ),
          },
        ]
      : []),
  ];

  const sinFiltros = !estado && !busqueda;

  return (
    <>
      <EncabezadoPagina
        titulo={esCoordinador ? "Campañas" : "Mis campañas"}
        descripcion={esCoordinador
            ? "Colectas y recolecciones, con su lugar, sus fechas y los voluntarios asignados."
            : "Las colectas y recolecciones en las que estás asignado."}
        ilustracion="campanias"
        acciones={
      esCoordinador && (
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setFormulario({})}>
          Nueva campaña
        </Button>
      )
        }
      />

      <section className="hoja">
      <Space wrap className="hoja-filtros">
        <Input.Search
          placeholder="Buscar por nombre"
          aria-label="Buscar campaña por nombre"
          allowClear
          value={textoBusqueda}
          onChange={(evento) => setTextoBusqueda(evento.target.value)}
          style={{ width: 260 }}
        />
        <Select<EstadoCampania>
          aria-label="Filtrar por estado"
          placeholder="Todos los estados"
          allowClear
          options={OPCIONES_ESTADO_CAMPANIA}
          value={estado}
          onChange={(valor) => setEstado(valor)}
          style={{ width: 180 }}
        />
      </Space>

      {listado.error && (
        <Alert
          type="error"
          showIcon
          role="alert"
          title={listado.error}
          closable
          onClose={() => listado.setError(null)}
          style={{ marginBottom: 16 }}
        />
      )}

      <Table
        rowKey="_id"
        scroll={{ x: "max-content" }}
        columns={columnas}
        dataSource={listado.items}
        loading={listado.cargando}
        // al voluntario sin campañas se le explica por q no ve nada
        locale={{
          emptyText:
            !esCoordinador && sinFiltros ? (
              <Vacio texto="No estás asignado a ninguna campaña" ayuda="Cuando un coordinador te asigne a una, aparece acá." />
            ) : (
              <Vacio texto="No hay campañas para mostrar" ayuda="Si buscaste o filtraste, probá sacando el filtro." />
            ),
        }}
        pagination={{
          current: listado.pagina,
          pageSize: listado.limite,
          total: listado.total,
          showSizeChanger: false,
          showTotal: (total) => (total === 1 ? "1 campaña" : `${total} campañas`),
          onChange: (nueva) => listado.setPagina(nueva),
        }}
      />

      {formulario && (
        <FormularioCampania
          {...(formulario.campania ? { campania: formulario.campania } : {})}
          onCerrar={() => setFormulario(null)}
          onGuardado={() => {
            setFormulario(null);
            listado.recargar();
          }}
        />
      )}
      </section>
    </>
  );
}
