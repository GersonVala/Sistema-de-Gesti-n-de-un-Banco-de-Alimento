// donaciones recibidas: paginado y filtrado por el back (useListadoPaginado)
// cada fila se despliega y muestra sus lotes (se piden al back recien ahi)
// permisos: todos ven y todos registran (es la tarea diaria del voluntario)
import { useState } from "react";
import { useLocation } from "react-router-dom";
import { Alert, Button, DatePicker, Table, Tag } from "antd";
import EncabezadoPagina from "../components/EncabezadoPagina";
import Vacio from "../components/Vacio";
import type { TableColumnsType } from "antd";
import { CloseOutlined, PlusOutlined } from "@ant-design/icons";
import FormularioDonacion from "../components/FormularioDonacion";
import LotesDeDonacion from "../components/LotesDeDonacion";
import SelectConBusqueda from "../components/SelectConBusqueda";
import TagVencimiento from "../components/TagVencimiento";
import { useListadoPaginado } from "../hooks/useListadoPaginado";
import { listarDonaciones, type CampaniaDeDonacion, type FiltrosDonaciones, type ResumenDonacion } from "../services/donaciones";
import { listarDonantes, type Donante } from "../services/donantes";
import { aFechaApi } from "../utils/fechas";
import BotonExpandir from "../components/BotonExpandir";
import FechaCorta from "../components/FechaCorta";
import BarraHerramientas from "../components/BarraHerramientas";
import EsqueletoListado from "../components/EsqueletoListado";

// afuera del componente para q sean siempre las mismas funciones
const cargarDonaciones = async (filtros: FiltrosDonaciones) => {
  const { donaciones, total } = await listarDonaciones(filtros);
  return { items: donaciones, total };
};
const buscarDonantes = async (texto: string) =>
  (await listarDonantes({ pagina: 1, limite: 20, ...(texto ? { busqueda: texto } : {}) })).donantes;
const opcionDonante = (d: Donante) => ({ value: d._id, label: d.nombre });

const COLUMNAS: TableColumnsType<ResumenDonacion> = [
  { title: "Donante", key: "donante", render: (_, donacion) => donacion.donante.nombre },
  {
    title: "Campaña",
    key: "campania",
    // sin campaña: una raya a la vista y el texto para el lector de pantalla (igual q en las tarjetas)
    render: (_, donacion) =>
      donacion.campania ? (
        donacion.campania.nombre
      ) : (
        <>
          <span aria-hidden="true">—</span>
          <span className="solo-lector">Sin campaña</span>
        </>
      ),
  },
  { title: "Fecha de ingreso", dataIndex: "fechaIngreso", render: (fecha: string) => <FechaCorta fecha={fecha} /> },
  { title: "Lotes", dataIndex: "cantidadLotes" },
  {
    title: "Próximo vencimiento",
    dataIndex: "proximoVencimiento",
    render: (fecha: string | null) => <TagVencimiento fecha={fecha} />,
  },
];

export default function Donaciones() {
  const [donante, setDonante] = useState<string | undefined>(undefined);
  const [rango, setRango] = useState<{ desde: string; hasta: string } | undefined>(undefined);
  // lo q manda otra pantalla al navegar: el panel ({ nuevo: true }) o una campaña ({ campania })
  const location = useLocation();
  const estado = location.state as { nuevo?: boolean; campania?: CampaniaDeDonacion } | null;
  // si llega desde una campaña ("2 donaciones recibidas"), arranca filtrada por esa campaña
  const [campania, setCampania] = useState<CampaniaDeDonacion | undefined>(() => estado?.campania);
  const listado = useListadoPaginado(cargarDonaciones, { donante, campania: campania?._id, ...rango });
  // si llega desde un boton del panel ("Registrar donación", "Nueva entrega"), el formulario ya arranca abierto
  const [registrando, setRegistrando] = useState(() => estado?.nuevo === true);

  return (
    <>
      <EncabezadoPagina
        titulo="Donaciones recibidas"
        ilustracion="donaciones"
        seccion="Donaciones"
        acciones={
      <Button type="primary" icon={<PlusOutlined />} onClick={() => setRegistrando(true)}>
        Registrar donación
      </Button>
        }
      />

      <section className="hoja">
      <BarraHerramientas total={listado.total} cargando={listado.cargando} textoTotal={(total) => (total === 1 ? "1 donación" : `${total} donaciones`)}>
        <SelectConBusqueda
          buscar={buscarDonantes}
          aOpcion={opcionDonante}
          value={donante}
          onChange={setDonante}
          placeholder="Todos los donantes"
          allowClear
          aria-label="Filtrar por donante"
          style={{ width: 260 }}
        />
        {/* rango de fechas de ingreso, los dos dias incluidos */}
        <DatePicker.RangePicker
          format="DD/MM/YYYY"
          placeholder={["Ingreso desde", "Ingreso hasta"]}
          onChange={(fechas) =>
            setRango(fechas?.[0] && fechas[1] ? { desde: aFechaApi(fechas[0]), hasta: aFechaApi(fechas[1]) } : undefined)
          }
        />
        {campania && (
          <Tag closable closeIcon={<CloseOutlined aria-label="Quitar el filtro de campaña" />} onClose={() => setCampania(undefined)}>
            {`Campaña: ${campania.nombre}`}
          </Tag>
        )}
      </BarraHerramientas>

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
        locale={{ emptyText: listado.cargando ? <EsqueletoListado forma="tabla" /> : <Vacio texto="No hay donaciones para mostrar" ayuda="Las donaciones se cargan con Registrar donación." /> }}
        rowKey="_id"
        scroll={{ x: "max-content" }}
        columns={COLUMNAS}
        dataSource={listado.items}
        loading={listado.cargando && listado.items.length > 0}
        expandable={{
          expandedRowRender: (donacion) => <LotesDeDonacion id={donacion._id} />,
          // la flecha q gira en vez del "+" de antd, con un nombre q dice q abre
          expandIcon: ({ expanded, onExpand, record }) => (
            <BotonExpandir abierto={expanded} texto={`los lotes de ${record.donante.nombre}`} onClick={(e) => onExpand(record, e)} />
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

      {registrando && (
        <FormularioDonacion
          onCerrar={() => setRegistrando(false)}
          onGuardado={() => {
            setRegistrando(false);
            listado.recargar();
          }}
        />
      )}
      </section>
    </>
  );
}
