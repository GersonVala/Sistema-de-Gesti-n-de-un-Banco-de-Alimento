// catalogo de productos: lo q se puede donar y entregar (los lotes dicen de q producto son)
// paginado y con filtros del lado del back (useListadoPaginado)
// permisos: todos ven, solo el coordinador arma el catalogo (igual q en el back)
import { useState } from "react";
import { Alert, Button, Input, Popconfirm, Select, Space, Table } from "antd";
import EncabezadoPagina from "../components/EncabezadoPagina";
import TagCategoria from "../components/TagCategoria";
import Vacio from "../components/Vacio";
import type { TableColumnsType } from "antd";
import { DeleteOutlined, EditOutlined, PlusOutlined } from "@ant-design/icons";
import FormularioProducto from "../components/FormularioProducto";
import { useAuth } from "../hooks/useAuth";
import { useListadoPaginado } from "../hooks/useListadoPaginado";
import { useValorDemorado } from "../hooks/useValorDemorado";
import { mensajeDeError, ROL } from "../services/auth";
import {
  eliminarProducto,
  listarProductos,
  OPCIONES_CATEGORIA,
  TEXTO_UNIDAD_MEDIDA,
  type CategoriaProducto,
  type FiltrosProductos,
  type Producto,
  type UnidadMedida,
} from "../services/productos";

// afuera del componente para q sea siempre la misma funcion (lo pide useListadoPaginado)
const cargarProductos = async (filtros: FiltrosProductos) => {
  const { productos, total } = await listarProductos(filtros);
  return { items: productos, total };
};

export default function Productos() {
  const { usuario } = useAuth();
  const esCoordinador = usuario?.rol === ROL.COORDINADOR;

  const [categoria, setCategoria] = useState<CategoriaProducto | undefined>(undefined);
  const [textoBusqueda, setTextoBusqueda] = useState("");
  const busqueda = useValorDemorado(textoBusqueda.trim(), 300);
  const listado = useListadoPaginado(cargarProductos, { categoria, busqueda: busqueda || undefined });

  // null = cerrado, {} = nuevo, { producto } = editar ese
  const [formulario, setFormulario] = useState<{ producto?: Producto } | null>(null);

  const borrar = async (producto: Producto) => {
    try {
      await eliminarProducto(producto._id);
      listado.recargarTrasBorrar();
    } catch (e) {
      // ej 409: "No se puede borrar el producto porque tiene lotes registrados"
      listado.setError(mensajeDeError(e));
    }
  };

  const columnas: TableColumnsType<Producto> = [
    { title: "Nombre", dataIndex: "nombre" },
    { title: "Categoría", dataIndex: "categoria", render: (valor: CategoriaProducto) => <TagCategoria categoria={valor} /> },
    { title: "Unidad", dataIndex: "unidadMedida", render: (valor: UnidadMedida) => TEXTO_UNIDAD_MEDIDA[valor] },
    ...(esCoordinador
      ? [
          {
            title: "Acciones",
            key: "acciones",
            render: (_: unknown, producto: Producto) => (
              <Space>
                <Button
                  size="small"
                  icon={<EditOutlined />}
                  aria-label={`Editar ${producto.nombre}`}
                  onClick={() => setFormulario({ producto })}
                >
                  Editar
                </Button>
                <Popconfirm
                  title={`¿Borrar ${producto.nombre}?`}
                  description="Esta acción no se puede deshacer."
                  okText="Sí, borrar"
                  cancelText="Cancelar"
                  okButtonProps={{ danger: true }}
                  onConfirm={() => borrar(producto)}
                >
                  <Button size="small" danger icon={<DeleteOutlined />} aria-label={`Borrar ${producto.nombre}`}>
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
        titulo="Productos"
        descripcion={"El catálogo de lo que se recibe y se entrega, con su categoría y su unidad de medida."}
        ilustracion="productos"
        acciones={
      esCoordinador && (
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setFormulario({})}>
          Nuevo producto
        </Button>
      )
        }
      />

      <section className="hoja">
      <Space wrap className="hoja-filtros">
        <Input.Search
          placeholder="Buscar por nombre"
          aria-label="Buscar producto por nombre"
          allowClear
          value={textoBusqueda}
          onChange={(evento) => setTextoBusqueda(evento.target.value)}
          style={{ width: 260 }}
        />
        <Select<CategoriaProducto>
          aria-label="Filtrar por categoría"
          placeholder="Todas las categorías"
          allowClear
          options={OPCIONES_CATEGORIA}
          value={categoria}
          onChange={(valor) => setCategoria(valor)}
          style={{ width: 200 }}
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
        locale={{ emptyText: <Vacio texto="No hay productos para mostrar" ayuda="Si buscaste o filtraste, probá sacando el filtro." /> }}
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
          showTotal: (total) => (total === 1 ? "1 producto" : `${total} productos`),
          onChange: (nueva) => listado.setPagina(nueva),
        }}
      />

      {formulario && (
        <FormularioProducto
          {...(formulario.producto ? { producto: formulario.producto } : {})}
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
