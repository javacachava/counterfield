# Hoja de ruta hacia producción

La [especificación](SPEC.md) define el producto final; esta hoja de ruta ordena el trabajo restante para llegar a él. Cada fase termina con criterios de salida comprobables.

## Situación actual

| Fase | Contenido | Estado |
|---|---|---|
| 0 | Prototipo de interfaz y reglas de negocio en el cliente | Hecha (v0.1.0) |
| 1 | Contrato de API y esqueleto del servidor | Pendiente |
| 2 | Catálogo e inventario sobre la API | Pendiente |
| 3 | Cobro transaccional | Pendiente |
| 4 | Caja, anulaciones, devoluciones y auditoría | Pendiente |
| 5 | Identidad y permisos | Pendiente |
| 6 | Reportes, endurecimiento y despliegue | Pendiente |

## Fase 1: contrato de API y esqueleto del servidor

- Proyecto Spring Boot con paquetes por capacidad, PostgreSQL con Flyway (`V1__base.sql` con el modelo de [ARCHITECTURE.md](ARCHITECTURE.md#82-producción-modelo-relacional-objetivo)) y Docker Compose para el entorno local.
- Contrato OpenAPI y tipos de TypeScript generados para el cliente.
- **Salida:** `docker compose up` levanta API y base de datos; una prueba con Testcontainers aplica las migraciones y consulta el catálogo.

## Fase 2: catálogo e inventario

- CRUD de productos y categorías, ajustes de existencias con su movimiento.
- La interfaz usa una interfaz de acceso a datos con dos implementaciones: local (demo) y HTTP.
- **Salida:** el catálogo editado en la interfaz persiste en PostgreSQL; el libro de movimientos coincide con las existencias.

## Fase 3: cobro transaccional

- `POST /api/sales` con clave de idempotencia, cálculo en el servidor, precio congelado y actualización condicional de existencias ([ADR 0003](adr/0003-integridad-de-dinero-y-existencias.md)).
- **Salida (criterios de aceptación de la especificación):**
  - una solicitud repetida produce una sola venta;
  - existencias insuficientes impiden confirmar;
  - dos solicitudes simultáneas por la última unidad: una se confirma y la otra recibe el error de existencias;
  - los totales coinciden con los de `tests/domain.mjs`.

## Fase 4: caja, anulaciones, devoluciones y auditoría

- Apertura y cierre de caja, movimientos de efectivo, anulación con motivo, devolución prorrateada, eventos de auditoría.
- **Salida:** apertura, venta, comprobante y cierre cuadran con ventas y anulaciones; ninguna venta cerrada se puede borrar.

## Fase 5: identidad y permisos

- Sesión `HttpOnly`, CSRF, roles y matriz de permisos ([ADR 0004](adr/0004-sesion-http-only-y-autorizacion.md)).
- **Salida:** el cajero no cambia precios ni abre reportes restringidos (403); petición sin token CSRF rechazada; acceso a un recurso ajeno denegado.

## Fase 6: reportes, endurecimiento y despliegue

- Reportes diarios y por periodo con paginación; registros estructurados y métricas; copias de seguridad con restauración probada.
- Contenedores, proxy con HTTPS, límites de recursos y revisión final de seguridad (lista de [OWASP ASVS](https://owasp.org/www-project-application-security-verification-standard/) nivel 1 como mínimo).
- **Salida:** impresión y diseño táctil probados en dispositivos físicos; restauración de una copia verificada con conteos; revisión de accesibilidad con lector de pantalla.

## Definición de terminado (todas las fases)

- Lint, tipos, compilación y pruebas pasan en CI; sin vulnerabilidades altas en `npm audit` ni en las dependencias de Java.
- Documentación y ADR al día; registro de cambios actualizado.
- Sin secretos ni datos personales en el repositorio.
