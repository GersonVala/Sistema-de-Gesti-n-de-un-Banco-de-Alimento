// catalogo de productos: lo q se puede donar y entregar (los lotes dicen de q producto son)
// paginado y con filtros del lado del back (useListadoPaginado)
// permisos: todos ven, solo el coordinador arma el catalogo (igual q en el back)
import { useState } from "react";
import { Alert, Button, Input, Select, Space } from "antd";
import EncabezadoPagina from "../components/EncabezadoPagina";
import AccionesRegistro from "../components/AccionesRegistro";
import Dato from "../components/Dato";
import Grilla from "../components/Grilla";
import Tarjeta from "../components/Tarjeta";
import TagCategoria from "../components/TagCategoria";
import Vacio from "../components/Vacio";
import { ColumnWidthOutlined, PlusOutlined } from "@ant-design/icons";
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

      <Grilla
        etiqueta="Productos"
        items={listado.items}
        clave={(producto) => producto._id}
        cargando={listado.cargando}
        total={listado.total}
        pagina={listado.pagina}
        limite={listado.limite}
        onPagina={listado.setPagina}
        textoTotal={(total) => (total === 1 ? "1 producto" : `${total} productos`)}
        vacio={<Vacio texto="No hay productos para mostrar" ayuda="Si buscaste o filtraste, probá sacando el filtro." />}
        anchoMinimo={220}
      >
        {(producto) => (
          <Tarjeta
            titulo={producto.nombre}
            subtitulo={<TagCategoria categoria={producto.categoria} />}
              acciones={
                esCoordinador && (
                  <AccionesRegistro
                    nombre={producto.nombre}
                    preguntaBorrar={`¿Borrar ${producto.nombre}?`}
                    onEditar={() => setFormulario({ producto })}
                    onBorrar={() => borrar(producto)}
                  />
                )
              }
          >
            {/* la unidad en la q se cuenta su stock */}
            <Dato icono={<ColumnWidthOutlined />}>{TEXTO_UNIDAD_MEDIDA[producto.unidadMedida]}</Dato>
          </Tarjeta>
        )}
      </Grilla>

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
