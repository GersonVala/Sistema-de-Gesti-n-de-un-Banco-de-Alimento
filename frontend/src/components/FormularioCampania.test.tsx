// tests del formulario de campañas: datos, rango de fechas y voluntarios (Select multiple q busca en el back)
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import FormularioCampania from "./FormularioCampania";
import { actualizarCampania, crearCampania, listarVoluntarios, type Campania } from "../services/campanias";
import { errorDelBack } from "../test/errores";

vi.mock("../services/campanias", async (original) => ({
  ...(await original<typeof import("../services/campanias")>()),
  crearCampania: vi.fn(),
  actualizarCampania: vi.fn(),
  listarVoluntarios: vi.fn(),
}));

const ana = { _id: "u1", nombre: "Ana Sosa", email: "ana@mail.com" };
const beto = { _id: "u2", nombre: "Beto Díaz", email: "beto@mail.com" };
// carla ya esta asignada pero NO aparece en la primera busqueda: igual se tiene q ver su nombre
const carla = { _id: "u3", nombre: "Carla Paz", email: "carla@mail.com" };

const colecta: Campania = {
  _id: "c1",
  nombre: "Colecta en el club",
  descripcion: "Alimentos no perecederos",
  lugar: "Club Atlético Villa Sur",
  fechaInicio: "2099-03-10T00:00:00.000Z",
  fechaFin: "2099-03-12T00:00:00.000Z",
  voluntarios: [carla],
};

const onGuardado = vi.fn();
type Usuario = ReturnType<typeof userEvent.setup>;

function dibujar(campania?: Campania) {
  render(<FormularioCampania {...(campania ? { campania } : {})} onCerrar={() => {}} onGuardado={onGuardado} />);
  return userEvent.setup({ delay: null });
}

// el RangePicker de antd: escribo las dos fechas como las escribiria una persona
async function elegirFechas(user: Usuario, desde: string, hasta: string) {
  await user.click(screen.getByPlaceholderText("Fecha de inicio"));
  await user.type(screen.getByPlaceholderText("Fecha de inicio"), `${desde}{Enter}`);
  await user.type(screen.getByPlaceholderText("Fecha de fin"), `${hasta}{Enter}`);
}

async function elegirVoluntario(user: Usuario, nombre: string) {
  await user.click(screen.getByLabelText("Voluntarios"));
  const opciones = await screen.findAllByTitle(nombre);
  await user.click(opciones.at(-1)!);
}

const guardar = (user: Usuario) => user.click(screen.getByText("Guardar"));

beforeEach(() => {
  vi.mocked(listarVoluntarios).mockResolvedValue([ana, beto]);
  vi.mocked(crearCampania).mockResolvedValue({} as never);
  vi.mocked(actualizarCampania).mockResolvedValue({} as never);
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("FormularioCampania", () => {
  it("crea la campaña en el formato del back: fechas AAAA-MM-DD y los ids de los voluntarios", async () => {
    const user = dibujar();

    await user.type(screen.getByLabelText("Nombre"), "  Colecta en el club ");
    await user.type(screen.getByLabelText("Lugar"), "Club Atlético Villa Sur");
    await elegirFechas(user, "10/03/2099", "12/03/2099");
    await elegirVoluntario(user, "Ana Sosa");
    await elegirVoluntario(user, "Beto Díaz");
    await guardar(user);

    await waitFor(() =>
      expect(crearCampania).toHaveBeenCalledWith({
        nombre: "Colecta en el club",
        lugar: "Club Atlético Villa Sur",
        fechaInicio: "2099-03-10",
        fechaFin: "2099-03-12",
        voluntarios: ["u1", "u2"],
      }),
    );
    expect(onGuardado).toHaveBeenCalled();
  });

  it("puede durar un solo dia", async () => {
    const user = dibujar();

    await user.type(screen.getByLabelText("Nombre"), "Colecta");
    await user.type(screen.getByLabelText("Lugar"), "Plaza");
    await elegirFechas(user, "10/03/2099", "10/03/2099");
    await guardar(user);

    await waitFor(() => expect(crearCampania).toHaveBeenCalled());
    expect(vi.mocked(crearCampania).mock.lastCall?.[0]).toMatchObject({ fechaInicio: "2099-03-10", fechaFin: "2099-03-10" });
  });

  it("al editar muestra los datos, el MISMO dia (no el anterior) y el nombre de los voluntarios ya asignados", async () => {
    const user = dibujar(colecta);

    expect(screen.getByLabelText("Nombre")).toHaveValue("Colecta en el club");
    expect(screen.getByPlaceholderText("Fecha de inicio")).toHaveValue("10/03/2099");
    expect(screen.getByPlaceholderText("Fecha de fin")).toHaveValue("12/03/2099");
    // el elegido se ve con su nombre, no con su id
    expect(screen.getByText("Carla Paz")).toBeInTheDocument();
    expect(screen.queryByText("u3")).toBeNull();

    await elegirVoluntario(user, "Ana Sosa");
    await guardar(user);

    await waitFor(() =>
      expect(actualizarCampania).toHaveBeenCalledWith("c1", {
        nombre: "Colecta en el club",
        descripcion: "Alimentos no perecederos",
        lugar: "Club Atlético Villa Sur",
        fechaInicio: "2099-03-10",
        fechaFin: "2099-03-12",
        voluntarios: ["u3", "u1"],
      }),
    );
  });

  it("sin completar nada avisa q falta y no manda nada", async () => {
    const user = dibujar();

    await guardar(user);

    expect(await screen.findByText("Ingresá el nombre")).toBeInTheDocument();
    expect(screen.getByText("Ingresá el lugar")).toBeInTheDocument();
    expect(screen.getByText("Elegí las fechas")).toBeInTheDocument();
    expect(crearCampania).not.toHaveBeenCalled();
  });

  it("si el back rechaza, muestra su mensaje", async () => {
    vi.mocked(crearCampania).mockRejectedValue(
      errorDelBack(400, { error: "Hay voluntarios elegidos que no existen o no son voluntarios" }),
    );
    const user = dibujar();

    await user.type(screen.getByLabelText("Nombre"), "Colecta");
    await user.type(screen.getByLabelText("Lugar"), "Plaza");
    await elegirFechas(user, "10/03/2099", "11/03/2099");
    await guardar(user);

    expect(await screen.findByText("Hay voluntarios elegidos que no existen o no son voluntarios")).toBeInTheDocument();
    expect(onGuardado).not.toHaveBeenCalled();
  });
});
