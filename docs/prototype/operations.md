# Operación local

Node 24, `npm ci`, `npm run dev`. El servicio de desarrollo escucha solo en loopback y no requiere variables secretas. `npm run build` produce `dist/`; `npm run preview` sirve esa compilación en 4327. `npm test` espera un servidor activo (por defecto 4326), y `COUNTER_ORIGIN` selecciona el origen de prueba. Para un entorno de Playwright se deben instalar sus navegadores y dependencias; el wrapper local de WebKit no es parte del proyecto.

El botón «Reiniciar demo» elimina los datos de ejemplo de este origen. El navegador también puede borrar su almacenamiento y caché. Los datos no tienen copia ni privacidad garantizada. La conectividad se comprueba únicamente contra un archivo estático no cacheado; no implica que un sistema externo esté disponible. El service worker solo funciona en contextos seguros, como localhost o HTTPS. No se ha desplegado el proyecto ni configurado ningún servicio de producción.
