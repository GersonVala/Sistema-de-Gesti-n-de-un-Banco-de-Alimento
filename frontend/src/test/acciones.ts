// abre el menu "⋯" de un registro y elige una accion (Editar o Eliminar)
// lo usan los tests de las pantallas con AccionesRegistro
import { screen } from "@testing-library/react";
import type { UserEvent } from "@testing-library/user-event";

export async function elegirAccion(user: UserEvent, boton: HTMLElement, accion: "Editar" | "Eliminar") {
  await user.click(boton);
  await user.click(await screen.findByRole("menuitem", { name: accion }));
}
