// el formulario para crear o editar una campaña, adentro de un modal (solo el coordinador)
// las fechas van en un rango (inicio y fin, puede ser el mismo dia) y los voluntarios se buscan en el back
import { useState } from "react";
import { Alert, DatePicker, Form, Input, Modal } from "antd";
import type { Dayjs } from "dayjs";
import SelectVariosConBusqueda from "./SelectVariosConBusqueda";
import { mensajeDeError } from "../services/auth";
import {
  actualizarCampania,
  crearCampania,
  listarVoluntarios,
  type Campania,
  type DatosCampania,
  type Voluntario,
} from "../services/campanias";
import { aFechaApi, deFechaApi } from "../utils/fechas";

interface ValoresCampania {
  nombre: string;
  descripcion?: string;
  lugar: string;
  fechas: [Dayjs, Dayjs];
  voluntarios: string[];
}

// afuera del componente para q sea siempre la misma funcion (lo pide SelectVariosConBusqueda)
const opcionVoluntario = (v: Voluntario) => ({ value: v._id, label: v.nombre });

// saca los espacios de mas y no manda la descripcion si quedo vacia (al editar, vaciarla la borra)
function aDatos({ nombre, descripcion, lugar, fechas, voluntarios }: ValoresCampania): DatosCampania {
  return {
    nombre: nombre.trim(),
    ...(descripcion?.trim() ? { descripcion: descripcion.trim() } : {}),
    lugar: lugar.trim(),
    fechaInicio: aFechaApi(fechas[0]),
    fechaFin: aFechaApi(fechas[1]),
    voluntarios,
  };
}

interface FormularioCampaniaProps {
  campania?: Campania;
  onCerrar: () => void;
  onGuardado: () => void;
}

export default function FormularioCampania({ campania, onCerrar, onGuardado }: FormularioCampaniaProps) {
  const [form] = Form.useForm<ValoresCampania>();
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const iniciales: Partial<ValoresCampania> = campania
    ? {
        nombre: campania.nombre,
        lugar: campania.lugar,
        fechas: [deFechaApi(campania.fechaInicio), deFechaApi(campania.fechaFin)],
        voluntarios: campania.voluntarios.map((v) => v._id),
        ...(campania.descripcion ? { descripcion: campania.descripcion } : {}),
      }
    : { voluntarios: [] };

  const onFinish = async (valores: ValoresCampania) => {
    setGuardando(true);
    setError(null);
    try {
      const datos = aDatos(valores);
      if (campania) await actualizarCampania(campania._id, datos);
      else await crearCampania(datos);
      onGuardado();
    } catch (e) {
      setError(mensajeDeError(e));
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Modal
      open
      title={campania ? "Editar campaña" : "Nueva campaña"}
      okText="Guardar"
      cancelText="Cancelar"
      confirmLoading={guardando}
      onOk={() => form.submit()}
      onCancel={onCerrar}
    >
      {error && <Alert type="error" showIcon role="alert" title={error} style={{ marginBottom: 16 }} />}

      <Form<ValoresCampania> form={form} layout="vertical" requiredMark={false} initialValues={iniciales} onFinish={onFinish}>
        <Form.Item label="Nombre" name="nombre" rules={[{ required: true, whitespace: true, message: "Ingresá el nombre" }]}>
          <Input />
        </Form.Item>
        <Form.Item label="Descripción" name="descripcion">
          <Input.TextArea rows={2} placeholder="Opcional" />
        </Form.Item>
        <Form.Item label="Lugar" name="lugar" rules={[{ required: true, whitespace: true, message: "Ingresá el lugar" }]}>
          <Input />
        </Form.Item>
        {/* puede durar un solo dia: se elige la misma fecha en los dos lados */}
        <Form.Item label="Fechas" name="fechas" rules={[{ required: true, message: "Elegí las fechas" }]}>
          <DatePicker.RangePicker format="DD/MM/YYYY" placeholder={["Fecha de inicio", "Fecha de fin"]} style={{ width: "100%" }} />
        </Form.Item>
        <Form.Item label="Voluntarios" name="voluntarios">
          <SelectVariosConBusqueda
            buscar={listarVoluntarios}
            aOpcion={opcionVoluntario}
            {...(campania ? { conocidos: campania.voluntarios } : {})}
            placeholder="Buscá por nombre o email"
            aria-label="Voluntarios"
          />
        </Form.Item>
      </Form>
    </Modal>
  );
}
