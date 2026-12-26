# ADR 0004: Sesión con cookie HttpOnly y control de acceso por rol

- **Estado:** propuesta aceptada para la versión de producción; el prototipo solo simula los perfiles.
- **Fecha:** 2026-12-26

## Contexto

El selector de perfil del prototipo cambia la interfaz (administrador, gerente, cajero, preparación) pero no impide nada: cualquiera puede cambiarlo desde la consola del navegador. Esto está declarado en la propia pantalla. Para producción, la identidad y los permisos deben verificarse en el servidor en cada petición.

## Opciones consideradas

| Opción | A favor | En contra |
|---|---|---|
| **A. Sesión de servidor con cookie `HttpOnly` del mismo origen y CSRF** | El navegador nunca expone el identificador de sesión al JavaScript; revocación inmediata; integración directa con Spring Security | Estado en el servidor; exige proxy de mismo origen |
| B. JWT guardado en `localStorage` | Sin estado en el servidor | Cualquier XSS lo roba; la revocación es difícil |
| C. JWT en cookie `HttpOnly` | Sin sesión de servidor | Revocación y rotación más complejas que con sesión |
| D. Proveedor de identidad externo (OIDC) | Inicio de sesión único, MFA | Excesivo para una tienda; el portafolio lo trata en Copper Threshold |

## Decisión

Se elige la **opción A**:

- **Cookie de sesión** con `HttpOnly`, `Secure` y `SameSite=Lax`. La interfaz y la API se sirven desde el mismo origen mediante el proxy inverso, de modo que no hace falta CORS.
- **CSRF:** Spring Security con la configuración para aplicaciones de una sola página (`csrf.spa()`), que usa la cookie `XSRF-TOKEN` y la cabecera `X-XSRF-TOKEN` ([documentación](https://docs.spring.io/spring-security/reference/servlet/exploits/csrf.html)).
- **Contraseñas** con un algoritmo adaptativo mediante `DelegatingPasswordEncoder` (bcrypt o Argon2id), según la [guía de OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html).
- **Denegación por defecto:** toda ruta exige autenticación y un permiso explícito; el control se aplica en el servidor, nunca solo ocultando botones.
- **Límite de intentos** de inicio de sesión y caducidad de la sesión por inactividad (configurables).
- **Auditoría** de inicios de sesión, anulaciones, devoluciones, cambios de precio y de rol: quién, qué, cuándo y desde dónde; nunca contraseñas, tokens ni números de tarjeta.

### Matriz de permisos inicial

| Acción | Administrador | Gerente | Cajero | Preparación |
|---|:---:|:---:|:---:|:---:|
| Cobrar una venta | sí | sí | sí | no |
| Aplicar descuentos de hasta 5 % | sí | sí | sí | no |
| Aplicar descuentos mayores | sí | sí | no | no |
| Anular una venta o registrar una devolución | sí | sí | no | no |
| Cambiar precios y catálogo | sí | sí | no | no |
| Abrir y cerrar caja | sí | sí | sí | no |
| Ver reportes | sí | sí | no | no |
| Gestionar usuarios y roles | sí | no | no | no |
| Avanzar el estado de los pedidos | sí | sí | sí | sí |

Es una propuesta de partida, configurable; el prototipo ofrece descuentos de 5 % y 10 % y los mismos cuatro perfiles.

## Consecuencias

- Hay que servir la interfaz y la API desde el mismo origen (proxy) tanto en producción como en desarrollo (`vite` con proxy a la API).
- Las pruebas de aceptación incluyen casos negativos: un cajero que intenta cambiar un precio recibe 403; un identificador de otra caja no se puede consultar; una petición `POST` sin token CSRF se rechaza.
- Si más adelante se necesita inicio de sesión único, el cambio se limita al módulo `identity` (ver el diseño con OIDC en [Copper Threshold](https://github.com/javacachava/copper-threshold)).
