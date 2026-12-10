// pedidos de "olvide mi contraseña" (solo el coordinador): ve quien la pidio y le asigna una nueva
// de entrada muestra las pendientes, q es lo q hay q atender
import { useState } from "react";
import { Alert, Button, Select, Typography } from "antd";
import EncabezadoPagina from "../components/EncabezadoPagina";
import Dato from "../components/Dato";
import Grilla from "../components/Grilla";
import Iniciales from "../components/Iniciales";
import Etiqueta from "../components/Etiqueta";
import FilaLista from "../components/FilaLista";
import { COLORES } from "../configs/tema";
import Vacio from "../components/Vacio";
import { ClockCircleOutlined, KeyOutlined } from "@ant-design/icons";
import FormularioContrasenia from "../components/FormularioContrasenia";
import { useListadoPaginado } from "../hooks/useListadoPaginado";
import {
  ESTADO_SOLICITUD,
  listarSolicitudes,
  OPCIONES_ESTADO_SOLICITUD,
  type EstadoSolicitud,
  type FiltrosSolicitudes,
  type Solicitud,
} from "../services/solicitudes";
import { formatearFechaHora } from "../utils/fechas";
import BarraHerramientas from "../components/BarraHerramientas";

// afuera del componente para q sea siempre la misma funcion (lo pide useListadoPaginado)
const cargarSolicitudes = async (filtros: FiltrosSolicitudes) => {
  const { solicitudes, total } = await listarSolicitudes(filtros);
  return { items: solicitudes, total };
};

type ConUsuario = Solicitud & { usuario: NonNullable<Solicitud["usuario"]> };

export default function Solicitudes() {
  const [estado, setEstado] = useState<EstadoSolicitud | undefined>(ESTADO_SOLICITUD.PENDIENTE);
  const listado = useListadoPaginado(cargarSolicitudes, { estado });
  const [resolviendo, setResolviendo] = useState<ConUsuario | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  return (
    <>
      <EncabezadoPagina
        titulo="Solicitudes de contraseña"
        ilustracion="contrasenias"
      />

      <section className="hoja">
      <BarraHerramientas total={listado.total} cargando={listado.cargando} textoTotal={(total) => (total === 1 ? "1 solicitud" : `${total} solicitudes`)}>
      <Select<EstadoSolicitud>
        aria-label="Filtrar por estado"
        placeholder="Todas"
        allowClear
        options={OPCIONES_ESTADO_SOLICITUD}
        value={estado}
        onChange={(valor) => setEstado(valor)}
        style={{ width: 180 }}
      />
      </BarraHerramientas>

      {aviso && (
        <Alert type="success" showIcon title={aviso} closable onClose={() => setAviso(null)} style={{ marginBottom: 16 }} />
      )}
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
        etiqueta="Solicitudes de contraseña"
        items={listado.items}
        clave={(solicitud) => solicitud._id}
        cargando={listado.cargando}
        total={listado.total}
        pagina={listado.pagina}
        limite={listado.limite}
        onPagina={listado.setPagina}
        vacio={<Vacio texto="No hay solicitudes" ayuda="Cuando alguien pida restablecer su contraseña, aparece acá." />}
        anchoMinimo={300}
        forma="lista"
      >
        {(solicitud) => (
          // una lista simple: quien la pidio, cuando, el estado y el boton para atenderla
          <FilaLista
            // si el usuario se borro despues de pedirla, la solicitud queda pero sin a quien asignarle nada
            titulo={solicitud.usuario?.nombre ?? <Typography.Text type="secondary">Usuario eliminado</Typography.Text>}
            detalle={
              <>
                {solicitud.usuario?.email && <div>{solicitud.usuario.email}</div>}
                <Dato icono={<ClockCircleOutlined />}>Pedida el {formatearFechaHora(solicitud.createdAt)}</Dato>
              </>
            }
            marca={
              solicitud.usuario && (
                <Iniciales nombre={solicitud.usuario.nombre} fondo={COLORES.violeta} color={COLORES.blanco} tamano={36} />
              )
            }
            etiqueta={
              solicitud.estado === ESTADO_SOLICITUD.PENDIENTE ? <Etiqueta tono="amarillo">Pendiente</Etiqueta> : <Etiqueta tono="verde">Resuelta</Etiqueta>
            }
            acciones={
              solicitud.estado === ESTADO_SOLICITUD.PENDIENTE &&
              solicitud.usuario && (
                <Button
                  size="small"
                  icon={<KeyOutlined />}
                  aria-label={`Asignar contraseña a ${solicitud.usuario.nombre}`}
                  onClick={() => setResolviendo(solicitud as ConUsuario)}
                >
                  Asignar contraseña
                </Button>
              )
            }
          />
        )}
      </Grilla>

      {resolviendo && (
        <FormularioContrasenia
          solicitud={resolviendo}
          onCerrar={() => setResolviendo(null)}
          onGuardado={() => {
            setAviso(`Contraseña asignada. Pasásela a ${resolviendo.usuario.nombre} en persona.`);
            setResolviendo(null);
            listado.recargar();
          }}
        />
      )}
      </section>
    </>
  );
}
