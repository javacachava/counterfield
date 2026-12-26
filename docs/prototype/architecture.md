# Arquitectura

```mermaid
flowchart LR
  UI[React: caja, pedidos, gestión y reportes] --> D[Dominio validado en TypeScript]
  D --> L[Estado local de ejemplo]
  Q[Quiosco de demo] --> L
  K[Preparación] --> L
  C2[Pantalla de cliente] --> L
  UI --> P[Comprobación de ping estático]
  S[Service worker] --> C[Caché de recursos públicos]
  S --> UI
```

Vite compila el frontend y un service worker con un manifiesto de recursos públicos generado en build. El service worker utiliza red primero con respaldo en caché y no intercepta peticiones con parámetros, escrituras, `/api`, orígenes externos ni la comprobación `ping.txt`. La actualización espera una acción explícita. La caché no guarda el estado de caja.

En el respaldo de caché se ignora `Vary` únicamente para los recursos públicos incluidos en ese manifiesto y del mismo origen; esto permite recuperar módulos cargados a demanda y la fuente del PDF sin conexión cuando el servidor añade `Vary: Origin`. No se almacenan ni interceptan datos de ventas o peticiones con parámetros.

El dominio utiliza centavos enteros y valida con Zod tanto el estado como sus referencias. Cada venta conserva precios, costes conocidos, descuentos, impuesto y pago simulado; genera un pedido y descuenta existencias e ingredientes en un único estado candidato. Las devoluciones prorratean centavos y efectivo, restauran existencias y puntos y se imputan al turno donde se hacen; un cierre anterior conserva su fotografía original. El estado anterior se lee con campos predeterminados, sin inventar datos históricos.

Un aviso de revisión optimista detecta cambios observados desde otra pestaña; caja y pedidos se actualizan si no tienen diálogo ni operación pendiente. Una edición o diálogo potencialmente obsoleto se bloquea. La comparación y escritura en localStorage no es atómica y no garantiza concurrencia: no es un backend transaccional. Si el almacenamiento está bloqueado, se informa que los cambios viven solo en memoria. Si los datos son incompatibles no se sobreescriben automáticamente. Los pedidos en espera no reservan stock; al recuperarlos se comprueban las existencias de nuevo.

La pantalla del cliente observa el estado local. La de preparación puede avanzar pedidos ficticios; el quiosco guarda una solicitud en espera sin cobrar. PDF y CSV se generan en el navegador; el PDF usa jsPDF y una fuente local con licencia, sin enviar datos a servicios externos. La utilidad se indica como estimada y no se muestra cuando faltan costes.

Las rutas de pantalla e idioma se expresan en el fragmento de URL, sin enviar información privada al servidor. El estado, perfil y datos son ejemplos locales: no hay servidor de transacciones, identidad protegida ni sincronización.
