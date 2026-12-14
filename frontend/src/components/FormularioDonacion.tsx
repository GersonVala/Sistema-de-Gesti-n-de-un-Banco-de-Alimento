// registrar una donacion con sus lotes, en un modal
// los lotes son una lista de filas q se agregan y quitan (Form.List): cada fila = producto, cantidad y vencimiento
import { useEffect, useState } from "react";
import { Alert, Button, DatePicker, Flex, Form, InputNumber, Modal, Select } from "antd";
import { DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import dayjs, { type Dayjs } from "dayjs";
import SelectConBusqueda from "./SelectConBusqueda";
import { mensajeDeError } from "../services/auth";
import { listarCampanias, type Campania } from "../services/campanias";
import { registrarDonacion } from "../services/donaciones";
import { listarDonantes, type Donante } from "../services/donantes";
import { listarProductos, textoUnidad, UNIDAD_MEDIDA, type Producto } from "../services/productos";
import { aFechaApi } from "../utils/fechas";

// lo q tiene el formulario mientras se completa (las fechas son Dayjs, lo q usa el DatePicker de antd)
interface ValoresLote {
  producto?: string;
  cantidad?: number;
  fechaVencimiento?: Dayjs;
}

interface ValoresDonacion {
  donante: string;
  fechaIngreso: Dayjs;
  campania?: string;
  lotes: Required<ValoresLote>[];
}

// afuera del componente para q sean siempre las mismas funciones (lo pide SelectConBusqueda)
const buscarDonantes = async (texto: string) =>
  (await listarDonantes({ pagina: 1, limite: 20, ...(texto ? { busqueda: texto } : {}) })).donantes;
const buscarProductos = async (texto: string) =>
  (await listarProductos({ pagina: 1, limite: 20, ...(texto ? { busqueda: texto } : {}) })).productos;
const opcionDonante = (d: Donante) => ({ value: d._id, label: d.nombre });
const opcionProducto = (p: Producto) => ({ value: p._id, label: p.nombre });

interface FormularioDonacionProps {
  onCerrar: () => void;
  onGuardado: () => void;
}

export default function FormularioDonacion({ onCerrar, onGuardado }: FormularioDonacionProps) {
  const [form] = Form.useForm<ValoresDonacion>();
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // los productos elegidos en las filas, por id: para saber su unidad (kg, litros, unidades)
  const [productos, setProductos] = useState<Record<string, Producto>>({});

  // useWatch = lee un campo y vuelve a dibujar cuando cambia
  const fechaIngreso = Form.useWatch("fechaIngreso", form);
  // las campañas activas el dia de ingreso (el voluntario recibe solo las suyas: lo decide el back)
  const [campanias, setCampanias] = useState<Campania[]>([]);
  const diaIngreso = fechaIngreso ? aFechaApi(fechaIngreso) : undefined;

  // cada vez q cambia el dia de ingreso, pido las campañas activas ese dia
  useEffect(() => {
    // sin fecha no pido nada (las opciones quedan vacias, ver mas abajo)
    if (!diaIngreso) return;
    // si cambian la fecha rapido, solo vale la respuesta del ultimo pedido
    let vigente = true;
    listarCampanias({ pagina: 1, limite: 50, fecha: diaIngreso })
      .then(({ campanias: activas }) => {
        if (!vigente) return;
        setCampanias(activas);
        // si la campaña elegida no estaba activa el dia nuevo, la saco (el back la rechazaria)
        const elegida = form.getFieldValue("campania") as string | undefined;
        if (elegida && !activas.some((c) => c._id === elegida)) form.setFieldValue("campania", undefined);
      })
      // la campaña es opcional: si no se pudieron traer, se registra igual sin campaña
      .catch(() => vigente && setCampanias([]));
    return () => {
      vigente = false;
    };
  }, [diaIngreso, form]);
  const lotes = Form.useWatch("lotes", form) as ValoresLote[] | undefined;
  const productoDeFila = (fila: number) => {
    const id = lotes?.[fila]?.producto;
    return id ? productos[id] : undefined;
  };

  const onFinish = async ({ donante, fechaIngreso, campania, lotes }: ValoresDonacion) => {
    setGuardando(true);
    setError(null);
    try {
      await registrarDonacion({
        donante,
        fechaIngreso: aFechaApi(fechaIngreso),
        // sin campaña no mando el campo
        ...(campania ? { campania } : {}),
        lotes: lotes.map(({ producto, cantidad, fechaVencimiento }) => ({
          producto,
          cantidad,
          fechaVencimiento: aFechaApi(fechaVencimiento),
        })),
      });
      onGuardado();
    } catch (e) {
      // ej "Lote 2: La fecha de vencimiento no puede ser anterior a la fecha de ingreso"
      setError(mensajeDeError(e));
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Modal
      open
      title="Registrar donación"
      width={720}
      okText="Guardar"
      cancelText="Cancelar"
      confirmLoading={guardando}
      onOk={() => form.submit()}
      onCancel={onCerrar}
    >
      {error && <Alert type="error" showIcon role="alert" title={error} style={{ marginBottom: 16 }} />}

      {/* arranca con la fecha de hoy y una fila de lote vacia */}
      <Form<ValoresDonacion>
        form={form}
        layout="vertical"
        requiredMark={false}
        initialValues={{ fechaIngreso: dayjs(), lotes: [{}] }}
        onFinish={onFinish}
      >
        <Flex gap={16} wrap>
          <Form.Item label="Donante" name="donante" rules={[{ required: true, message: "Elegí el donante" }]} style={{ flex: 1, minWidth: 240 }}>
            <SelectConBusqueda buscar={buscarDonantes} aOpcion={opcionDonante} placeholder="Buscá por nombre" aria-label="Donante" />
          </Form.Item>
          <Form.Item label="Fecha de ingreso" name="fechaIngreso" rules={[{ required: true, message: "Elegí la fecha de ingreso" }]}>
            {/* no se puede elegir un dia futuro: la donacion ya llego */}
            <DatePicker format="DD/MM/YYYY" disabledDate={(dia) => dia.isAfter(dayjs(), "day")} aria-label="Fecha de ingreso" />
          </Form.Item>
          {/* opcional: en q colecta se recibio. solo aparecen las activas el dia de ingreso */}
          <Form.Item label="Campaña" name="campania" style={{ width: 220 }}>
            <Select
              allowClear
              placeholder="Sin campaña"
              aria-label="Campaña"
              notFoundContent="No hay campañas activas ese día"
              // el desplegable puede ser mas ancho q el campo: asi los nombres largos no se cortan
              popupMatchSelectWidth={false}
              // sin fecha de ingreso no hay campañas para ofrecer
              options={diaIngreso ? campanias.map((c) => ({ value: c._id, label: c.nombre })) : []}
            />
          </Form.Item>
        </Flex>

        <Form.List name="lotes">
          {(filas, { add, remove }) => (
            <>
              {filas.map(({ key, name }, i) => {
                const producto = productoDeFila(name);
                // la etiqueta va solo en la primera fila: las demas quedan alineadas abajo
                const etiqueta = (texto: string) => (i === 0 ? texto : undefined);
                return (
                  <Flex key={key} gap={8} align="end">
                    <Form.Item
                      label={etiqueta("Producto")}
                      name={[name, "producto"]}
                      rules={[{ required: true, message: "Elegí el producto" }]}
                      style={{ flex: 1 }}
                    >
                      <SelectConBusqueda
                        buscar={buscarProductos}
                        aOpcion={opcionProducto}
                        alElegir={(p) => p && setProductos((antes) => ({ ...antes, [p._id]: p }))}
                        placeholder="Buscá por nombre"
                        aria-label={`Producto del lote ${i + 1}`}
                      />
                    </Form.Item>
                    <Form.Item
                      label={etiqueta("Cantidad")}
                      name={[name, "cantidad"]}
                      // si cambia el producto, se vuelve a validar la cantidad (ej paso de arroz a jabon)
                      dependencies={[["lotes", name, "producto"]]}
                      rules={[
                        { required: true, message: "Ingresá la cantidad" },
                        {
                          validator: async (_, cantidad?: number) => {
                            if (cantidad !== undefined && cantidad !== null && cantidad <= 0) {
                              throw new Error("La cantidad tiene que ser mayor a 0");
                            }
                          },
                        },
                        {
                          // misma regla q el back: 2,5 jabones no tiene sentido
                          validator: async (_, cantidad?: number) => {
                            const elegido = productoDeFila(name);
                            if (elegido?.unidadMedida === UNIDAD_MEDIDA.UNIDAD && cantidad && !Number.isInteger(cantidad)) {
                              throw new Error(`${elegido.nombre} se cuenta por unidades, la cantidad tiene que ser un número entero`);
                            }
                          },
                        },
                      ]}
                      style={{ width: 170 }}
                    >
                      <InputNumber
                        decimalSeparator=","
                        suffix={producto ? textoUnidad(producto.unidadMedida) : undefined}
                        aria-label={`Cantidad del lote ${i + 1}`}
                        style={{ width: "100%" }}
                      />
                    </Form.Item>
                    <Form.Item
                      label={etiqueta("Vencimiento")}
                      name={[name, "fechaVencimiento"]}
                      rules={[{ required: true, message: "Elegí la fecha de vencimiento" }]}
                    >
                      {/* no deja elegir un vencimiento anterior al ingreso: seria aceptar algo ya vencido */}
                      <DatePicker
                        format="DD/MM/YYYY"
                        disabledDate={(dia) => Boolean(fechaIngreso && dia.isBefore(fechaIngreso, "day"))}
                        aria-label={`Vencimiento del lote ${i + 1}`}
                      />
                    </Form.Item>
                    {/* siempre queda al menos un lote: una donacion sin lotes no existe */}
                    <Form.Item label={etiqueta(" ")}>
                      <Button
                        type="text"
                        icon={<DeleteOutlined />}
                        aria-label={`Quitar lote ${i + 1}`}
                        disabled={filas.length === 1}
                        style={{ visibility: filas.length === 1 ? "hidden" : "visible" }}
                        onClick={() => remove(name)}
                      />
                    </Form.Item>
                  </Flex>
                );
              })}
              <Button type="dashed" icon={<PlusOutlined />} block onClick={() => add({})}>
                Agregar lote
              </Button>
            </>
          )}
        </Form.List>
      </Form>
    </Modal>
  );
}
