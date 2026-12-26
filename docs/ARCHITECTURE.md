# Arquitectura de Counterfield

Este documento sigue el esquema [arc42](https://arc42.org/) en versión reducida y usa el modelo [C4](https://c4model.com/) para los diagramas. Describe dos cosas por separado, para que nadie confunda una con la otra:

- **Prototipo (hoy):** lo que el repositorio ejecuta realmente.
- **Producción (objetivo):** el diseño al que se llegaría, derivado de la [especificación](SPEC.md) y razonado en los [ADR](adr).

## 1. Objetivos y alcance

Counterfield es un punto de venta para un comercio pequeño con una sola tienda y una moneda configurable. Debe permitir cobrar con rapidez en pantalla táctil, mantener las existencias correctas y cerrar la caja con cifras que cuadren.

| Objetivo | Cómo se mide |
|---|---|
| Una venta nunca se duplica ni se pierde | Solicitud repetida produce una sola venta; ver [flujo de cobro](#62-cobro-en-producción-objetivo) |
| Las existencias no quedan negativas | Una venta con existencias insuficientes no se confirma |
| El cierre de caja cuadra | Efectivo esperado = fondo inicial + ventas en efectivo ± movimientos − devoluciones en efectivo |
| El cajero no excede su rol | El cajero no cambia precios ni abre reportes restringidos (objetivo; el prototipo solo lo simula) |
| La interfaz es usable en táctil y accesible | WCAG 2.2 AA verificado con axe en móvil y escritorio |

**Fuera de alcance:** facturación electrónica, tarjeta real, pantalla de cocina como producto independiente, hardware fiscal, varias sucursales y sincronización sin conexión.

## 2. Restricciones

- El plan exige una API transaccional: el cliente envía identificadores y cantidades, nunca totales de confianza.
- Importes en unidades menores (centavos) con precisión explícita; no se usa coma flotante para dinero.
- Las ventas cerradas no se borran: se anulan o se devuelven con registro de motivo.
- El prototipo debe poder alojarse como sitio estático.
- Sin datos reales de personas ni de pagos en ningún entorno de demostración.

## 3. Contexto

```mermaid
flowchart LR
    cashier(["Cajero"])
    manager(["Gerente"])
    prep(["Preparación"])
    customer(["Cliente"])
    cf["Counterfield<br/>caja, pedidos, inventario<br/>clientes y reportes"]
    printer["Impresora<br/>diálogo del navegador"]
    pay["Procesador de pagos<br/>fuera de alcance"]
    tax["Facturación fiscal<br/>fuera de alcance"]
    cashier --> cf
    manager --> cf
    prep --> cf
    customer -->|"pantalla y quiosco"| cf
    cf --> printer
    cf -.-> pay
    cf -.-> tax
    classDef out stroke-dasharray: 4 3,color:#6b6259
    class pay,tax out
```

## 4. Estrategia de la solución

| Decisión | Prototipo (hoy) | Producción (objetivo) | Registro |
|---|---|---|---|
| Dónde viven las reglas de negocio | Funciones puras en `src/domain.ts` | En el servidor; el cliente las reutiliza solo para mostrar | [ADR 0002](adr/0002-api-transaccional-spring-boot-postgresql.md) |
| Dinero | Centavos enteros; `BigInt` para el prorrateo | `BIGINT` en unidades menores más código de moneda | [ADR 0003](adr/0003-integridad-de-dinero-y-existencias.md) |
| Duplicados | Identificador de venta único | Clave de idempotencia con restricción única | ADR 0003 |
| Existencias | Se descuentan en el mismo estado candidato | Bloqueo de filas y libro de movimientos | ADR 0003 |
| Sesión y permisos | Perfil de muestra que solo cambia la interfaz | Cookie `HttpOnly`, CSRF y control de acceso por rol | [ADR 0004](adr/0004-sesion-http-only-y-autorizacion.md) |
| Sin conexión | Shell en caché; no se confirman ventas | Igual: una venta exige servidor | [ADR 0001](adr/0001-local-pos.md) |

## 5. Vista de bloques

### 5.1 Prototipo (hoy)

```mermaid
flowchart TB
    subgraph browser["Navegador"]
        ui["Interfaz React<br/>App · Business · PublicDisplay"]
        domain["Dominio puro y esquemas Zod<br/>domain.ts · retail-ops.ts · retail-schema.ts"]
        store[("localStorage<br/>counterfield-vite-demo-v1")]
        pdf["Comprobantes y reportes<br/>jsPDF y CSV"]
        sw["Service worker<br/>solo shell público"]
    end
    host["Servidor estático<br/>HTML, JS, CSS y ping.txt"]
    ui --> domain
    domain --> store
    ui --> pdf
    ui -->|"comprobación de conexión"| host
    sw -->|"red primero, caché de respaldo"| host
```

Puntos relevantes:

- `domain.ts` no toca el DOM ni el almacenamiento: recibe un estado y devuelve un `Result` con el estado nuevo o un código de error (`stock`, `cash`, `closed`, `duplicate`...). Eso permite probarlo sin navegador (`tests/domain.mjs`).
- `stateSchema` valida el estado completo y sus relaciones (por ejemplo, que cada línea de venta apunte a un producto existente o que un reembolso no supere la venta). Si el estado guardado no pasa la validación, la interfaz lo conserva intacto y avisa en lugar de sobrescribirlo.
- Cada escritura incrementa `revision`. Otra pestaña que detecta un cambio ajeno muestra un aviso y bloquea la edición potencialmente obsoleta. No es concurrencia real: la comparación y la escritura en `localStorage` no son atómicas.
- El *service worker* se genera en la compilación con una lista explícita de recursos públicos del mismo origen. No intercepta consultas, escrituras, `/api` ni `ping.txt`.

### 5.2 Producción (objetivo)

```mermaid
flowchart TB
    user(["Usuario"]) -->|"HTTPS"| proxy["Proxy inverso<br/>mismo origen"]
    proxy -->|"archivos estáticos"| spa["Interfaz React"]
    proxy -->|"/api"| api["API Spring Boot<br/>Spring Security · Spring Data JPA"]
    api --> db[("PostgreSQL<br/>migraciones Flyway")]
    api --> log["Auditoría y registros<br/>sin secretos"]
    ci["CI: JUnit, Testcontainers<br/>Playwright y axe"] -.-> api
    ci -.-> spa
```

El proxy sirve la interfaz y la API desde el mismo origen: la cookie de sesión no necesita CORS ni se expone a otros sitios. La base de datos solo es accesible desde la API.

## 6. Vista de ejecución

### 6.1 Cobro en el prototipo

`completeSale` comprueba estas condiciones antes de modificar nada y, si alguna falla, devuelve su código de error sin cambiar el estado.

```mermaid
flowchart TD
    start(["Confirmar venta simulada"]) --> open{"¿Caja abierta?"}
    open -- no --> e1["closed"]
    open -- sí --> cart{"¿Carrito con artículos?"}
    cart -- no --> e2["empty"]
    cart -- sí --> dup{"¿Identificador nuevo<br/>y por debajo del límite?"}
    dup -- no --> e3["duplicate o limit"]
    dup -- sí --> stock{"¿Existencias de productos<br/>e ingredientes suficientes?"}
    stock -- no --> e4["stock"]
    stock -- sí --> pay{"¿Efectivo y tarjeta<br/>cubren el total?"}
    pay -- no --> e5["cash o amount"]
    pay -- sí --> build["Construir la venta con precios<br/>y descuentos congelados"]
    build --> apply["Descontar existencias e ingredientes<br/>sumar puntos, crear el pedido"]
    apply --> save["Guardar con revision + 1"]
    save --> receipt(["Comprobante"])
```

### 6.2 Cobro en producción (objetivo)

```mermaid
sequenceDiagram
    autonumber
    actor C as Cajero
    participant UI as Interfaz React
    participant API as API Spring Boot
    participant DB as PostgreSQL
    C->>UI: Confirmar cobro
    UI->>API: POST /api/sales con Idempotency-Key, productos, cantidades y pagos
    API->>DB: Buscar la clave de idempotencia
    alt La clave ya existe
        DB-->>API: Venta original
        API-->>UI: 200 con la misma venta
    else Clave nueva
        API->>DB: Iniciar transacción y bloquear las filas de producto
        API->>API: Calcular precios, descuentos e impuesto en el servidor
        alt Existencias insuficientes
            API->>DB: Revertir
            API-->>UI: 409 con el código de error
        else Existencias suficientes
            API->>DB: Insertar venta, líneas con precio congelado, pagos y movimientos de existencias
            API->>DB: Actualizar existencias y confirmar
            API-->>UI: 201 con el comprobante
        end
    end
```

### 6.3 Ciclo de vida de la caja y de los pedidos

```mermaid
stateDiagram-v2
    [*] --> Cerrada
    Cerrada --> Abierta: abrir con fondo inicial
    Abierta --> Abierta: venta, anulación, devolución o movimiento de efectivo
    Abierta --> Cerrada: cerrar con efectivo contado
    Cerrada --> [*]
```

```mermaid
stateDiagram-v2
    [*] --> Pendiente
    Pendiente --> EnPreparación: empezar
    EnPreparación --> Listo: marcar listo
    Listo --> Entregado: entregar
    Pendiente --> Cancelado: anular la venta
    EnPreparación --> Cancelado: anular la venta
    Listo --> Cancelado: anular la venta
    Entregado --> Cancelado: anular la venta
    Cancelado --> [*]
```

Anular una venta exige un motivo, solo es posible dentro de la caja abierta que la registró y mientras no tenga devoluciones. Restituye existencias, ingredientes y puntos de fidelidad, cancela el pedido asociado y conserva la venta con su fecha y motivo de anulación.

## 7. Vista de despliegue

| Entorno | Prototipo | Producción (objetivo) |
|---|---|---|
| Alojamiento | Archivos estáticos (`dist/`) en cualquier servidor HTTP; el *service worker* exige HTTPS o `localhost` | Contenedores para la API y la base de datos, detrás de un proxy con HTTPS |
| Configuración | Sin variables secretas (`.env.example` vacío) | Variables de entorno; secretos fuera del código |
| Datos | `localStorage` por navegador y origen | PostgreSQL con copias de seguridad y restauración probada |

## 8. Modelo de datos

### 8.1 Prototipo: entidades de los esquemas Zod

```mermaid
erDiagram
    PRODUCT ||--o{ SALE_LINE : "se vende como"
    PRODUCT ||--o{ STOCK_MOVEMENT : "ajusta"
    PRODUCT ||--o{ RECIPE : "usa"
    INGREDIENT ||--o{ RECIPE : "forma parte"
    INGREDIENT ||--o{ INGREDIENT_MOVEMENT : "ajusta"
    CATEGORY ||--o{ PRODUCT : "agrupa"
    SUPPLIER ||--o{ PURCHASE : "recibe"
    PRODUCT ||--o{ PURCHASE : "repone"
    SESSION ||--o{ SALE : "contiene"
    SESSION ||--o{ CASH_MOVEMENT : "registra"
    SESSION ||--o| CLOSURE : "termina en"
    SALE ||--|{ SALE_LINE : "tiene"
    SALE ||--o| ORDER : "genera"
    SALE ||--o{ REFUND : "puede tener"
    CUSTOMER |o--o{ SALE : "compra"
    STAFF |o--o{ SALE : "cobra"
    STAFF ||--o{ SHIFT : "trabaja"
    PRODUCT {
        string id PK
        int cents
        int stock
        string sku UK
        string barcode UK
        boolean archived
    }
    SALE {
        string id PK
        string sessionId FK
        string currency
        int subtotal
        int discount
        int total
        int cash
        int card
        string voidedAt
        string voidReason
    }
    SALE_LINE {
        string productId FK
        int qty
        int cents
        int discount
    }
    SESSION {
        string id PK
        int opening
        string openedAt
    }
    CLOSURE {
        string id PK
        int expected
        int counted
        int salesTotal
    }
    REFUND {
        string id PK
        string saleId FK
        string productId FK
        int amount
        int cash
        string reason
    }
```

Todos los importes son enteros en centavos. En el prototipo, las líneas de venta son un arreglo dentro de la venta, no una tabla; el diagrama las muestra como entidad para compararlas con el modelo relacional.

### 8.2 Producción: modelo relacional objetivo

```mermaid
erDiagram
    APP_USER }o--|| ROLE : "tiene"
    APP_USER ||--o{ REGISTER_SESSION : "abre"
    APP_USER ||--o{ SALE : "cobra"
    APP_USER ||--o{ VOID_EVENT : "autoriza"
    CATEGORY ||--o{ PRODUCT : "agrupa"
    PRODUCT ||--o{ STOCK_MOVEMENT : "registra"
    PRODUCT ||--o{ SALE_LINE : "se vende como"
    REGISTER_SESSION ||--o{ SALE : "contiene"
    SALE ||--|{ SALE_LINE : "tiene"
    SALE ||--|{ PAYMENT_RECORD : "se paga con"
    SALE ||--o| VOID_EVENT : "puede anularse con"
    APP_USER {
        uuid id PK
        string username UK
        string password_hash
        uuid role_id FK
        boolean active
    }
    ROLE {
        uuid id PK
        string name UK
    }
    PRODUCT {
        uuid id PK
        string sku UK
        string name
        bigint price_minor
        string currency
        int on_hand
        boolean archived
        uuid category_id FK
    }
    STOCK_MOVEMENT {
        uuid id PK
        uuid product_id FK
        int delta
        string reason
        timestamptz created_at
        uuid sale_id FK
    }
    REGISTER_SESSION {
        uuid id PK
        uuid opened_by FK
        bigint opening_minor
        bigint counted_minor
        timestamptz opened_at
        timestamptz closed_at
    }
    SALE {
        uuid id PK
        uuid session_id FK
        string idempotency_key UK
        bigint subtotal_minor
        bigint discount_minor
        bigint tax_minor
        bigint total_minor
        string currency
        timestamptz created_at
    }
    SALE_LINE {
        uuid id PK
        uuid sale_id FK
        uuid product_id FK
        int quantity
        bigint unit_price_minor
        string product_name_snapshot
    }
    PAYMENT_RECORD {
        uuid id PK
        uuid sale_id FK
        string method
        bigint amount_minor
    }
    VOID_EVENT {
        uuid id PK
        uuid sale_id FK
        uuid authorized_by FK
        string reason
        timestamptz created_at
    }
```

Las reglas que el esquema impone (y que el prototipo ya cumple por código) están en el [ADR 0003](adr/0003-integridad-de-dinero-y-existencias.md): clave de idempotencia única, `CHECK (on_hand >= 0)`, precio congelado en la línea y ausencia de borrado de ventas.

## 9. Conceptos transversales

| Tema | Prototipo | Producción (objetivo) |
|---|---|---|
| Seguridad | Sin datos reales; sin secretos; el selector de perfil no es una autorización | Sesión `HttpOnly`, CSRF, control de acceso por rol con denegación por defecto, auditoría sin secretos ([ADR 0004](adr/0004-sesion-http-only-y-autorizacion.md)) |
| Accesibilidad | WCAG 2.2 AA objetivo; axe en móvil y escritorio; teclado y movimiento reducido | Igual, además de pruebas con lector de pantalla |
| Internacionalización | Español e inglés; la ruta y el idioma viajan en el fragmento de la URL, sin enviar nada al servidor | Igual |
| Rendimiento | jsPDF y la fuente del PDF se cargan solo al exportar; el catálogo se filtra en el cliente | Paginación en el servidor para historiales largos |
| Observabilidad | No aplica | Registros estructurados, métricas de la API y trazas de errores sin datos personales |
| Sin conexión | Shell en caché; la venta se bloquea si la comprobación del recurso estático falla | Igual: no se confirman ventas sin servidor |

## 10. Calidad

| Escenario | Verificación actual |
|---|---|
| Importes, descuentos, impuesto, cobro mixto, anulaciones y devoluciones prorrateadas | `tests/domain.mjs` |
| Migración de datos locales anteriores sin perder valores | `tests/retail-domain.mjs` |
| El *service worker* guarda solo el shell y no intercepta consultas ni escrituras | `tests/sw.mjs` |
| Recorridos de cobro en siete anchos, Firefox y WebKit, y accesibilidad con axe | `tests/site.mjs` |
| Instalación PWA, sin conexión y carrera entre confirmación y pérdida de red | `tests/pwa.mjs` |
| Movimiento reducido y teclado | `tests/motion.mjs` |
| Pantallas independientes, PDF, CSV y copia de seguridad | `tests/retail-ui.mjs`, `tests/retail-accessibility.mjs` |

Pendiente: lector de pantalla, instalación en teléfono real, impresión y dispositivos físicos. Ver [QA.md](QA.md).

## 11. Riesgos y deuda técnica

| Riesgo | Efecto | Mitigación prevista |
|---|---|---|
| Las reglas existen solo en el cliente | Un cliente manipulado podría enviar totales falsos | Mover el cálculo al servidor ([ADR 0002](adr/0002-api-transaccional-spring-boot-postgresql.md)) |
| `localStorage` no es transaccional | Dos pestañas pueden pisarse; el aviso de revisión es optimista | Sustituir por la API con transacciones |
| El código del dominio está en líneas muy largas | Difícil de revisar | Aplicar un formateador (Prettier) como paso previo a la migración |
| Dos lenguajes en producción (TypeScript y Java) | Más herramientas y más superficie de formación | Contrato OpenAPI y generación de tipos del cliente |

## 12. Glosario

| Término | Significado |
|---|---|
| Centavo | Unidad menor de la moneda; todos los importes son enteros en centavos |
| Sesión de caja | Periodo entre la apertura con fondo inicial y el cierre con efectivo contado |
| Pedido en espera | Carrito guardado para retomarlo; no descuenta existencias |
| Snapshot de precio | Copia del precio y del nombre del producto en la línea de venta |
| Clave de idempotencia | Valor que identifica una solicitud para que repetirla no cree otra venta |
