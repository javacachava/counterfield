# ADR 0003: Integridad de dinero, existencias e idempotencia

- **Estado:** propuesta aceptada para la versión de producción; las reglas ya están implementadas en el prototipo (cliente) y se trasladarían al servidor.
- **Fecha:** 2026-12-26

## Contexto

Los errores más caros de un punto de venta son tres: cobrar de más o de menos por redondeos, vender existencias que no hay y registrar dos veces la misma venta cuando la red falla y el cajero reintenta. El prototipo ya trata los tres casos en `src/domain.ts`; el diseño de producción debe garantizarlos con restricciones de base de datos, no solo con código.

## Decisión

1. **Dinero como entero en unidades menores.** Columnas `BIGINT` con sufijo `_minor` y una columna de moneda de tres letras. No se usa `FLOAT` ni `DOUBLE`. La regla de redondeo es la del prototipo: cada concepto (descuento de línea, descuento de pedido, impuesto) se redondea al entero más cercano, y los prorrateos, como las devoluciones parciales, se calculan por diferencia acumulada con aritmética entera para que la suma de las partes sea exactamente el total.
2. **Precio y nombre congelados en la línea.** `sale_line.unit_price_minor` y `product_name_snapshot` copian los valores vigentes al vender. Cambiar el catálogo después no altera ventas pasadas ni sus devoluciones.
3. **Idempotencia por clave.** El cliente envía `Idempotency-Key` (una por intento de cobro, generada al abrir el diálogo). `sale.idempotency_key` tiene restricción `UNIQUE`. Si la clave ya existe con el mismo contenido, la API devuelve la venta original; si el contenido difiere, responde con un error de conflicto. Esta cabecera es de uso extendido ([Stripe](https://docs.stripe.com/api/idempotent_requests)) y está en proceso de estandarización en el IETF ([borrador](https://datatracker.ietf.org/doc/draft-ietf-httpapi-idempotency-key-header/)).
4. **Existencias sin sobreventa.** `product.on_hand` con `CHECK (on_hand >= 0)`. Dentro de la transacción de venta, cada línea ejecuta una actualización condicional (`UPDATE ... SET on_hand = on_hand - :qty WHERE id = :id AND on_hand >= :qty`) en orden de identificador, para evitar bloqueos cruzados. Si alguna afecta cero filas, se revierte toda la venta.
5. **Libro de movimientos.** Cada cambio de existencias inserta una fila en `stock_movement` (solo se añaden filas). Una comprobación periódica verifica que `on_hand` es igual a la suma de movimientos.
6. **Las ventas no se borran.** Ninguna ruta ni rol de base de datos tiene `DELETE` sobre `sale`, `sale_line` ni `payment_record`. Una anulación inserta un `void_event` con motivo y autorizante; una devolución, un movimiento inverso.
7. **Cierre de caja.** El efectivo esperado se calcula con la fórmula del prototipo: fondo inicial más ventas en efectivo, más movimientos de efectivo, menos devoluciones en efectivo. Se guarda al cerrar junto con lo contado.

## Alternativas descartadas

- **Bloqueo pesimista de filas con `SELECT ... FOR UPDATE` y verificación en la aplicación.** Funciona, pero deja una ventana entre la lectura y la escritura y requiere más código; la actualización condicional lo resuelve en una sola sentencia.
- **Idempotencia solo en el cliente** (deshabilitar el botón): no protege frente a reintentos automáticos ni a dos pestañas.
- **Decimales (`NUMERIC`) para el dinero:** válido, pero el prototipo ya trabaja con enteros y evita conversiones y errores de escala entre el cliente y el servidor.

## Consecuencias

- La suite de dominio del prototipo (`tests/domain.mjs`) sirve como especificación ejecutable: el servidor debe reproducir los mismos totales y errores.
- Hay que escribir una prueba de concurrencia (dos solicitudes simultáneas por la última unidad) con Testcontainers.
- La clave de idempotencia obliga a conservar las ventas el tiempo suficiente para responder a reintentos, aunque se archiven los reportes.
