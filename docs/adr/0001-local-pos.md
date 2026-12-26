# ADR 0001: una demo local explícita

Estado: aceptada para revisión de frontend.

La propuesta exige probar caja, inventario y contingencia sin atribuir capacidades comerciales inexistentes. Se usa estado local validado, una caché solo para archivos públicos y datos ficticios; la pérdida de red conserva el pedido pero bloquea la confirmación simulada. El aviso de perfil deja claro que no hay autorización. No se implementan cobros, cuentas, caja compartida ni ventas offline reales. Un producto real requeriría diseño separado de autenticación, transacciones, conflictos, seguridad, privacidad y operaciones.

La selección de productos con cuadrícula y la claridad de la caja se investigaron en la documentación de [Square](https://squareup.com/help/us/en/article/8334-set-up-item-grid). Se consultaron también [Vite](https://vite.dev/guide/) y [MDN sobre service workers](https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API). Se aplicaron principios generales, sin copiar diseños, código ni recursos de terceros.
