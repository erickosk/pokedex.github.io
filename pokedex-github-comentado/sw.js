// ============================================================
// ARCHIVO: sw.js  ->  el SERVICE WORKER (el 'portero' que hace posible la app instalable y el modo sin conexión)
//
// Un service worker es un script que el navegador corre aparte, como intermediario entre tu página e internet.
// Aquí lo usamos para guardar copias de los archivos de la Pokédex y de las respuestas de PokeAPI,
// y así poder abrirla aunque se vaya el internet. En la versión vieja no existía nada de esto.
//
// IMPORTANTE: cada vez que publiques cambios, sube el número de VERSION. Si no, los usuarios seguirán viendo la copia vieja.
// ============================================================
// El nombre de la 'caja' donde se guarda todo. Al cambiarlo, la caja vieja se tira a la basura (ver 'activate' más abajo).
var VERSION = "pokedex-v4";
// Lista de archivos que se descargan de una vez al instalar: las 3 páginas, el CSS, el manifest, todos los scripts y el icono.
// Con eso la app ya abre sin internet (aunque sin imágenes ni datos de la API que no hayas visto antes).
// La prueba automática revisa que todos estos archivos existan de verdad.
var BASICOS = ["./", "index.html", "pokemon.html", "comparar.html", "css/styles.css", "manifest.webmanifest",
  "js/datos.js", "js/regiones.js", "js/idioma.js", "js/favoritos.js", "js/iconos.js", "js/cabecera.js", "js/api.js", "js/tipos.js",
  "js/efectos.js", "js/index.js", "js/detalle.js", "js/comparar.js", "js/musica.js", "icons/icon.svg"];

// Evento 'install' (la primera vez): abro la caja VERSION, guardo todos los BASICOS y con skipWaiting() le digo
// al navegador que active este worker de una vez, sin esperar a que cierres las pestañas.
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(BASICOS); }).then(function () { return self.skipWaiting(); }));
});

// Evento 'activate': limpieza. Borro todas las cajas con nombre distinto al de la VERSION actual (las versiones viejas)
// y con clients.claim() tomo control de las pestañas ya abiertas.
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (claves) {
    return Promise.all(claves.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

// Evento 'fetch': se dispara en CADA petición de la página. La estrategia se llama 'stale-while-revalidate'
// (responde con lo guardado y actualiza en segundo plano): te doy rápido la copia que tengo y, mientras, pido la versión nueva para la próxima vez.
self.addEventListener("fetch", function (e) {
  var req = e.request;
  var url = new URL(req.url);
  // Cosas que NO intercepto: peticiones que no son GET, peticiones de rango (usadas por el audio) y el MP3 (pesa mucho y no se guarda).
  if (req.method !== "GET" || req.headers.has("range") || /\.mp3$/.test(url.pathname)) return;   // la música no se guarda
  // Solo me interesan dos orígenes: los archivos de la propia Pokédex y pokeapi.co. Todo lo demás (fuentes, imágenes de GitHub)
  // lo gestiona el navegador solo, con su propia caché.
  var propio = url.origin === self.location.origin;
  var api = url.hostname === "pokeapi.co";
  if (!propio && !api) return;                                  // fuentes e imágenes: las gestiona el navegador

  // Aquí ocurre la magia: busco la petición en la caja (cache.match). En paralelo pido la versión de internet (fetch);
  // si llega bien, la guardo para la próxima. Si hay copia guardada la devuelvo de inmediato; si no, espero a la red.
  // Si la red falla, el catch devuelve la copia guardada (así funciona sin conexión).
  // ignoreSearch: en navegación a páginas ignoro el '?id=pikachu' para que una sola copia de pokemon.html sirva para todos los Pokémon.
  e.respondWith(caches.open(VERSION).then(function (cache) {
    return cache.match(req, { ignoreSearch: propio && req.mode === "navigate" }).then(function (guardado) {
      var red = fetch(req).then(function (resp) {
        if (resp && resp.ok) cache.put(req, resp.clone());
        return resp;
      }).catch(function () { return guardado; });
      return guardado || red;
    });
  }));
});
