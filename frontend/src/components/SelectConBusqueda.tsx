// un Select q busca en el back mientras escribis (ej elegir un donante entre cientos)
// trae los primeros resultados al abrir y, al escribir, espera q termines (debounce) antes de preguntar
import { useState, type CSSProperties } from "react";
import { Select } from "antd";
import { useBusquedaRemota } from "../hooks/useBusquedaRemota";

interface SelectConBusquedaProps<T> {
  // OJO: tiene q ser una funcion fija (definida afuera del componente), si no se buscaria en cada render
  buscar: (texto: string) => Promise<T[]>;
  aOpcion: (item: T) => { value: string; label: string };
  // value y onChange los pone solo el Form.Item (o la pantalla, si se usa suelto)
  value?: string;
  onChange?: (valor: string | undefined) => void;
  // avisa el objeto entero elegido (ej para saber la unidad del producto)
  alElegir?: (item: T | undefined) => void;
  id?: string;
  placeholder?: string;
  allowClear?: boolean;
  style?: CSSProperties;
  "aria-label"?: string;
}

export default function SelectConBusqueda<T>({
  buscar,
  aOpcion,
  value,
  onChange,
  alElegir,
  ...resto
}: SelectConBusquedaProps<T>) {
  const { resultados, setTexto } = useBusquedaRemota(buscar);
  // el elegido se guarda aparte: si despues se busca otra cosa, tiene q seguir mostrando su nombre (y no el id)
  const [elegido, setElegido] = useState<T>();

  const opciones = resultados.map(aOpcion);
  if (elegido && !opciones.some((o) => o.value === aOpcion(elegido).value)) opciones.unshift(aOpcion(elegido));

  const elegir = (valor: string | undefined) => {
    const item = [...resultados, ...(elegido ? [elegido] : [])].find((i) => aOpcion(i).value === valor);
    setElegido(item);
    onChange?.(valor);
    alElegir?.(item);
  };

  return (
    <Select
      {...resto}
      // filterOption: false = no filtra antd, ya filtra el back
      showSearch={{ filterOption: false, onSearch: setTexto }}
      options={opciones}
      value={value}
      onChange={elegir}
      notFoundContent="No se encontraron resultados"
    />
  );
}
