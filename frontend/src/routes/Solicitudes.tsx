// pedidos de "olvide mi contraseña" (solo el coordinador): ve quien la pidio y le asigna una nueva
// de entrada muestra las pendientes, q es lo q hay q atender
import { useState } from "react";
import { Alert, Button, Select, Table, Tag, Typography } from "antd";
import EncabezadoPagina from "../components/EncabezadoPagina";
import Vacio from "../components/Vacio";
import type { TableColumnsType } from "antd";
import { KeyOutlined } from "@ant-design/icons";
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

  const columnas: TableColumnsType<Solicitud> = [
    {
      title: "Usuario",
      key: "usuario",
      // si el usuario se borro despues de pedirla, la solicitud queda pero sin a quien asignarle nada
      render: (_, s) => s.usuario?.nombre ?? <Typography.Text type="secondary">Usuario eliminado</Typography.Text>,
    },
    { title: "Email", key: "email", render: (_, s) => s.usuario?.email ?? "-" },
    { title: "Pedida el", dataIndex: "createdAt", render: (iso: string) => formatearFechaHora(iso) },
    {
      title: "Estado",
      dataIndex: "estado",
      render: (valor: EstadoSolicitud) =>
        valor === ESTADO_SOLICITUD.PENDIENTE ? <Tag color="gold">Pendiente</Tag> : <Tag color="green">Resuelta</Tag>,
    },
    {
      title: "Acciones",
      key: "acciones",
      render: (_, s) =>
        s.estado === ESTADO_SOLICITUD.PENDIENTE &&
        s.usuario && (
          <Button
            size="small"
            icon={<KeyOutlined />}
            aria-label={`Asignar contraseña a ${s.usuario.nombre}`}
            onClick={() => setResolviendo(s as ConUsuario)}
          >
            Asignar contraseña
          </Button>
        ),
    },
  ];

  return (
    <>
      <EncabezadoPagina
        titulo="Solicitudes de contraseña"
        descripcion={"Pedidos de quienes olvidaron su contraseña. Asignale una nueva y pasásela en persona."}
        ilustracion="contrasenias"
      />

      <section className="hoja">
      <Select<EstadoSolicitud>
        aria-label="Filtrar por estado"
        placeholder="Todas"
        allowClear
        options={OPCIONES_ESTADO_SOLICITUD}
        value={estado}
        onChange={(valor) => setEstado(valor)}
        className="hoja-filtros"
        style={{ width: 180 }}
      />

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

      <Table
        rowKey="_id"
        scroll={{ x: "max-content" }}
        columns={columnas}
        dataSource={listado.items}
        loading={listado.cargando}
        locale={{ emptyText: <Vacio texto="No hay solicitudes" ayuda="Cuando alguien pida restablecer su contraseña, aparece acá." /> }}
        pagination={{
          current: listado.pagina,
          pageSize: listado.limite,
          total: listado.total,
          showSizeChanger: false,
          showTotal: (total) => (total === 1 ? "1 solicitud" : `${total} solicitudes`),
          onChange: (nueva) => listado.setPagina(nueva),
        }}
      />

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
