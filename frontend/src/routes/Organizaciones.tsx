// listado de organizaciones q reciben las entregas (comedores, merenderos, etc)
// paginado y con busqueda del lado del back (useListadoPaginado, igual q donantes)
// permisos: todos ven, solo el coordinador crea, edita y borra (igual q en el back)
import { useState } from "react";
import { Alert, Button, Input, Typography } from "antd";
import EncabezadoPagina from "../components/EncabezadoPagina";
import AccionesRegistro from "../components/AccionesRegistro";
import Dato from "../components/Dato";
import Grilla from "../components/Grilla";
import Tarjeta from "../components/Tarjeta";
import Vacio from "../components/Vacio";
import { EnvironmentOutlined, PhoneOutlined, PlusOutlined } from "@ant-design/icons";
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

      <Grilla
        etiqueta="Organizaciones"
        items={listado.items}
        clave={(organizacion) => organizacion._id}
        cargando={listado.cargando}
        total={listado.total}
        pagina={listado.pagina}
        limite={listado.limite}
        onPagina={listado.setPagina}
        textoTotal={(total) => (total === 1 ? "1 organización" : `${total} organizaciones`)}
        vacio={<Vacio texto="No hay organizaciones para mostrar" ayuda="Si buscaste algo, probá con otro nombre." />}
        anchoMinimo={300}
      >
        {(organizacion) => (
          <Tarjeta
            titulo={organizacion.nombre}
            subtitulo={<Dato icono={<EnvironmentOutlined />}>{organizacion.direccion}</Dato>}
              acciones={
                esCoordinador && (
                  <AccionesRegistro
                    nombre={organizacion.nombre}
                    preguntaBorrar={`¿Borrar ${organizacion.nombre}?`}
                    onEditar={() => setFormulario({ organizacion })}
                    onBorrar={() => borrar(organizacion)}
                  />
                )
              }
          >
            <div className="cifra">
              <span className="cifra-numero">{organizacion.personasAsistidas}</span>
              <span className="cifra-texto">personas asistidas</span>
            </div>
            <Dato icono={<PhoneOutlined />}>
              {organizacion.telefono ?? <Typography.Text type="secondary">Sin teléfono</Typography.Text>}
            </Dato>
          </Tarjeta>
        )}
      </Grilla>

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
