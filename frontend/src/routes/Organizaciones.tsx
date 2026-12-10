// listado de organizaciones q reciben las entregas (comedores, merenderos, etc)
// paginado y con busqueda del lado del back (useListadoPaginado, igual q donantes)
// permisos: todos ven, solo el coordinador crea, edita y borra (igual q en el back)
import { useState } from "react";
import { Alert, Button, Input, Popconfirm, Space, Table } from "antd";
import EncabezadoPagina from "../components/EncabezadoPagina";
import Vacio from "../components/Vacio";
import type { TableColumnsType } from "antd";
import { DeleteOutlined, EditOutlined, PlusOutlined } from "@ant-design/icons";
import FormularioOrganizacion from "../components/FormularioOrganizacion";
import { useAuth } from "../hooks/useAuth";
import { useListadoPaginado } from "../hooks/useListadoPaginado";
import { useValorDemorado } from "../hooks/useValorDemorado";
import { mensajeDeError, ROL } from "../services/auth";
import {
  eliminarOrganizacion,
  listarOrganizaciones,
  type FiltrosOrganizaciones,
  type Organizacion,
} from "../services/organizaciones";

// afuera del componente para q sea siempre la misma funcion (lo pide useListadoPaginado)
const cargarOrganizaciones = async (filtros: FiltrosOrganizaciones) => {
  const { organizaciones, total } = await listarOrganizaciones(filtros);
  return { items: organizaciones, total };
};

export default function Organizaciones() {
  const { usuario } = useAuth();
  const esCoordinador = usuario?.rol === ROL.COORDINADOR;

  const [textoBusqueda, setTextoBusqueda] = useState("");
  const busqueda = useValorDemorado(textoBusqueda.trim(), 300);
  const listado = useListadoPaginado(cargarOrganizaciones, { busqueda: busqueda || undefined });

  // null = cerrado, {} = nueva, { organizacion } = editar esa
  const [formulario, setFormulario] = useState<{ organizacion?: Organizacion } | null>(null);

  const borrar = async (organizacion: Organizacion) => {
    try {
      await eliminarOrganizacion(organizacion._id);
      listado.recargarTrasBorrar();
    } catch (e) {
      // ej 409: "No se puede borrar la organización porque tiene entregas registradas"
      listado.setError(mensajeDeError(e));
    }
  };

  // sin el "sorter" de antes: ordenaba solo la pagina q se ve, y con paginacion del back eso confunde
  // (la pagina 1 ordenada no son las organizaciones mas grandes de todas)
  const columnas: TableColumnsType<Organizacion> = [
    { title: "Nombre", dataIndex: "nombre" },
    { title: "Dirección", dataIndex: "direccion" },
    { title: "Teléfono", dataIndex: "telefono", render: (telefono?: string) => telefono ?? "-" },
    { title: "Personas asistidas", dataIndex: "personasAsistidas", align: "right" },
    ...(esCoordinador
      ? [
          {
            title: "Acciones",
            key: "acciones",
            render: (_: unknown, organizacion: Organizacion) => (
              <Space>
                <Button
                  size="small"
                  icon={<EditOutlined />}
                  aria-label={`Editar ${organizacion.nombre}`}
                  onClick={() => setFormulario({ organizacion })}
                >
                  Editar
                </Button>
                <Popconfirm
                  title={`¿Borrar ${organizacion.nombre}?`}
                  description="Esta acción no se puede deshacer."
                  okText="Sí, borrar"
                  cancelText="Cancelar"
                  okButtonProps={{ danger: true }}
                  onConfirm={() => borrar(organizacion)}
                >
                  <Button size="small" danger icon={<DeleteOutlined />} aria-label={`Borrar ${organizacion.nombre}`}>
                    Borrar
                  </Button>
                </Popconfirm>
              </Space>
            ),
          },
        ]
      : []),
  ];

  return (
    <>
      <EncabezadoPagina
        titulo="Organizaciones"
        descripcion={"Comedores, merenderos y hogares que reciben las entregas del banco."}
        ilustracion="organizaciones"
        acciones={
      esCoordinador && (
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setFormulario({})}>
          Nueva organización
        </Button>
      )
        }
      />

      <section className="hoja">
      <Input.Search
        placeholder="Buscar por nombre"
        aria-label="Buscar organización por nombre"
        allowClear
        value={textoBusqueda}
        onChange={(evento) => setTextoBusqueda(evento.target.value)}
        className="hoja-filtros"
        style={{ width: 260 }}
      />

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
        locale={{ emptyText: <Vacio texto="No hay organizaciones para mostrar" ayuda="Si buscaste algo, probá con otro nombre." /> }}
        rowKey="_id"
        scroll={{ x: "max-content" }}
        columns={columnas}
        dataSource={listado.items}
        loading={listado.cargando}
        pagination={{
          current: listado.pagina,
          pageSize: listado.limite,
          total: listado.total,
          showSizeChanger: false,
          showTotal: (total) => (total === 1 ? "1 organización" : `${total} organizaciones`),
          onChange: (nueva) => listado.setPagina(nueva),
        }}
      />

      {formulario && (
        <FormularioOrganizacion
          {...(formulario.organizacion ? { organizacion: formulario.organizacion } : {})}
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
