// listado de donantes con paginacion y filtros DEL LADO DEL BACK (lo pide la consigna en al menos un listado)
// la pantalla no guarda "todos los donantes": guarda q pagina, q tipo y q busqueda se esta mirando,
// y cada vez q cambia alguna de esas cosas le pide al back esa pagina (eso lo hace useListadoPaginado)
import { useState } from "react";
import { Alert, Button, Input, Popconfirm, Select, Space, Table, Tag } from "antd";
import EncabezadoPagina from "../components/EncabezadoPagina";
import Vacio from "../components/Vacio";
import type { TableColumnsType } from "antd";
import { DeleteOutlined, EditOutlined, PlusOutlined } from "@ant-design/icons";
import FormularioDonante from "../components/FormularioDonante";
import { useAuth } from "../hooks/useAuth";
import { useListadoPaginado } from "../hooks/useListadoPaginado";
import { useValorDemorado } from "../hooks/useValorDemorado";
import { mensajeDeError, ROL } from "../services/auth";
import {
  eliminarDonante,
  listarDonantes,
  OPCIONES_TIPO_DONANTE,
  TEXTO_TIPO_DONANTE,
  TIPO_DONANTE,
  type Donante,
  type FiltrosDonantes,
  type TipoDonante,
} from "../services/donantes";

// como pedir una pagina de donantes, en el formato q espera useListadoPaginado ({ items, total })
// esta AFUERA del componente para q sea siempre la misma funcion (si no, el hook pediria en cada render)
const cargarDonantes = async (filtros: FiltrosDonantes) => {
  const { donantes, total } = await listarDonantes(filtros);
  return { items: donantes, total };
};

export default function Donantes() {
  const { usuario } = useAuth();
  // editar y borrar son solo del coordinador (igual q en el back, q es el q de verdad lo impide)
  const esCoordinador = usuario?.rol === ROL.COORDINADOR;

  // los filtros q elige la persona
  const [tipo, setTipo] = useState<TipoDonante | undefined>(undefined);
  const [textoBusqueda, setTextoBusqueda] = useState("");
  // la busqueda q de verdad se manda: espera 300ms sin cambios (asi no hay un pedido por letra)
  const busqueda = useValorDemorado(textoBusqueda.trim(), 300);

  // la pagina, los datos, el cargando y el error los maneja el hook
  // si cambian los filtros, el hook vuelve solo a la pagina 1. "|| undefined" = una busqueda vacia no se manda
  const listado = useListadoPaginado(cargarDonantes, { tipo, busqueda: busqueda || undefined });

  // el formulario: null = cerrado, {} = nuevo donante, { donante } = editar ese donante
  const [formulario, setFormulario] = useState<{ donante?: Donante } | null>(null);

  const borrar = async (donante: Donante) => {
    try {
      await eliminarDonante(donante._id);
      listado.recargarTrasBorrar();
    } catch (e) {
      // ej 409: "No se puede borrar el donante porque tiene donaciones registradas"
      listado.setError(mensajeDeError(e));
    }
  };

  const columnas: TableColumnsType<Donante> = [
    { title: "Nombre", dataIndex: "nombre" },
    {
      title: "Tipo",
      dataIndex: "tipo",
      render: (valor: TipoDonante) => (
        <Tag color={valor === TIPO_DONANTE.EMPRESA ? "blue" : "green"}>{TEXTO_TIPO_DONANTE[valor]}</Tag>
      ),
    },
    // si no tiene email o telefono muestro un guion (son opcionales)
    { title: "Email", dataIndex: "email", render: (email?: string) => email ?? "-" },
    { title: "Teléfono", dataIndex: "telefono", render: (telefono?: string) => telefono ?? "-" },
    // la columna de acciones solo existe para el coordinador
    ...(esCoordinador
      ? [
          {
            title: "Acciones",
            key: "acciones",
            render: (_: unknown, donante: Donante) => (
              <Space>
                {/* aria-label con el nombre: el lector de pantalla dice "Editar Supermercado Día" y no "Editar" 10 veces */}
                <Button
                  size="small"
                  icon={<EditOutlined />}
                  aria-label={`Editar ${donante.nombre}`}
                  onClick={() => setFormulario({ donante })}
                >
                  Editar
                </Button>
                {/* Popconfirm = pregunta antes de borrar. si onConfirm devuelve una promesa, el boton muestra el spinner */}
                <Popconfirm
                  title={`¿Borrar a ${donante.nombre}?`}
                  description="Esta acción no se puede deshacer."
                  okText="Sí, borrar"
                  cancelText="Cancelar"
                  okButtonProps={{ danger: true }}
                  onConfirm={() => borrar(donante)}
                >
                  <Button size="small" danger icon={<DeleteOutlined />} aria-label={`Borrar ${donante.nombre}`}>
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
        titulo="Donantes"
        descripcion={"Personas, empresas e instituciones que donan alimentos al banco."}
        ilustracion="donantes"
        acciones={
      <Button type="primary" icon={<PlusOutlined />} onClick={() => setFormulario({})}>
        Nuevo donante
      </Button>
        }
      />

      <section className="hoja">
      {/* filtros. al cambiar cualquiera, el hook vuelve a la pagina 1 */}
      <Space wrap className="hoja-filtros">
        <Input.Search
          placeholder="Buscar por nombre"
          aria-label="Buscar donante por nombre"
          allowClear
          value={textoBusqueda}
          onChange={(evento) => setTextoBusqueda(evento.target.value)}
          style={{ width: 260 }}
        />
        <Select<TipoDonante>
          aria-label="Filtrar por tipo"
          placeholder="Todos los tipos"
          allowClear
          options={OPCIONES_TIPO_DONANTE}
          value={tipo}
          onChange={(valor) => setTipo(valor)}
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

      {/* pagination con current y total = paginacion "controlada": la tabla no corta los datos, solo muestra
          los numeros de pagina con el total q dio el back, y al tocar uno me avisa (onChange) */}
      <Table
        locale={{ emptyText: <Vacio texto="No hay donantes para mostrar" ayuda="Si buscaste o filtraste, probá sacando el filtro." /> }}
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
          showTotal: (total) => (total === 1 ? "1 donante" : `${total} donantes`),
          onChange: (nueva) => listado.setPagina(nueva),
        }}
      />

      {/* el formulario solo existe mientras esta abierto: al cerrarlo se descarta (y la proxima vez arranca limpio) */}
      {formulario && (
        <FormularioDonante
          {...(formulario.donante ? { donante: formulario.donante } : {})}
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
