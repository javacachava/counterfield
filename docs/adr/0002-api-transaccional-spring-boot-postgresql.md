# ADR 0002: API transaccional con Spring Boot y PostgreSQL

- **Estado:** propuesta aceptada para la versión de producción; no implementada.
- **Fecha:** 2026-12-26

## Contexto

El prototipo calcula importes, existencias y cierres de caja en el navegador. Eso sirve para validar la interfaz, pero un punto de venta real necesita que esas reglas se ejecuten en un servidor: un cliente manipulado no debe poder enviar totales falsos, dos cajas no deben vender la última unidad a la vez y una venta debe quedar registrada o no quedar, nunca a medias.

Requisitos que condicionan la elección:

- Transacciones ACID con control explícito de concurrencia sobre existencias.
- Autenticación por sesión con protección CSRF probada ([ADR 0004](0004-sesion-http-only-y-autorizacion.md)).
- Migraciones de esquema versionadas y pruebas contra una base de datos real, no simulada.
- Equipo pequeño: poca ceremonia, pero sin sacrificar trazabilidad.

## Opciones consideradas

| Opción | A favor | En contra |
|---|---|---|
| **A. Spring Boot, Spring Data JPA, Flyway, PostgreSQL** | Transacciones declarativas y bloqueo en JPA; Spring Security con sesión y CSRF maduros; Flyway para migraciones; Testcontainers para pruebas con PostgreSQL real | Segundo lenguaje además de TypeScript; más ceremonia que un servidor Node |
| B. NestJS, Prisma, PostgreSQL | Un solo lenguaje de extremo a extremo; módulos bien definidos | Control fino de bloqueo y de transacciones más limitado en el ORM; el ecosistema de seguridad por sesión es más artesanal |
| C. Next.js con *route handlers* | Un solo despliegue | Mezcla la interfaz con el núcleo transaccional; peor aislamiento para un dominio crítico |
| D. Servicio gestionado (Supabase o similar) | Menos código de servidor | Las reglas viven en políticas SQL y funciones de borde; más difícil de probar y de portar |

## Decisión

Se elige la **opción A**, tal como recoge la [especificación](../SPEC.md):

- **Monolito modular** con paquetes por capacidad: `catalog`, `inventory`, `sales`, `register`, `identity` y `reports`. Cada paquete expone servicios; los controladores no acceden a repositorios de otro paquete.
- **API REST con JSON**, contrato descrito en OpenAPI. Los errores usan *Problem Details* ([RFC 9457](https://www.rfc-editor.org/rfc/rfc9457)) con un código estable (`stock_insufficient`, `duplicate_request`, `register_closed`...), equivalente a los códigos de error del dominio del prototipo.
- **El servidor es la fuente de verdad del cálculo.** El cliente envía identificadores de producto, cantidades y pagos; el servidor determina precios, descuentos, impuesto y total. La interfaz conserva su cálculo solo para previsualizar.
- **PostgreSQL** con migraciones Flyway (`V1__base.sql` en adelante) y validación del esquema al arrancar.
- **Pruebas:** JUnit 5 con Testcontainers (PostgreSQL real) para el flujo de cobro y la concurrencia; las pruebas de interfaz con Playwright y axe de este repositorio se mantienen.

## Consecuencias

- Las reglas hoy en `src/domain.ts` se reescriben en Java. Para no perder lo ya validado, las pruebas de dominio del prototipo se convierten en casos de aceptación del servidor (mismos importes y resultados esperados).
- Se añade un contrato OpenAPI y se generan los tipos de TypeScript del cliente a partir de él, para que ambos lados no diverjan.
- Habrá dos cadenas de herramientas (npm y Maven o Gradle) y dos jobs de CI.
- La interfaz deja de depender de `localStorage`: se introduce una interfaz de acceso a datos con dos implementaciones, la local (demo) y la HTTP (producción).

## Referencias

- [Spring Boot](https://spring.io/projects/spring-boot), [Spring Data JPA](https://spring.io/projects/spring-data-jpa), [Flyway](https://documentation.red-gate.com/fd), [Testcontainers](https://testcontainers.com/)
- [Problem Details for HTTP APIs (RFC 9457)](https://www.rfc-editor.org/rfc/rfc9457)
- [Twelve-Factor App](https://12factor.net/): configuración por entorno, procesos sin estado
