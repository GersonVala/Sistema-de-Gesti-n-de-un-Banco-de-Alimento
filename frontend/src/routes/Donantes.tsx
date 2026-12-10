// listado de donantes con paginacion y filtros DEL LADO DEL BACK (lo pide la consigna en al menos un listado)
// la pantalla no guarda "todos los donantes": guarda q pagina, q tipo y q busqueda se esta mirando,
// y cada vez q cambia alguna de esas cosas le pide al back esa pagina
import { useEffect, useState } from "react";
import { Alert, Button, Card, Input, Popconfirm, Select, Space, Table, Tag } from "antd";
import type { TableColumnsType } from "antd";
import { DeleteOutlined, EditOutlined, PlusOutlined } from "@ant-design/icons";
import FormularioDonante from "../components/FormularioDonante";
import { useAuth } from "../hooks/useAuth";
import { useValorDemorado } from "../hooks/useValorDemorado";
import { mensajeDeError, ROL } from "../services/auth";
import {
  eliminarDonante,
  listarDonantes,
  OPCIONES_TIPO_DONANTE,
  TEXTO_TIPO_DONANTE,
  TIPO_DONANTE,
  type Donante,
  type PaginaDonantes,
  type TipoDonante,
} from "../services/donantes";

// de a cuantos por pagina
const LIMITE = 10;

export default function Donantes() {
  const { usuario } = useAuth();
  // editar y borrar son solo del coordinador (igual q en el back, q es el q de verdad lo impide)
  const esCoordinador = usuario?.rol === ROL.COORDINADOR;

  // q se esta mirando
  const [pagina, setPagina] = useState(1);
  const [tipo, setTipo] = useState<TipoDonante | undefined>(undefined);
  const [textoBusqueda, setTextoBusqueda] = useState("");
  // la busqueda q de verdad se manda: espera 300ms sin cambios (asi no hay un pedido por letra)
  const busqueda = useValorDemorado(textoBusqueda.trim(), 300);

  // sumarle 1 fuerza a pedir de nuevo la misma pagina (despues de crear, editar o borrar)
  const [recargas, setRecargas] = useState(0);
  const recargar = () => setRecargas((n) => n + 1);

  // lo q devolvio el back
  const [resultado, setResultado] = useState<PaginaDonantes | null>(null);
  const [error, setError] = useState<string | null>(null);
  // "cargando" no se guarda: se DEDUCE. cada pedido tiene una clave (q pagina, tipo, busqueda y recarga)
  // y guardo la clave del ultimo pedido q respondio. si no coincide con la actual, hay uno en camino
  // (asi no hace falta un setCargando(true) adentro del effect, q provocaria un render de mas)
  const clave = `${pagina}|${tipo ?? ""}|${busqueda}|${recargas}`;
  const [claveRespondida, setClaveRespondida] = useState<string | null>(null);
  const cargando = claveRespondida !== clave;

  // el formulario: null = cerrado, {} = nuevo donante, { donante } = editar ese donante
  const [formulario, setFormulario] = useState<{ donante?: Donante } | null>(null);

  // cada vez q cambia la pagina, el tipo, la busqueda (o pido recargar), le pido al back
  useEffect(() => {
    // "cancelado": si cambio de pagina rapido, la respuesta vieja no pisa a la nueva
    let cancelado = false;
    // solo mando los filtros q tienen valor
    listarDonantes({ pagina, limite: LIMITE, ...(tipo ? { tipo } : {}), ...(busqueda ? { busqueda } : {}) })
      // marco la clave como respondida JUNTO con los datos (no en un .finally aparte):
      // asi react lo dibuja en un solo render y nunca hay datos nuevos con la tabla todavia "cargando"
      .then((datos) => {
        if (cancelado) return;
        setResultado(datos);
        setError(null);
        setClaveRespondida(clave);
      })
      .catch((e: unknown) => {
        if (cancelado) return;
        setError(mensajeDeError(e));
        setClaveRespondida(clave);
      });
    return () => {
      cancelado = true;
    };
    // clave ya resume pagina, tipo, busqueda y recargas: si cambia alguna, cambia la clave
  }, [clave, pagina, tipo, busqueda]);

  const borrar = async (donante: Donante) => {
    try {
      await eliminarDonante(donante._id);
      // si era el ultimo de una pagina (q no es la 1ra), vuelvo una pagina: sino quedaria mirando una pagina vacia
      if (resultado?.donantes.length === 1 && pagina > 1) {
        setPagina(pagina - 1);
      } else {
        recargar();
      }
    } catch (e) {
      // ej 409: "No se puede borrar el donante porque tiene donaciones registradas"
      setError(mensajeDeError(e));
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
    <Card
      title="Donantes"
      extra={
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setFormulario({})}>
          Nuevo donante
        </Button>
      }
    >
      {/* filtros. al cambiar cualquiera vuelvo a la pagina 1 (la pagina 3 de otra busqueda no tiene sentido) */}
      <Space wrap style={{ marginBottom: 16 }}>
        <Input.Search
          placeholder="Buscar por nombre"
          aria-label="Buscar donante por nombre"
          allowClear
          value={textoBusqueda}
          onChange={(evento) => {
            setTextoBusqueda(evento.target.value);
            setPagina(1);
          }}
          style={{ width: 260 }}
        />
        <Select<TipoDonante>
          aria-label="Filtrar por tipo"
          placeholder="Todos los tipos"
          allowClear
          options={OPCIONES_TIPO_DONANTE}
          value={tipo}
          onChange={(valor) => {
            setTipo(valor);
            setPagina(1);
          }}
          style={{ width: 180 }}
        />
      </Space>

      {error && (
        <Alert type="error" showIcon role="alert" title={error} closable onClose={() => setError(null)} style={{ marginBottom: 16 }} />
      )}

      {/* pagination con current y total = paginacion "controlada": la tabla no corta los datos, solo muestra
          los numeros de pagina con el total q dio el back, y al tocar uno me avisa (onChange) */}
      <Table
        rowKey="_id"
        columns={columnas}
        dataSource={resultado?.donantes ?? []}
        loading={cargando}
        pagination={{
          current: pagina,
          pageSize: LIMITE,
          total: resultado?.total ?? 0,
          showSizeChanger: false,
          showTotal: (total) => (total === 1 ? "1 donante" : `${total} donantes`),
          onChange: (nueva) => setPagina(nueva),
        }}
      />

      {/* el formulario solo existe mientras esta abierto: al cerrarlo se descarta (y la proxima vez arranca limpio) */}
      {formulario && (
        <FormularioDonante
          {...(formulario.donante ? { donante: formulario.donante } : {})}
          onCerrar={() => setFormulario(null)}
          onGuardado={() => {
            setFormulario(null);
            recargar();
          }}
        />
      )}
    </Card>
  );
}
