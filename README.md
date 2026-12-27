# Counterfield

**Punto de venta para comercio minorista: caja, pedidos, inventario, clientes y reportes, con una interfaz táctil bilingüe e instalable.**
El repositorio contiene el prototipo funcional de la interfaz y el diseño de la arquitectura de producción (API transaccional, base de datos, sesión y permisos).

*English: retail point-of-sale prototype (register, orders, inventory, customers and reports) with a bilingual, installable touch UI. Includes the production architecture design: transactional API, database, session and permissions.*

[![CI](https://github.com/javacachava/counterfield/actions/workflows/ci.yml/badge.svg)](https://github.com/javacachava/counterfield/actions/workflows/ci.yml)

[Demo en vivo](https://oliverascencio.com/demos/counterfield/) · [Arquitectura](docs/ARCHITECTURE.md) · [Hoja de ruta](docs/ROADMAP.md) · [Decisiones (ADR)](docs/adr) · [Índice de documentación](docs/README.md)

![Caja de Counterfield con catálogo, pedido y cobro simulado](docs/evidence/home-1440.png)

## Estado

> **Prototipo, versión 0.1.0.** La interfaz y las reglas de negocio funcionan y están probadas. No hay servidor: los datos de ejemplo viven en el navegador y no representan ventas, pagos ni usuarios reales.

| Área | Estado | Detalle |
|---|---|---|
| Interfaz de caja, pedidos, gestión y reportes | Implementado | React 19, Vite 8 y TypeScript en modo estricto; español e inglés. |
| Reglas de negocio | Implementado | Importes en centavos enteros, descuentos, impuesto, cobro mixto, anulaciones, devoluciones prorrateadas y cierre de caja. Dominio puro en `src/domain.ts`. |
| Validación de datos | Implementado | Esquemas Zod con relaciones entre entidades; un estado dañado no se sobrescribe. |
| Persistencia | Simulado | `localStorage` con control de revisión entre pestañas. Sin copia de seguridad ni sincronización. |
| Uso sin conexión | Implementado, acotado | El *service worker* guarda solo el shell público; sin conexión se conserva el carrito, pero no se confirma una venta. |
| API y base de datos | Diseñado | Spring Boot, PostgreSQL y Flyway. Ver [ADR 0002](docs/adr/0002-api-transaccional-spring-boot-postgresql.md). |
| Integridad transaccional | Diseñado | Clave de idempotencia, bloqueo de existencias y precios congelados por línea. Ver [ADR 0003](docs/adr/0003-integridad-de-dinero-y-existencias.md). |
| Autenticación y permisos | Simulado | El selector de perfil solo cambia la interfaz; no es una autorización. Diseño en [ADR 0004](docs/adr/0004-sesion-http-only-y-autorizacion.md). |
| Pagos, facturación fiscal y hardware | Fuera de alcance | Efectivo y tarjeta de ejemplo; el escáner es una simulación manual; la impresión usa el diálogo del navegador. |

## Qué incluye

- **Caja:** catálogo con variantes y complementos, búsqueda por nombre, SKU o código, favoritos y recientes, pedidos en espera, descuentos por línea y por pedido, cupones, puntos de fidelidad y cobro en efectivo, tarjeta o mixto.
- **Pedidos:** vistas independientes para preparación, pantalla del cliente y quiosco. El quiosco crea un pedido en espera; no cobra ni reserva existencias.
- **Gestión:** catálogo editable, inventario de productos e ingredientes con recetas, proveedores y compras, personal y turnos, clientes y cupones.
- **Caja de efectivo y reportes:** apertura y cierre con diferencia entre lo esperado y lo contado, movimientos de efectivo, historial de ventas, reporte diario y gráficos.
- **Documentos:** comprobante y reportes en PDF (jsPDF) y exportación CSV, generados en el navegador.
- **Calidad de interfaz:** tema claro y oscuro, movimiento reducido, navegación por teclado y comprobaciones automáticas de accesibilidad con axe.

## Stack

| Capa | Prototipo (hoy) | Producción (objetivo) |
|---|---|---|
| Interfaz | React 19, Vite 8, TypeScript estricto, CSS propio con tokens (`tokens.json`) | Igual. El plan original mencionaba Tailwind; se mantiene el CSS propio para conservar la identidad. |
| Validación | Zod 4 en el dominio | Zod en el cliente y Bean Validation en el servidor |
| Estado y datos | `localStorage` versionado | API REST/JSON transaccional |
| Back end | No existe | Java, Spring Boot, Spring Security y Spring Data JPA |
| Base de datos | No existe | PostgreSQL con migraciones Flyway |
| Sesión | No existe | Cookie `HttpOnly` del mismo origen, mediante proxy, y protección CSRF |
| Pruebas | Scripts de dominio, Playwright y axe | Además JUnit 5 y Testcontainers |
| Despliegue | Archivos estáticos | Contenedores detrás de un proxy inverso con HTTPS |

## Empezar

Requisitos: Node 24 (`nvm use`) y npm.

```sh
npm ci
npm run dev        # http://127.0.0.1:4326/
```

Verificación completa, igual que en CI:

```sh
npm run lint && npm run typecheck && npm run build
npx playwright install --with-deps chromium firefox webkit
npm run preview &  # sirve dist/ en http://127.0.0.1:4327/
COUNTER_ORIGIN=http://127.0.0.1:4327 npm test
```

El botón **Reiniciar demo** de la interfaz borra los datos de ejemplo de este origen.

## Estructura

```text
src/
  domain.ts          Dinero, existencias, ventas, anulaciones, devoluciones y cierres (funciones puras)
  retail-schema.ts   Esquemas Zod del módulo comercial: clientes, personal, recetas, compras, cupones
  retail-ops.ts      Operaciones de gestión: productos, existencias, pedidos en espera, efectivo, compras
  App.tsx            Caja y navegación;  Business.tsx: gestión;  PublicDisplay.tsx, DemoScanner.tsx
  pdf.ts             Comprobante y reportes en PDF
  useConnection.ts   Comprobación de conexión contra un recurso estático
public/              Manifiesto PWA, imágenes, tipografías y sus licencias
vite.config.ts       Genera el manifiesto de recursos y el service worker en cada compilación
tests/               Dominio, migración, service worker, PWA, interfaz, movimiento y accesibilidad
docs/                Arquitectura, hoja de ruta, ADR, especificación, QA, diseño y evidencias
```

## Documentación

| Documento | Contenido |
|---|---|
| [ARCHITECTURE.md](docs/ARCHITECTURE.md) | Contexto, bloques, flujos, modelo de datos, seguridad y calidad, con diagramas |
| [ROADMAP.md](docs/ROADMAP.md) | Fases hacia producción y criterios de aceptación |
| [adr/](docs/adr) | Decisiones de arquitectura con alternativas y consecuencias |
| [SPEC.md](docs/SPEC.md) | Especificación del producto de producción |
| [QA.md](docs/QA.md) | Registro de verificaciones del prototipo |
| [design/](docs/design) | Identidad de marca y sistema visual |

## Calidad y seguridad

- TypeScript estricto, ESLint, compilación y pruebas en cada cambio (GitHub Actions con permisos de solo lectura y acciones fijadas por *commit*).
- `npm audit` y Dependabot semanal. Política de reporte en [SECURITY.md](SECURITY.md).
- El prototipo no recoge datos personales: todo lo que se ve es ficticio y permanece en el navegador.

## Licencia y créditos

El código y los textos propios se publican bajo licencia MIT (véase [LICENSE](LICENSE)). Las fotografías de los productos de ejemplo, las tipografías (DM Sans, IBM Plex Mono), los iconos y la fuente de los PDF conservan sus licencias; el detalle está en [docs/licenses.md](docs/licenses.md) y [docs/PHOTO-CREDITS.md](docs/PHOTO-CREDITS.md).

Autoría: Oliver Ascencio · [oliverascencio.com](https://oliverascencio.com)
