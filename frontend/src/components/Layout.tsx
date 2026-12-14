// el Layout de antd lo renombro a AntLayout xq mi componente tambien se llama Layout
import { Layout as AntLayout, Avatar, Button, Drawer, Dropdown, Grid, Menu } from "antd";
import type { MenuProps } from "antd";
import {
  AppstoreOutlined,
  CarOutlined,
  DashboardOutlined,
  DatabaseOutlined,
  DownOutlined,
  ExportOutlined,
  GiftOutlined,
  HomeOutlined,
  ImportOutlined,
  KeyOutlined,
  LogoutOutlined,
  MenuOutlined,
  NotificationOutlined,
  TeamOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { COLORES, ESPACIO_PAGINA } from "../configs/tema";
import { useAuth } from "../hooks/useAuth";
import { ROL, TEXTO_ROL, type Rol } from "../services/auth";

const { Header, Content } = AntLayout;

// una opcion del menu = una pantalla. un grupo = un desplegable con varias opciones adentro
interface OpcionMenu {
  ruta: string;
  texto: string;
  // el icono ayuda a reconocer la pantalla de un vistazo (siempre va con el texto, nunca solo)
  icono: ReactNode;
  // q roles la ven. si no tiene, la ven todos
  roles?: Rol[];
}
interface GrupoMenu {
  texto: string;
  icono: ReactNode;
  opciones: OpcionMenu[];
}
type ItemNavegacion = OpcionMenu | GrupoMenu;

// toda la navegacion de la app en un solo lugar. la usan la barra (compu) y el menu lateral (celu)
// agrupo las pantallas q van juntas en el trabajo: lo q entra (donantes y donaciones) y lo q sale (organizaciones y entregas)
const NAVEGACION: ItemNavegacion[] = [
  { ruta: "/panel", texto: "Panel", icono: <DashboardOutlined />, roles: [ROL.COORDINADOR] },
  {
    texto: "Donaciones",
    icono: <GiftOutlined />,
    opciones: [
      { ruta: "/donantes", texto: "Donantes", icono: <TeamOutlined /> },
      { ruta: "/donaciones", texto: "Donaciones recibidas", icono: <ImportOutlined /> },
      // el catalogo de lo q se puede donar: va con las donaciones
      { ruta: "/productos", texto: "Productos", icono: <AppstoreOutlined /> },
      // cuanto hay de cada producto: lo q entro con las donaciones menos lo q salio en entregas
      { ruta: "/stock", texto: "Stock", icono: <DatabaseOutlined /> },
    ],
  },
  {
    texto: "Distribución",
    icono: <CarOutlined />,
    opciones: [
      { ruta: "/organizaciones", texto: "Organizaciones", icono: <HomeOutlined /> },
      { ruta: "/entregas", texto: "Entregas", icono: <ExportOutlined /> },
    ],
  },
  { ruta: "/campanias", texto: "Campañas", icono: <NotificationOutlined /> },
];

// los pedidos de "olvide mi contraseña": los atiende el coordinador. no es una pantalla del trabajo diario,
// por eso va en el menu de la cuenta y no en la barra (el panel avisa cuando hay pedidos pendientes)
const CONTRASENIAS: OpcionMenu = { ruta: "/solicitudes", texto: "Contraseñas", icono: <KeyOutlined />, roles: [ROL.COORDINADOR] };
// la gestion de usuarios (alta, edicion, rol): tambien es una tarea de la cuenta del coordinador
const USUARIOS: OpcionMenu = { ruta: "/usuarios", texto: "Usuarios", icono: <TeamOutlined />, roles: [ROL.COORDINADOR] };
// lo q va en el menu de la cuenta (y en el celu, en el grupo "Tu cuenta")
const OPCIONES_CUENTA = [USUARIOS, CONTRASENIAS];

// "type guard": le dice a TS q si devuelve true, el item es un GrupoMenu (y ahi me deja usar .opciones)
function esGrupo(item: ItemNavegacion): item is GrupoMenu {
  return "opciones" in item;
}

// deja solo lo q puede ver ese rol (los grupos q quedan vacios tambien se van)
// es solo para no mostrar opciones q darian "sin permiso": la seguridad la pone el back
function navegacionPara(rol: Rol): ItemNavegacion[] {
  const puedeVer = (opcion: OpcionMenu) => !opcion.roles || opcion.roles.includes(rol);
  return NAVEGACION.flatMap<ItemNavegacion>((item) => {
    if (!esGrupo(item)) return puedeVer(item) ? [item] : [];
    const opciones = item.opciones.filter(puedeVer);
    return opciones.length > 0 ? [{ ...item, opciones }] : [];
  });
}

// convierte opciones en items del Menu/Dropdown de antd. el label es un <Link> para q anden ctrl+click y el clic del medio
function aItemsDeAntd(opciones: OpcionMenu[]): MenuProps["items"] {
  return opciones.map((opcion) => ({
    key: opcion.ruta,
    icon: opcion.icono,
    label: <Link to={opcion.ruta}>{opcion.texto}</Link>,
  }));
}

// la misma navegacion pero para el menu lateral del celu: los grupos se muestran como titulos con sus opciones abajo
function aItemsCelular(navegacion: ItemNavegacion[]): MenuProps["items"] {
  return navegacion.map((item) =>
    esGrupo(item)
      ? { key: item.texto, type: "group" as const, label: item.texto, children: aItemsDeAntd(item.opciones) }
      : { key: item.ruta, icon: item.icono, label: <Link to={item.ruta}>{item.texto}</Link> },
  );
}

// el index.css no puede leer tema.ts, asi q le paso los colores como variables de CSS desde aca
// (sigue habiendo un solo lugar donde se define cada color)
const VARIABLES_CSS = {
  "--nav-acento": COLORES.dorado,
  "--color-violeta": COLORES.violeta,
  "--color-violeta-oscuro": COLORES.violetaOscuro,
  "--color-texto-marca": COLORES.textoMarca,
  "--color-borde-suave": COLORES.bordeSuave,
} as CSSProperties;

// el "marco" de la app: barra violeta arriba (logo + navegacion + cuenta) y abajo el contenido q cambia segun la ruta
export default function Layout() {
  // quien esta logueado y como salir (del contexto de auth)
  const { usuario, salir } = useAuth();
  // el Layout va adentro de RequireAuth, asi q hay usuario. sin usuario no muestro opciones
  const navegacion = usuario ? navegacionPara(usuario.rol) : [];
  // en q ruta estoy (para marcar la opcion activa)
  const location = useLocation();
  // useBreakpoint dice q tamaños de pantalla se cumplen. md = 768px o mas
  // arranca vacio ({}), por eso pregunto "!== false": hasta saberlo muestro la version de compu
  const pantallas = Grid.useBreakpoint();
  const esCompu = pantallas.md !== false;
  // si el menu lateral del celu esta abierto o cerrado
  const [menuCelularAbierto, setMenuCelularAbierto] = useState(false);
  // la barra lleva sombra solo cuando se bajo la pagina: ahi el contenido pasa por abajo y hay q separarlos
  const [conSombra, setConSombra] = useState(false);
  useEffect(() => {
    const revisar = () => setConSombra(window.scrollY > 0);
    revisar();
    // passive: el navegador no espera a este codigo para mover la pagina
    window.addEventListener("scroll", revisar, { passive: true });
    return () => window.removeEventListener("scroll", revisar);
  }, []);
  const veContrasenias = usuario?.rol === ROL.COORDINADOR;

  // opciones del boton de la cuenta (arriba a la derecha): el rol (solo informativo) y cerrar sesion
  // danger = va en el color de error del tema (magenta), xq sacarte de la sesion es una accion q "corta"
  const opcionesCuenta: MenuProps["items"] = [
    ...(usuario ? [{ key: "rol", label: `Rol: ${TEXTO_ROL[usuario.rol]}`, disabled: true }] : []),
    { type: "divider" as const },
    ...(veContrasenias ? (aItemsDeAntd(OPCIONES_CUENTA) ?? []) : []),
    { key: "salir", icon: <LogoutOutlined />, label: "Cerrar sesión", danger: true },
  ];

  return (
    <AntLayout style={{ ...VARIABLES_CSS, minHeight: "100vh" }}>
      {/* link invisible q aparece al apretar Tab: deja saltar el menu e ir directo al contenido (accesibilidad) */}
      <a href="#contenido" className="saltar-contenido">
        Saltar al contenido
      </a>

      {/* la barra: fondo violeta del tema (Layout.headerBg), todo el ancho */}
      {/* sticky = queda pegada arriba al bajar, asi en una tabla larga no hay q volver arriba para cambiar de pantalla */}
      {/* 3 zonas: logo | navegacion centrada | cuenta. env(safe-area-inset-*) = espacio del notch en celulares */}
      <Header
        className={conSombra ? "barra-superior con-sombra" : "barra-superior"}
        style={{
          position: "sticky",
          top: 0,
          zIndex: 10,
          display: "flex",
          alignItems: "center",
          gap: 24,
          paddingInline: `max(${ESPACIO_PAGINA}px, env(safe-area-inset-left)) max(${ESPACIO_PAGINA}px, env(safe-area-inset-right))`,
        }}
      >
        {/* el logo lleva al inicio, como en casi todas las apps (es lo q la gente espera). "/" = el inicio de cada rol */}
        {/* width y height fijos para q el navegador reserve el lugar antes de cargarlo */}
        <Link to="/" aria-label="Ir al inicio" style={{ display: "flex", flex: "none" }}>
          <img src="/logos/logo-white.png" alt="Fundación SI" width={118} height={36} />
        </Link>

        {esCompu ? (
          <>
            {/* <nav> = le avisa a los lectores de pantalla q esto es la navegacion principal */}
            <nav aria-label="Principal" className="nav-principal">
              {navegacion.map((item) =>
                esGrupo(item) ? (
                  // desplegable: se abre al pasar el mouse o al hacer click/Enter (teclado)
                  // el grupo se marca como activo si estoy en alguna de sus pantallas
                  <Dropdown
                    key={item.texto}
                    trigger={["hover", "click"]}
                    menu={{ items: aItemsDeAntd(item.opciones), selectedKeys: [location.pathname] }}
                  >
                    <button
                      type="button"
                      className={
                        item.opciones.some((opcion) => opcion.ruta === location.pathname) ? "nav-item activo" : "nav-item"
                      }
                    >
                      <span className="nav-icono" aria-hidden="true">
                        {item.icono}
                      </span>
                      {item.texto}
                      {/* la flechita avisa q tiene opciones adentro. aria-hidden: es decorativa para el lector de pantalla */}
                      <DownOutlined aria-hidden className="nav-flecha" />
                    </button>
                  </Dropdown>
                ) : (
                  // NavLink es un Link q sabe si es la ruta actual (isActive) y le pone aria-current="page" solo
                  <NavLink
                    key={item.ruta}
                    to={item.ruta}
                    className={({ isActive }) => (isActive ? "nav-item activo" : "nav-item")}
                  >
                    <span className="nav-icono" aria-hidden="true">
                      {item.icono}
                    </span>
                    {item.texto}
                  </NavLink>
                ),
              )}
            </nav>

            {/* la cuenta: avatar + nombre + desplegable con el rol y "Cerrar sesión" */}
            <Dropdown
              trigger={["click"]}
              placement="bottomRight"
              menu={{ items: opcionesCuenta, selectedKeys: [location.pathname], onClick: ({ key }) => key === "salir" && salir() }}
            >
              {/* se marca como activo si estoy en Usuarios o Contraseñas (q estan adentro de este menu) */}
              <button
                type="button"
                className={OPCIONES_CUENTA.some((o) => o.ruta === location.pathname) ? "nav-item activo" : "nav-item"}
                style={{ flex: "none" }}
              >
                <Avatar
                  size="small"
                  icon={<UserOutlined />}
                  style={{ background: COLORES.dorado, color: COLORES.textoOscuro }}
                />
                {/* ?? = si todavia no llego el usuario (cargando), muestro "Mi cuenta" */}
                {usuario?.nombre ?? "Mi cuenta"}
                <DownOutlined aria-hidden className="nav-flecha" />
              </button>
            </Dropdown>
          </>
        ) : (
          // en el celu no entra todo: boton de menu (hamburguesa) a la derecha
          // marginLeft auto lo empuja al final de la barra
          <button
            type="button"
            className="nav-item"
            aria-label="Abrir menú"
            style={{ marginLeft: "auto" }}
            onClick={() => setMenuCelularAbierto(true)}
          >
            <MenuOutlined aria-hidden />
          </button>
        )}
      </Header>

      {/* menu lateral del celu. se cierra solo al elegir una opcion */}
      <Drawer
        title={usuario ? `${usuario.nombre} (${TEXTO_ROL[usuario.rol]})` : "Menú"}
        placement="right"
        open={menuCelularAbierto}
        onClose={() => setMenuCelularAbierto(false)}
        styles={{ body: { padding: 0, display: "flex", flexDirection: "column" } }}
      >
        <Menu
          mode="inline"
          items={[
            ...(aItemsCelular(navegacion) ?? []),
            // en el celu, Contraseñas va en un grupo aparte, como en el menu de la cuenta de la compu
            ...(veContrasenias
              ? [{ key: "cuenta", type: "group" as const, label: "Tu cuenta", children: aItemsDeAntd(OPCIONES_CUENTA) }]
              : []),
          ]}
          selectedKeys={[location.pathname]}
          onClick={() => setMenuCelularAbierto(false)}
          style={{ borderInlineEnd: 0, flex: 1 }}
        />
        <div style={{ padding: ESPACIO_PAGINA }}>
          <Button block danger icon={<LogoutOutlined />} onClick={salir}>
            Cerrar sesión
          </Button>
        </div>
      </Drawer>

      {/* Content de antd es un <main>. el id es a donde salta el link "Saltar al contenido" */}
      <Content id="contenido" tabIndex={-1} style={{ padding: ESPACIO_PAGINA }}>
        {/* Outlet = el "hueco" donde react router dibuja la pagina de la ruta actual */}
        <Outlet />
      </Content>
    </AntLayout>
  );
}
