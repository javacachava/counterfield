# Movimiento y ergonomía — 2 diciembre 2026

1. Compactar el mostrador y mantener visibles navegación y pedido en escritorio; en pantallas pequeñas se conserva el flujo natural de la página y aparece un resumen fijo con acceso al cobro cuando el botón del pedido queda fuera de la vista.
2. Añadir transiciones breves a catálogo, pedido, navegación, avisos, recibo y estados, con CSS y animación local. Las cantidades, reglas y cálculos mantienen el estado original y el total accesible es exacto.
3. Incorporar un escáner manual de ejemplo, filtros de inventario, detalle de ventas y un gráfico de transacciones calculado de datos locales. El escáner no accede a cámara ni hardware.
4. Respetar `prefers-reduced-motion`, mantener controles de teclado y no introducir animaciones infinitas ni conexiones de pago. Validar con los comandos y pruebas de `README.md` y documentar los resultados en `../../QA.md`.

Esto modifica la app React/Vite de revisión, no convierte el prototipo estático anterior ni el punto de venta en una aplicación comercial operativa.

## Ampliación del recorrido local · 2 diciembre 2026

1. Extender el catálogo y validar el estado existente sin borrar datos previos; conservar precios, costes conocidos, descuentos e impuestos de cada venta.
2. Conectar venta, pedido de preparación, inventario de productos e ingredientes, caja y puntos; conectar devoluciones con cada uno y conservar cierres anteriores.
3. Añadir gestión de clientes, cupones, proveedores, compras, personal, turnos y ajustes; pedidos en espera, pantallas de cliente, preparación y quiosco, exportaciones y respaldo local.
4. Probar reglas de centavos, migración, persistencia, pestañas, modo reducido, PDF, CSV y accesibilidad automatizada; documentar resultados reales en `../../QA.md`.

Las variantes y complementos son artículos de ejemplo separados. Los puntos siguen una regla visible de demo: un punto por cada unidad entera del total y 100 puntos por un 10 % de descuento. El historial previo no se rellena con operaciones inventadas. No hay autenticación, procesamiento de pagos, impuestos fiscales, backend, sincronización garantizada ni control de hardware; los datos de demo no son privados.
