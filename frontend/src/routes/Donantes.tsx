// listado de donantes con paginacion y filtros DEL LADO DEL BACK (lo pide la consigna en al menos un listado)
// la pantalla no guarda "todos los donantes": guarda q pagina, q tipo y q busqueda se esta mirando,
// y cada vez q cambia alguna de esas cosas le pide al back esa pagina (eso lo hace useListadoPaginado)
import { useState } from "react";
import { Alert, Button, Input, Select, Typography } from "antd";
import EncabezadoPagina from "../components/EncabezadoPagina";
import AccionesRegistro from "../components/AccionesRegistro";
import Dato from "../components/Dato";
import Grilla from "../components/Grilla";
import Iniciales from "../components/Iniciales";
import Etiqueta from "../components/Etiqueta";
import Tarjeta from "../components/Tarjeta";
import { COLORES } from "../configs/tema";
import Vacio from "../components/Vacio";
import { MailOutlined, PhoneOutlined, PlusOutlined, ShopOutlined, UserOutlined } from "@ant-design/icons";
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
import BarraHerramientas from "../components/BarraHerramientas";

// como pedir una pagina de donantes, en el formato q espera useListadoPaginado ({ items, total })
// esta AFUERA del componente para q sea siempre la misma funcion (si no, el hook pediria en cada render)
const cargarDonantes = async (filtros: FiltrosDonantes) => {
  const { donantes, total } = await listarDonantes(filtros);
  return { items: donantes, total };
};

// el circulo con las iniciales: violeta para las empresas y dorado para los particulares
// (los dos con un texto q contrasta: blanco sobre violeta, oscuro sobre dorado)
const COLOR_INICIALES: Record<TipoDonante, { fondo: string; color: string }> = {
  EMPRESA: { fondo: COLORES.violeta, color: COLORES.blanco },
  PARTICULAR: { fondo: COLORES.dorado, color: COLORES.textoOscuro },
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

  return (
    <>
      <EncabezadoPagina
        titulo="Donantes"
        ilustracion="donantes"
        seccion="Donaciones"
        acciones={
      <Button type="primary" icon={<PlusOutlined />} onClick={() => setFormulario({})}>
        Nuevo donante
      </Button>
        }
      />

      <section className="hoja">
      {/* filtros. al cambiar cualquiera, el hook vuelve a la pagina 1 */}
      <BarraHerramientas total={listado.total} cargando={listado.cargando} textoTotal={(total) => (total === 1 ? "1 donante" : `${total} donantes`)}>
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
        etiqueta="Donantes"
        items={listado.items}
        clave={(donante) => donante._id}
        cargando={listado.cargando}
        total={listado.total}
        pagina={listado.pagina}
        limite={listado.limite}
        onPagina={listado.setPagina}
        vacio={<Vacio texto="No hay donantes para mostrar" ayuda="Si buscaste o filtraste, probá sacando el filtro." />}
        anchoMinimo={260}
      >
        {(donante) => (
          <Tarjeta
            // en una linea: si no entra, termina en "..." y el nombre completo aparece al pasar el mouse
            titulo={<Typography.Text ellipsis={{ tooltip: donante.nombre }}>{donante.nombre}</Typography.Text>}
            marca={<Iniciales nombre={donante.nombre} {...COLOR_INICIALES[donante.tipo]} />}
            subtitulo={
              <Etiqueta
                tono={donante.tipo === TIPO_DONANTE.EMPRESA ? "violeta" : "amarillo"}
                icono={donante.tipo === TIPO_DONANTE.EMPRESA ? <ShopOutlined aria-hidden="true" /> : <UserOutlined aria-hidden="true" />}
              >
                {TEXTO_TIPO_DONANTE[donante.tipo]}
              </Etiqueta>
            }
              menu={
                esCoordinador && (
                  <AccionesRegistro
                    nombre={donante.nombre}
                    preguntaBorrar={`¿Borrar a ${donante.nombre}?`}
                    onEditar={() => setFormulario({ donante })}
                    onBorrar={() => borrar(donante)}
                  />
                )
              }
          >
            {/* email y telefono son opcionales: si faltan, se dice (asi no parece q se perdio el dato) */}
            {/* se pueden tocar: abren el correo o llaman (en el tel: solo los numeros) */}
            <Dato icono={<MailOutlined />} faltante="Sin email">
              {donante.email && <a href={`mailto:${donante.email}`}>{donante.email}</a>}
            </Dato>
            <Dato icono={<PhoneOutlined />} faltante="Sin teléfono">
              {donante.telefono && <a href={`tel:${donante.telefono.replace(/[^\d+]/g, "")}`}>{donante.telefono}</a>}
            </Dato>
          </Tarjeta>
        )}
      </Grilla>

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
