// gestion de usuarios (solo el coordinador): ve a todos, da de alta (con el rol q elija) y edita nombre, email y rol
// asi un voluntario puede pasar a coordinador sin tocar la base a mano
import { useState } from "react";
import { Alert, Button, Input, Radio } from "antd";
import { EditOutlined, MailOutlined, PlusOutlined } from "@ant-design/icons";
import BarraHerramientas from "../components/BarraHerramientas";
import Dato from "../components/Dato";
import EncabezadoPagina from "../components/EncabezadoPagina";
import Etiqueta from "../components/Etiqueta";
import FilaLista from "../components/FilaLista";
import FormularioUsuario from "../components/FormularioUsuario";
import Grilla from "../components/Grilla";
import Iniciales from "../components/Iniciales";
import Vacio from "../components/Vacio";
import { useAuth } from "../hooks/useAuth";
import { useListadoPaginado } from "../hooks/useListadoPaginado";
import { useValorDemorado } from "../hooks/useValorDemorado";
import { ROL, TEXTO_ROL, type Rol, type Usuario } from "../services/auth";
import { listarUsuarios, type FiltrosUsuarios } from "../services/usuarios";
import { TONOS } from "../utils/colores";

// afuera del componente para q sea siempre la misma funcion (lo pide useListadoPaginado)
const cargarUsuarios = async (filtros: FiltrosUsuarios) => {
  const { usuarios, total } = await listarUsuarios(filtros);
  return { items: usuarios, total };
};

// el filtro de rol: "" = todos (un Radio no puede tener undefined como opcion)
const FILTROS_ROL: { value: Rol | ""; label: string }[] = [
  { value: "", label: "Todos" },
  { value: ROL.COORDINADOR, label: "Coordinadores" },
  { value: ROL.VOLUNTARIO, label: "Voluntarios" },
];

export default function Usuarios() {
  const { usuario: yo } = useAuth();
  const [textoBusqueda, setTextoBusqueda] = useState("");
  const busqueda = useValorDemorado(textoBusqueda.trim(), 300);
  const [rol, setRol] = useState<Rol | "">("");
  const listado = useListadoPaginado(cargarUsuarios, { busqueda: busqueda || undefined, rol: rol || undefined });

  // null = cerrado, {} = alta, { usuario } = editar ese
  const [formulario, setFormulario] = useState<{ usuario?: Usuario } | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  return (
    <>
      <EncabezadoPagina
        titulo="Usuarios"
        ilustracion="contrasenias"
        seccion="Tu cuenta"
        acciones={
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setFormulario({})}>
            Nuevo usuario
          </Button>
        }
      />

      <section className="hoja">
        <BarraHerramientas
          total={listado.total}
          cargando={listado.cargando}
          textoTotal={(total) => (total === 1 ? "1 usuario" : `${total} usuarios`)}
        >
          <Input.Search
            placeholder="Nombre o email"
            aria-label="Buscar usuario por nombre o email"
            allowClear
            value={textoBusqueda}
            onChange={(evento) => setTextoBusqueda(evento.target.value)}
            style={{ width: 260 }}
          />
          <Radio.Group
            aria-label="Filtrar por rol"
            optionType="button"
            options={FILTROS_ROL}
            value={rol}
            onChange={(evento) => setRol(evento.target.value as Rol | "")}
          />
        </BarraHerramientas>

        {aviso && <Alert type="success" showIcon title={aviso} closable onClose={() => setAviso(null)} style={{ marginBottom: 16 }} />}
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
          etiqueta="Usuarios"
          items={listado.items}
          clave={(usuario) => usuario._id}
          cargando={listado.cargando}
          total={listado.total}
          pagina={listado.pagina}
          limite={listado.limite}
          onPagina={listado.setPagina}
          vacio={<Vacio texto="No hay usuarios con ese filtro" />}
          anchoMinimo={300}
          forma="lista"
        >
          {(usuario) => (
            <FilaLista
              titulo={
                <>
                  {usuario.nombre}
                  {/* asi se ve de un vistazo cual sos (y por que no podes cambiarte el rol) */}
                  {usuario._id === yo?._id && (
                    <span style={{ marginInlineStart: 8 }}>
                      <Etiqueta tono="gris">Vos</Etiqueta>
                    </span>
                  )}
                </>
              }
              detalle={<Dato icono={<MailOutlined />}>{usuario.email}</Dato>}
              marca={<Iniciales nombre={usuario.nombre} fondo={TONOS.violeta.fondo} color={TONOS.violeta.texto} tamano={36} />}
              etiqueta={
                <Etiqueta tono={usuario.rol === ROL.COORDINADOR ? "violeta" : "azul"}>{TEXTO_ROL[usuario.rol]}</Etiqueta>
              }
              acciones={
                <Button
                  size="small"
                  icon={<EditOutlined />}
                  aria-label={`Editar a ${usuario.nombre}`}
                  onClick={() => setFormulario({ usuario })}
                >
                  Editar
                </Button>
              }
            />
          )}
        </Grilla>
      </section>

      {formulario && (
        <FormularioUsuario
          usuario={formulario.usuario}
          idPropio={yo?._id}
          onCerrar={() => setFormulario(null)}
          onGuardado={({ nombre }) => {
            setAviso(formulario.usuario ? "Cambios guardados." : `Usuario creado. Pasale la contraseña a ${nombre} en persona.`);
            setFormulario(null);
            listado.recargar();
          }}
        />
      )}
    </>
  );
}
