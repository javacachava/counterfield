# Counterfield — sistema visual de revisión

Actualización del 2 de diciembre de 2026: la app React/Vite utiliza fotografías de referencia acreditadas en `PHOTO-CREDITS.md`; las ilustraciones mencionadas más abajo se conservan como historial. La interfaz de caja usa respuestas breves a las acciones, un pedido fijo en escritorio y un resumen flotante en móvil. Respeta la preferencia de movimiento reducido y no reproduce movimiento infinito. El escáner es una simulación manual, sin cámara ni hardware.

Identidad propuesta de mostrador y ticket; se conserva `logo.svg` original. `assets/isotipo.svg` y `assets/favicon.svg` repiten la marca geométrica fuente; `assets/logo-dark.svg` y `assets/logo-light.svg` son variantes monocromáticas derivadas, con fondo transparente, para superficies claras y oscuras respectivamente. No son marcas registradas ni definitivas. Las seis ilustraciones de producto proceden del propio prototipo previo, extraídas a SVG individuales.

| Función | Color |
|---|---|
| Marca, acciones principales | `#653C22` |
| Superficie suave | `#E9D9C4` |
| Acento | `#D98A45` |
| Fondo | `#FAF8F4` |
| Texto | `#292522` |

Se conserva `tokens.json` como propuesta original; la hoja local usa además tonos secundarios para bordes, estado e interacción. DM Sans para texto e IBM Plex Mono para metadatos; archivos locales y licencias OFL en `assets/`. Los controles mantienen objetivos táctiles amplios y foco visible. Los botones de categoría indican su estado con `aria-pressed`; los cuadros de diálogo utilizan controles nativos, etiquetas y Escape. La interfaz evita movimiento innecesario y respeta `prefers-reduced-motion`.

La composición pone el catálogo y pedido uno junto a otro en escritorio; en móvil el carrito se coloca bajo el catálogo y la navegación tiene desplazamiento horizontal propio. Estilos de impresión aíslan el comprobante de demostración.

Referencias realmente consultadas para patrones de catálogo y cobro: [Square POS](https://squareup.com/help/us/en/article/8334-set-up-item-grid), [Shopify POS](https://help.shopify.com/en/manual/sell-in-person/shopify-pos/customize-pos/smart-grid-management/edit) y [Toast](https://support.toasttab.com/en/article/Quick-Edit-Mode-1492794309057). La aplicación es una composición original; no incluye código ni imágenes propietarios de esas referencias.

## Revisión visual · 1 diciembre 2026

La interfaz incorpora un mostrador de café oscuro, superficies crema y salvia tenue, degradados discretos y seis ilustraciones vectoriales originales de los productos ficticios. La marca existente se conserva; los iconos de navegación son de Lucide y su licencia está en `assets/icons/LICENSE`. La cuadrícula, el carrito visible y el pago simulado conservan sus recorridos y etiquetas. Se consultaron [Square: cuadrícula y carrito visible](https://squareup.com/au/en/release-notes/release-notes-september-10th) y [Shopify: cuadrícula táctil](https://help.shopify.com/en/manual/sell-in-person/getting-started/smart-grid); se aplican patrones generales sin copiar recursos.

El cierre de muestra compara monto esperado y contado y conserva un historial de sesiones ficticias. Se consultó la [guía de seguimiento de efectivo de Shopify](https://help.shopify.com/en/manual/sell-in-person/shopify-pos/cash-register-management/cash-tracking-reports-by-location) para la estructura de conciliación; la interfaz y los datos son propios y locales.
