// armar una entrega para una organizacion, en un modal
// se piden PRODUCTOS y cuanto: el back elige de q lotes sacarlo (primero el q vence antes)
// los productos se buscan en el STOCK: solo aparecen los q tienen algo para entregar, y se muestra cuanto hay
import { useState } from "react";
import { Alert, Button, DatePicker, Flex, Form, InputNumber, Modal } from "antd";
import { DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import dayjs, { type Dayjs } from "dayjs";
import SelectConBusqueda from "./SelectConBusqueda";
import { mensajeDeError } from "../services/auth";
import { crearEntrega } from "../services/entregas";
import { listarOrganizaciones, type Organizacion } from "../services/organizaciones";
import { formatearCantidad, textoUnidad, UNIDAD_MEDIDA } from "../services/productos";
import { listarStock, type StockProducto } from "../services/stock";
import { aFechaApi } from "../utils/fechas";

interface ValoresItem {
  producto?: string;
  cantidad?: number;
}

interface ValoresEntrega {
  organizacion: string;
  fecha: Dayjs;
  items: Required<ValoresItem>[];
}

// afuera del componente para q sean siempre las mismas funciones (lo pide SelectConBusqueda)
const buscarOrganizaciones = async (texto: string) =>
  (await listarOrganizaciones({ pagina: 1, limite: 20, ...(texto ? { busqueda: texto } : {}) })).organizaciones;
// lo q solo tiene stock vencido no se puede entregar: no se ofrece
const buscarStock = async (texto: string) =>
  (await listarStock({ pagina: 1, limite: 20, ...(texto ? { busqueda: texto } : {}) })).stock.filter((p) => p.disponible > 0);
const opcionOrganizacion = (o: Organizacion) => ({ value: o._id, label: o.nombre });
const opcionStock = (p: StockProducto) => ({ value: p._id, label: p.nombre });

interface FormularioEntregaProps {
  onCerrar: () => void;
  onGuardado: () => void;
}

export default function FormularioEntrega({ onCerrar, onGuardado }: FormularioEntregaProps) {
  const [form] = Form.useForm<ValoresEntrega>();
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // el stock de los productos elegidos, por id: para mostrar cuanto hay y no dejar pedir de mas
  const [elegidos, setElegidos] = useState<Record<string, StockProducto>>({});

  const items = Form.useWatch("items", form) as ValoresItem[] | undefined;
  const stockDeFila = (fila: number) => {
    const id = items?.[fila]?.producto;
    return id ? elegidos[id] : undefined;
  };

  const onFinish = async ({ organizacion, fecha, items }: ValoresEntrega) => {
    setGuardando(true);
    setError(null);
    try {
      await crearEntrega({
        organizacion,
        fecha: aFechaApi(fecha),
        items: items.map(({ producto, cantidad }) => ({ producto, cantidad })),
      });
      onGuardado();
    } catch (e) {
      // ej 409 "Arroz: hay 5 kg disponibles y se pidieron 7 kg" (otro uso el stock recien)
      setError(mensajeDeError(e));
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Modal
      open
      title="Nueva entrega"
      width={680}
      okText="Guardar"
      cancelText="Cancelar"
      confirmLoading={guardando}
      onOk={() => form.submit()}
      onCancel={onCerrar}
    >
      {error && <Alert type="error" showIcon role="alert" title={error} style={{ marginBottom: 16 }} />}

      <Form<ValoresEntrega>
        form={form}
        layout="vertical"
        requiredMark={false}
        initialValues={{ fecha: dayjs(), items: [{}] }}
        onFinish={onFinish}
      >
        <Flex gap={16} wrap>
          <Form.Item
            label="Organización"
            name="organizacion"
            rules={[{ required: true, message: "Elegí la organización" }]}
            style={{ flex: 1, minWidth: 240 }}
          >
            <SelectConBusqueda
              buscar={buscarOrganizaciones}
              aOpcion={opcionOrganizacion}
              placeholder="Buscá por nombre"
              aria-label="Organización"
            />
          </Form.Item>
          <Form.Item label="Fecha de entrega" name="fecha" rules={[{ required: true, message: "Elegí la fecha" }]}>
            {/* desde hoy en adelante: una entrega se programa, no se carga para atras */}
            <DatePicker format="DD/MM/YYYY" disabledDate={(dia) => dia.isBefore(dayjs(), "day")} aria-label="Fecha de entrega" />
          </Form.Item>
        </Flex>

        <Form.List name="items">
          {(filas, { add, remove }) => (
            <>
              {filas.map(({ key, name }, i) => {
                const stock = stockDeFila(name);
                const etiqueta = (texto: string) => (i === 0 ? texto : undefined);
                return (
                  <Flex key={key} gap={8} align="start">
                    <Form.Item
                      label={etiqueta("Producto")}
                      name={[name, "producto"]}
                      rules={[{ required: true, message: "Elegí el producto" }]}
                      style={{ flex: 1 }}
                    >
                      <SelectConBusqueda
                        buscar={buscarStock}
                        aOpcion={opcionStock}
                        alElegir={(p) => p && setElegidos((antes) => ({ ...antes, [p._id]: p }))}
                        placeholder="Buscá en el stock"
                        aria-label={`Producto ${i + 1}`}
                      />
                    </Form.Item>
                    <Form.Item
                      label={etiqueta("Cantidad")}
                      name={[name, "cantidad"]}
                      // cuanto hay HOY (si la entrega es para otro dia, el back controla q no este vencido para entonces)
                      extra={stock ? `Disponible hoy: ${formatearCantidad(stock.disponible, stock.unidadMedida)}` : undefined}
                      dependencies={[["items", name, "producto"]]}
                      rules={[
                        { required: true, message: "Ingresá la cantidad" },
                        {
                          validator: async (_, cantidad?: number) => {
                            if (cantidad === undefined || cantidad === null) return;
                            if (cantidad <= 0) throw new Error("La cantidad tiene que ser mayor a 0");
                            const elegido = stockDeFila(name);
                            if (!elegido) return;
                            if (elegido.unidadMedida === UNIDAD_MEDIDA.UNIDAD && !Number.isInteger(cantidad)) {
                              throw new Error(`${elegido.nombre} se cuenta por unidades, la cantidad tiene que ser un número entero`);
                            }
                            if (cantidad > elegido.disponible) {
                              throw new Error(`Hay ${formatearCantidad(elegido.disponible, elegido.unidadMedida)} disponibles`);
                            }
                          },
                        },
                      ]}
                      style={{ width: 200 }}
                    >
                      <InputNumber
                        decimalSeparator=","
                        suffix={stock ? textoUnidad(stock.unidadMedida) : undefined}
                        aria-label={`Cantidad del producto ${i + 1}`}
                        style={{ width: "100%" }}
                      />
                    </Form.Item>
                    {/* siempre queda al menos un producto: una entrega vacia no existe */}
                    <Form.Item label={etiqueta(" ")}>
                      <Button
                        type="text"
                        icon={<DeleteOutlined />}
                        aria-label={`Quitar producto ${i + 1}`}
                        disabled={filas.length === 1}
                        style={{ visibility: filas.length === 1 ? "hidden" : "visible" }}
                        onClick={() => remove(name)}
                      />
                    </Form.Item>
                  </Flex>
                );
              })}
              <Button type="dashed" icon={<PlusOutlined />} block onClick={() => add({})}>
                Agregar producto
              </Button>
            </>
          )}
        </Form.List>
      </Form>
    </Modal>
  );
}
