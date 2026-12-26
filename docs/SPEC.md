# Especificación del producto: Counterfield — POS

> Extracto del plan maestro. Describe la versión de producción objetivo. El prototipo implementa solo una parte; consulte la sección *Estado* del README.

**Slug:** `counterfield`. **Usuarios:** cajero y gerente. **MVP:** punto de venta genérico, sin referencias a un restaurante.

- Catálogo y categorías, precios, existencias, apertura/cierre de caja, venta con carrito, descuentos autorizados, cobro efectivo simulado, ticket imprimible, historial, anulaciones con auditoría y reportes diarios. Una tienda, una moneda configurable, inicialmente USD, sin procesamiento bancario ni emisión fiscal. Interfaz táctil instalable PWA; caché de shell sin ventas offline. Si se pierde red, bloquear cobro y conservar carrito local sin afirmar venta confirmada.
- Pantallas: login, caja, catálogo, carrito, confirmación, ticket, inventario, cierres, reportes y administración.
- Arquitectura: React + Vite + TS/Tailwind; Java/Spring Boot, Spring Security, Spring Data JPA, Flyway, PostgreSQL; login con sesión HttpOnly same-origin mediante proxy, CSRF. JUnit/Testcontainers y Playwright. API transaccional; frontend envía IDs y cantidades, no totales confiables.
- Datos: User, Role, Product, Category, StockMovement, RegisterSession, Sale, SaleLine, PaymentRecord, VoidEvent. Cantidades y precios con precisión explícita; snapshot de precios; idempotency key para checkout; lock/actualización atómica de existencias. No borrar ventas cerradas.
- Identidad: `#653C22`, `#E9D9C4`, `#D98A45`, `#FAF8F4`, `#292522`; DM Sans + IBM Plex Mono. Logotipo basado en mostrador/ticket; botones grandes, total prominente, verde/rojo semánticos accesibles.
- Aceptación: apertura → venta → ticket → cierre cuadra con ventas y anulaciones; solicitud duplicada produce una venta; stock insuficiente impide confirmación; cajero no cambia precio ni reportes restringidos; impresión y layout táctil probados.
- Excluye: facturación electrónica, tarjeta real, KDS, hardware fiscal, múltiples sucursales, sincronización offline.



