// el stock: cuanto hay de cada producto, separando lo vencido (q no se puede entregar)
// solo lectura y para todos: el stock cambia solo con donaciones y entregas
import { useState } from "react";
import { Alert, Button, Input, Select, Table, Typography } from "antd";
import { PlusOutlined } from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import EncabezadoPagina from "../components/EncabezadoPagina";
import TagCategoria from "../components/TagCategoria";
import Vacio from "../components/Vacio";
import type { TableColumnsType } from "antd";
import AvisoPorVencer from "../components/AvisoPorVencer";
import TagVencimiento from "../components/TagVencimiento";
import { useListadoPaginado } from "../hooks/useListadoPaginado";
import { useValorDemorado } from "../hooks/useValorDemorado";
import { formatearCantidad, OPCIONES_CATEGORIA, type CategoriaProducto } from "../services/productos";
import { listarStock, type FiltrosStock, type StockProducto } from "../services/stock";
import BarraHerramientas from "../components/BarraHerramientas";
import EsqueletoListado from "../components/EsqueletoListado";

// afuera del componente para q sea siempre la misma funcion (lo pide useListadoPaginado)
const cargarStock = async (filtros: FiltrosStock) => {
  const { stock, total } = await listarStock(filtros);
  return { items: stock, total };
};

const COLUMNAS: TableColumnsType<StockProducto> = [
  { title: "Producto", dataIndex: "nombre" },
  { title: "Categoría", dataIndex: "categoria", render: (valor: CategoriaProducto) => <TagCategoria categoria={valor} /> },
  { title: "Disponible", key: "disponible", render: (_, p) => formatearCantidad(p.disponible, p.unidadMedida) },
  {
    title: "Vencido",
    key: "vencido",
    // en rojo para q se vea q hay q descartarlo. si no hay, una raya gris (y no "0 kg", q distrae)
    render: (_, p) =>
      p.vencido > 0 ? (
        <Typography.Text type="danger">{formatearCantidad(p.vencido, p.unidadMedida)}</Typography.Text>
      ) : (
        <span className="dato-faltante">
          <span aria-hidden="true">—</span>
          <span className="solo-lector">Nada vencido</span>
        </span>
      ),
  },
  {
    title: "Próximo vencimiento",
    dataIndex: "proximoVencimiento",
    render: (fecha: string | null) => <TagVencimiento fecha={fecha} />,
  },
];

export default function Stock() {
  const [categoria, setCategoria] = useState<CategoriaProducto | undefined>(undefined);
  const [textoBusqueda, setTextoBusqueda] = useState("");
  const busqueda = useValorDemorado(textoBusqueda.trim(), 300);
  const listado = useListadoPaginado(cargarStock, { categoria, busqueda: busqueda || undefined });
  const navigate = useNavigate();

  return (
    <>
      <EncabezadoPagina
        titulo="Stock"
        ilustracion="stock"
        seccion="Donaciones"
        // el stock sube con las donaciones: el atajo abre el formulario de la pantalla de donaciones
        acciones={
          <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate("/donaciones", { state: { nuevo: true } })}>
            Registrar donación
          </Button>
        }
      />

      <section className="hoja">
      <AvisoPorVencer />

      <BarraHerramientas total={listado.total} cargando={listado.cargando} textoTotal={(total) => (total === 1 ? "1 producto" : `${total} productos`)}>
        <Input.Search
          placeholder="Buscar por producto"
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
        rowKey="_id"
        scroll={{ x: "max-content" }}
        columns={COLUMNAS}
        dataSource={listado.items}
        loading={listado.cargando && listado.items.length > 0}
        locale={{ emptyText: listado.cargando ? <EsqueletoListado forma="tabla" /> : <Vacio texto="No hay stock cargado" ayuda="El stock aparece al registrar donaciones." /> }}
        pagination={{
          current: listado.pagina,
          pageSize: listado.limite,
          total: listado.total,
          showSizeChanger: false,
          onChange: (nueva) => listado.setPagina(nueva),
        }}
      />
      </section>
    </>
  );
}
