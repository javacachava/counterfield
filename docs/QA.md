# Counterfield — QA de interfaz local

> Registro histórico de la revisión del prototipo. Menciona maquetas estáticas, capturas y pruebas de revisión que pertenecen al repositorio de portafolio y no se incluyen aquí; las pruebas de este repositorio están en `tests/` y se describen en el README.

Entorno: revisión frontend local; datos ficticios; ninguna venta ni pago real.

## Gestión comercial de demo · 2 diciembre 2026

La app React/Vite amplía el recorrido local con catálogo editable, variantes y complementos como artículos separados, pedidos en espera, clientes, puntos, cupones, pagos simulados en efectivo/tarjeta/mixto, preparación, productos e ingredientes, devoluciones, compras, turnos, caja, reportes, CSV, PDF y respaldo. Hay pantallas independientes para cliente, preparación y quiosco. La venta, devolución y cierre se validan como cambios del mismo estado local; una devolución de un turno posterior no altera el cierre anterior. Los datos anteriores se conservan y no se rellenan con movimientos inventados.

Pasaron `npm run lint`, `npm run typecheck`, `npm run build` y `COUNTER_ORIGIN=http://127.0.0.1:4327 npm test`. Las pruebas de dominio verificaron centavos, impuestos, descuentos, cobro mixto, recetas, puntos, devoluciones parciales y completas, reparto exacto entre líneas y métodos, cierres posteriores, referencias inválidas y migración del estado previo. La prueba de interfaz recorrió producto, cliente, turno, receta, compra y recepción, venta, comprobante PDF, pantalla de cliente, preparación, quiosco, devolución, CSV, respaldo/restauración y reporte por fecha. También comprobó perfiles simulados, categorías y modo oscuro.

Chromium verificó los siete anchos de la suite y axe en las vistas, diálogos y pantallas independientes móviles, sin infracciones automáticas detectadas en esas comprobaciones. Firefox y WebKit automatizados verificaron recorridos de caja e interfaz offline. Chromium también generó un PDF sin conexión después de cargar el shell; se corrigió el respaldo de caché para los recursos públicos con `Vary: Origin`. Las capturas actuales están en `app-vite/evidence/`; la portada del caso fue regenerada desde `captures/counterfield-app-1440.png`.

La simulación guarda datos en `localStorage`: no hay backend transaccional, autenticación, permisos de seguridad, pagos, facturación fiscal ni sincronización garantizada entre pestañas. Los pedidos en espera no reservan existencias. Faltan pruebas en lectores de pantalla, dispositivos táctiles, impresoras y terminales físicos. El prototipo estático anterior conserva su alcance original.

## Movimiento y mostrador compacto · 2 diciembre 2026

La app React/Vite incorpora movimiento breve para catálogo, pedido, navegación, avisos, confirmación y recibo. El escáner es manual y simulado; el inventario se puede filtrar y el gráfico utiliza ventas locales de ejemplo. El importe accesible siempre es exacto y se respeta `prefers-reduced-motion`. La barra lateral se contrae en escritorio; el pedido permanece visible con desplazamiento interno y, en móvil, aparece un resumen fijo hasta que el botón de cobro vuelve a estar visible. La revisión estática anterior no recibió estos cambios.

`npm run lint`, `npm run typecheck`, `npm run build` y `COUNTER_ORIGIN=http://127.0.0.1:4327 npm test` pasaron. La suite verificó Chromium a 320, 360, 390, 430, 768, 1440 y 1920 px, y recorridos de caja y modo offline en Firefox y WebKit automatizados. `tests/motion.mjs` comprobó escáner, carrito, detalle, gráfico, panel fijo y su desplazamiento, barra móvil, navegación contraída, Escape y movimiento reducido; axe no detectó infracciones automáticas en el escáner ni en la barra lateral contraída. Capturas propias en `app-vite/evidence/`, incluida `order-bar-390.png`; se actualizó la portada del caso. No se probaron lectores de pantalla, dispositivos táctiles ni impresoras físicas.

## Fotografías de referencia · 2 diciembre 2026

Los seis productos de ejemplo usan fotografías optimizadas y acreditadas en `PHOTO-CREDITS.md`, tanto en la revisión estática como en la app React. Se revisaron las capturas de la app a 1440 y 390 px, la carga de las seis imágenes y la ausencia de desbordamiento horizontal. En Chromium se comprobaron las seis fotografías desde la caché sin conexión en ambas versiones. En la app pasaron lint, typecheck, compilación y la suite completa: lógica, navegación, caja simulada y accesibilidad automática en Chromium, además de recorridos en Firefox y WebKit automatizados. La comprobación offline de la app también pasó en los tres navegadores. Se corrigió una espera de la prueba para contemplar la validación asíncrona del importe. No se probaron dispositivos físicos.

## Comprobaciones

- Chromium: seis anchos (360, 390, 430, 768, 1440 y 1920 px); desbordamiento horizontal de página, búsqueda y categorías, carrito y cantidades, validación de efectivo, existencias, comprobante, historial, caja y reporte.
- Se comprueba fallback cuando JavaScript está desactivado y bloqueo de confirmación cuando el navegador informa que está offline, conservando el carrito.
- Firefox: comprobación móvil de 390 px. Axe: comprobaciones automáticas parciales; no son una certificación de accesibilidad. El detalle ejecutable y resultados se encuentran en `tests/`.
- El comprobante incluye declaración visible de simulación. El diálogo de impresión usa `window.print()` y una hoja de estilos específica, sin conectar impresoras.

## Pendiente

En esta primera fase WebKit requería bibliotecas que no estaban disponibles; la comprobación posterior figura más abajo. Falta revisar físicamente los controles táctiles, impresión y lectores de pantalla; la inspección automatizada no reemplaza esas pruebas. El comportamiento de conexión offline es una simulación de interfaz, no un modo de venta sin red. La identidad y el contenido esperan aprobación visual; no hay backend, autenticación, inventario compartido ni pagos operativos.

Comprobación complementaria ejecutada con `node tests/extra.mjs`: navegación por teclado, Escape y axe en las cinco vistas a 390 px sin infracciones automáticas detectadas. Carga local aislada hasta `networkidle`: 1138 ms en una ejecución; no es una medición representativa de producción.

## Nueva revisión visual · 1 diciembre 2026

`CHROMIUM_PATH=/usr/bin/google-chrome node tests/ui.mjs`: aprobó 360, 390, 430, 768, 1440 y 1920 px, flujo de carrito/caja/ticket, fallback sin JS, bloqueo offline y Firefox 390. `CHROMIUM_PATH=/usr/bin/google-chrome node tests/extra.mjs`: navegación por teclado y axe en cinco vistas móviles sin infracciones automáticas detectadas. Las capturas fueron regeneradas por el test. Persisten las limitaciones de dispositivos físicos, impresión y lector de pantalla; la comprobación posterior de WebKit figura más abajo.

El descuento y la anulación son simulaciones locales, sin autorización real. `node tests/discount-void.mjs` comprobó redondeo en centavos, descuento en comprobante, anulación, restauración de existencias, totales y persistencia tras recarga. La prueba general se actualizó para identificar el botón de comprobante por su nombre al existir ahora dos acciones en el historial.

`node tests/catalog.mjs` comprobó la edición de precio y stock locales en seis anchos, validación frente al carrito, persistencia y conservación del precio original en un comprobante anterior; axe automático pasó en el diálogo a 390 y 1440 px. No hay autorización ni inventario compartido.

`tests/closures.mjs` verificó apertura, ventas, anulación, cierre con diferencia, validación, conservación del carrito, bloqueo de anulación tras el cierre y persistencia de dos sesiones en seis anchos de Chromium y Firefox móvil. Axe pasó en el diálogo a 390 y 1440 px; se inspeccionó la vista móvil. También pasaron `tests/ui.mjs`, `tests/discount-void.mjs`, `tests/catalog.mjs` y `tests/extra.mjs`. Son cálculos locales de ejemplo, sin cierre comercial, auditoría protegida ni procesamiento de pagos.

## WebKit automatizado · 1 diciembre 2026

`tests/webkit-front.mjs` comprobó búsqueda de producto y adición al carrito de muestra en 390 y 1440 px, ausencia de desbordamiento y errores de página, y axe en 390 sin infracciones automáticas. `tests/webkit-depth.mjs` comprobó una alternativa visible sin JavaScript en 390. El navegador WebKit de Playwright se ejecutó con bibliotecas aisladas en `/tmp`; ver `09-qa/validacion-webkit.md`. Son pruebas puntuales en WebKit automatizado, no una prueba de Safari en dispositivo físico ni una certificación.

## Caché de interfaz y conexión · 1 diciembre 2026

`tests/pwa.mjs` verificó el manifiesto en Chromium, los iconos con el isotipo, la apertura desde caché tras perder conexión, el carrito conservado, el bloqueo de venta, un servidor inalcanzable con navegador aparentemente conectado, doble confirmación y cancelación o pérdida de conexión durante la confirmación. `tests/pwa-cross.mjs` comprobó carga offline, carrito y bloqueo en Firefox y WebKit automatizados. `tests/sw-failover.mjs` comprobó respuesta de red si falla la caché, respaldo de caché si falla la red, exclusión de consultas y POST y limpieza limitada al ámbito propio. Se repitieron las pruebas de caja, catálogo, descuentos, cierres, teclado y axe. No se ha probado la instalación en teléfono, impresora ni lector de pantalla físicos; la interfaz no procesa pagos ni confirma transacciones reales.

## Revisión bilingüe · 1 diciembre 2026

`tests/counter-language.mjs` comprobó cinco vistas españolas en Chromium a 320/360/390/430/768/1440/1920 px, navegación móvil, búsqueda de productos, carrito, descuento, comprobante, anulación y cierre de demo. Verificó cambio de idioma con carrito conservado sin conexión, bloqueo de cobro y pérdida de red durante la confirmación sin registrar venta. Firefox y WebKit automatizados comprobaron apertura offline, cambio de idioma, carrito y bloqueo. Axe no detectó infracciones automáticas en las cinco vistas a 390/1440. `tests/test_counter_translation.py` verificó la generación y el rechazo de textos o etiquetas accesibles sin traducir. Se repitieron las pruebas inglesas de PWA, cierres, catálogo, descuentos y teclado. Capturas españolas inspeccionadas: `captures/spanish-390.webp` y `captures/spanish-1440.webp`. Faltan revisión editorial y pruebas físicas; no hay pagos reales ni ventas offline productivas.

## Frontend React/Vite independiente · 1 diciembre 2026

Se revisaron visualmente `app-vite/evidence/home-390.png`, `home-1440.png` y `receipt-390.png`, con datos ficticios. La compilación de Vite, lint y tipos pasaron; `npm audit --audit-level=high` registró cero vulnerabilidades en esa ejecución y `npm ci --dry-run` terminó correctamente. `tests/domain.mjs` verificó centavos, existencias, descuento, comprobantes, anulación, cierre y moneda. `tests/sw.mjs` verificó el manifiesto de caché, el respaldo, la limpieza de su propio ámbito y la exclusión de consultas, POST y API.

La prueba de navegador sobre el build comprobó Chromium a 320, 360, 390, 430, 768, 1440 y 1920 px, seis vistas y axe en 390/1440, además de recibo, descuento, cambios de precio, anulación, caja, reportes, perfil y cambio de idioma. Probó moneda EUR, datos dañados o almacenamiento bloqueado y conflicto detectado mientras un diálogo estaba abierto. Firefox y WebKit automatizados recorrieron idioma, carrito y comprobante. La prueba PWA independiente verificó el manifiesto, la caché, el carrito offline, la pérdida de conexión y las confirmaciones simultáneas o canceladas en Chromium; Firefox y WebKit verificaron apertura offline y cambio de idioma. Una primera ejecución de la suite recibió señal 143 tras WebKit; la repetición completa de `npm test` pasó, al igual que la prueba PWA independiente. `tests/counter-language.mjs` también verificó la demo estática previa y el nuevo enlace español del portafolio.

La ejecución automatizada no equivale a una prueba física de instalación, impresora, pantalla táctil o lector de pantalla. Falta revisión editorial inglesa. La comprobación de red solo verifica un recurso estático; no existe transacción ni autorización real, y el aviso entre pestañas no garantiza atomicidad.
