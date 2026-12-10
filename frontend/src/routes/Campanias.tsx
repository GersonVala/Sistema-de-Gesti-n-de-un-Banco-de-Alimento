// campañas de recoleccion: paginado y filtrado por el back (useListadoPaginado)
// permisos: el coordinador ve todas y las maneja. el voluntario ve SOLO las suyas ("Mis campañas") y no edita
import { useState } from "react";
import { Alert, Button, Flex, Input, Select, Tag } from "antd";
import EncabezadoPagina from "../components/EncabezadoPagina";
import AccionesRegistro from "../components/AccionesRegistro";
import BloqueFecha from "../components/BloqueFecha";
import Dato from "../components/Dato";
import Grilla from "../components/Grilla";
import Tarjeta from "../components/Tarjeta";
import Vacio from "../components/Vacio";
import { CalendarOutlined, EnvironmentOutlined, PlusOutlined, TeamOutlined } from "@ant-design/icons";
import FormularioCampania from "../components/FormularioCampania";
import ProgresoCampania from "../components/ProgresoCampania";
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
} from "../services/campanias";
import { formatearFecha } from "../utils/fechas";
import { TONO_ESTADO_CAMPANIA } from "../utils/colores";
import Etiqueta from "../components/Etiqueta";
import BarraHerramientas from "../components/BarraHerramientas";

// afuera del componente para q sea siempre la misma funcion (lo pide useListadoPaginado)
const cargarCampanias = async (filtros: FiltrosCampanias) => {
  const { campanias, total } = await listarCampanias(filtros);
  return { items: campanias, total };
};

// una campaña de un dia muestra una sola fecha
function textoFechas({ fechaInicio, fechaFin }: Campania): string {
  return fechaInicio === fechaFin ? formatearFecha(fechaInicio) : `${formatearFecha(fechaInicio)} al ${formatearFecha(fechaFin)}`;
}

// las secciones, en el orden en q se muestran
const GRUPOS: { clave: EstadoCampania; titulo: string }[] = [
  { clave: "EN_CURSO", titulo: "En curso" },
  { clave: "PROXIMA", titulo: "Próximas" },
  { clave: "FINALIZADA", titulo: "Finalizadas" },
];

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

  const sinFiltros = !estado && !busqueda;

  return (
    <>
      <EncabezadoPagina
        titulo={esCoordinador ? "Campañas" : "Mis campañas"}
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
      <BarraHerramientas total={listado.total} cargando={listado.cargando} textoTotal={(total) => (total === 1 ? "1 campaña" : `${total} campañas`)}>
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

      <Grilla
        etiqueta="Campañas"
        items={listado.items}
        clave={(campania) => campania._id}
        cargando={listado.cargando}
        total={listado.total}
        pagina={listado.pagina}
        limite={listado.limite}
        onPagina={listado.setPagina}
        vacio={
          !esCoordinador && sinFiltros ? (
            <Vacio texto="No estás asignado a ninguna campaña" ayuda="Cuando un coordinador te asigne a una, aparece acá." />
          ) : (
            <Vacio texto="No hay campañas para mostrar" ayuda="Si buscaste o filtraste, probá sacando el filtro." />
          )
        }
        anchoMinimo={300}
        // la pagina partida por estado: lo q esta pasando ahora arriba, lo q ya paso al final
        grupos={GRUPOS}
        grupoDe={estadoCampania}
      >
        {(campania) => (
          <Tarjeta
            // h3: adentro de la seccion de su estado (h2)
            nivelTitulo={3}
            apagada={estadoCampania(campania) === "FINALIZADA"}
            titulo={campania.nombre}
            subtitulo={campania.descripcion}
            marca={<BloqueFecha fecha={campania.fechaInicio} />}
            etiqueta={
              <Etiqueta tono={TONO_ESTADO_CAMPANIA[estadoCampania(campania)]}>{TEXTO_ESTADO_CAMPANIA[estadoCampania(campania)]}</Etiqueta>
            }
              menu={
                esCoordinador && (
                  <AccionesRegistro
                    nombre={campania.nombre}
                    preguntaBorrar={`¿Borrar ${campania.nombre}?`}
                    onEditar={() => setFormulario({ campania })}
                    onBorrar={() => borrar(campania)}
                  />
                )
              }
          >
            <Dato icono={<EnvironmentOutlined />}>{campania.lugar}</Dato>
            <Dato icono={<CalendarOutlined />}>{textoFechas(campania)}</Dato>
            {estadoCampania(campania) === "EN_CURSO" && (
              <ProgresoCampania fechaInicio={campania.fechaInicio} fechaFin={campania.fechaFin} />
            )}
            <Dato icono={<TeamOutlined />} faltante="Sin voluntarios">
              {campania.voluntarios.length > 0 && (
                <Flex wrap gap={4}>
                  {campania.voluntarios.map((voluntario) => (
                    <Tag key={voluntario._id}>{voluntario.nombre}</Tag>
                  ))}
                </Flex>
              )}
            </Dato>
          </Tarjeta>
        )}
      </Grilla>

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
