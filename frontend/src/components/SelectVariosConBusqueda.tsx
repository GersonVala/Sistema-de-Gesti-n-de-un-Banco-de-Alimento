// como SelectConBusqueda, pero para elegir VARIOS (ej los voluntarios de una campaña)
// los ya elegidos tienen q mostrar su nombre aunque no esten en la busqueda actual:
// por eso se van guardando todos los q se conocen (los q vinieron de entrada y los q se fueron eligiendo)
import { useState, type CSSProperties } from "react";
import { Select } from "antd";
import { useBusquedaRemota } from "../hooks/useBusquedaRemota";

interface SelectVariosConBusquedaProps<T> {
  // OJO: tiene q ser una funcion fija (definida afuera del componente)
  buscar: (texto: string) => Promise<T[]>;
  aOpcion: (item: T) => { value: string; label: string };
  // los q ya estan elegidos al abrir (ej al editar): de aca sale su nombre
  conocidos?: T[];
  // value y onChange los pone solo el Form.Item
  value?: string[];
  onChange?: (valores: string[]) => void;
  id?: string;
  placeholder?: string;
  style?: CSSProperties;
  "aria-label"?: string;
}

export default function SelectVariosConBusqueda<T>({
  buscar,
  aOpcion,
  conocidos = [],
  value = [],
  onChange,
  ...resto
}: SelectVariosConBusquedaProps<T>) {
  const { resultados, setTexto } = useBusquedaRemota(buscar);
  // id -> opcion de todos los q se vieron alguna vez
  const [vistos, setVistos] = useState(() => new Map(conocidos.map((item) => [aOpcion(item).value, aOpcion(item)])));

  const opciones = resultados.map(aOpcion);
  // los elegidos q no estan en la busqueda actual igual van, para q se vea su nombre
  for (const id of value) {
    const visto = vistos.get(id);
    if (visto && !opciones.some((o) => o.value === id)) opciones.push(visto);
  }

  const elegir = (valores: string[]) => {
    setVistos((antes) => {
      const despues = new Map(antes);
      for (const opcion of resultados.map(aOpcion)) if (valores.includes(opcion.value)) despues.set(opcion.value, opcion);
      return despues;
    });
    onChange?.(valores);
  };

  return (
    <Select
      {...resto}
      mode="multiple"
      // filterOption: false = no filtra antd, ya filtra el back
      showSearch={{ filterOption: false, onSearch: setTexto }}
      options={opciones}
      value={value}
      onChange={elegir}
      notFoundContent="No se encontraron resultados"
    />
  );
}
