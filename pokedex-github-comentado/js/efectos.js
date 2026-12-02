// ============================================================
// ARCHIVO: js/efectos.js  ->  los 'extras' visuales y de comodidad
//
// Aquí están: la barra de progreso al hacer scroll, el botón flotante de subir (una Poké Ball),
// los botones de modo oscuro e idioma, la pantalla de carga, la transición suave entre páginas
// y la aparición escalonada de las tarjetas. NADA de esto existía en la versión vieja.
// ============================================================
// Todo va envuelto en una función que se ejecuta sola ( (function(){ ... })() ). Es un truco para que las variables
// de adentro (barra, subir, grupo...) no se mezclen con las del resto de archivos.
(function () {
  // ---------- 1. Barra de progreso de lectura ----------
  // Creo un <div> y lo pego al final del body. Su ancho se va ajustando según cuánto has bajado (ver alHacerScroll).
  var barra = document.createElement("div");
  barra.id = "progreso";
  document.body.appendChild(barra);

  // ---------- 2. Botón flotante para volver arriba ----------
  // Es un <button> sin texto: el CSS lo dibuja como Poké Ball. El 'title' y el aria-label son para accesibilidad.
  // Al hacer clic, scrollTo con behavior 'smooth' te sube con animación.
  var subir = document.createElement("button");
  subir.id = "subir";
  subir.title = t("subir");
  subir.setAttribute("aria-label", t("subir"));
  subir.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: "smooth" }); });
  document.body.appendChild(subir);

  // ---------- 3. Botones flotantes: tema (claro/oscuro) e idioma ----------
  // Los dos botones van dentro de un contenedor 'flotantes' que el CSS pega abajo a la izquierda.
  var grupo = document.createElement("div");
  grupo.className = "flotantes";
  var bTema = document.createElement("button");
  bTema.type = "button";
  bTema.title = t("tema");
  bTema.setAttribute("aria-label", t("tema"));
  // Dibuja el icono del botón: si estamos en oscuro muestra un sol (para volver a claro); si no, una luna.
  function pintarTema() { bTema.innerHTML = icono(document.documentElement.getAttribute("data-tema") === "oscuro" ? "sun" : "moon"); }
  // Al hacer clic: leo si ya estaba oscuro y hago lo contrario. El modo oscuro es simplemente un atributo
  // data-tema='oscuro' en <html>; el CSS tiene reglas especiales que se activan con ese atributo.
  // También guardo tu elección en localStorage para recordarla.
  bTema.addEventListener("click", function () {
    var oscuro = document.documentElement.getAttribute("data-tema") === "oscuro";
    if (oscuro) document.documentElement.removeAttribute("data-tema"); else document.documentElement.setAttribute("data-tema", "oscuro");
    try { localStorage.setItem("pokedex_tema", oscuro ? "claro" : "oscuro"); } catch (e) {}
    pintarTema();
  });
  pintarTema();
  var bIdioma = document.createElement("button");
  bIdioma.type = "button";
  // El botón de idioma muestra el idioma al que CAMBIARÍAS: si estás en español dice 'EN', y viceversa.
  bIdioma.textContent = idioma === "es" ? "EN" : "ES";
  bIdioma.title = t("idioma_btn");
  bIdioma.setAttribute("aria-label", t("idioma_btn"));
  bIdioma.addEventListener("click", cambiarIdioma);
  // Meto los dos botones al contenedor y el contenedor a la página.
  grupo.appendChild(bTema);
  grupo.appendChild(bIdioma);
  document.body.appendChild(grupo);

  // Ahora que ya existen todos los elementos, traduzco los textos fijos del HTML (los que tienen data-i18n).
  traducirPagina();

  // ---------- 4. App instalable y modo sin conexión ----------
  // Registro el service worker (sw.js). Solo funciona con http/https, nunca abriendo el archivo directo (file://),
  // por eso se revisa el protocolo. Si falla, el .catch vacío lo ignora: la Pokédex sigue funcionando normal.
  if ("serviceWorker" in navigator && /^https?:$/.test(window.location.protocol)) {
    window.addEventListener("load", function () { navigator.serviceWorker.register("sw.js").catch(function () {}); });
  }

  // ---------- 5. Reaccionar al scroll sin trabarse ----------
  // El evento 'scroll' se dispara cientos de veces por segundo. 'pendiente' evita hacer cálculos repetidos:
  // si ya hay uno agendado, ignora los demás, y lo real se hace en requestAnimationFrame (justo antes del siguiente dibujo).
  var pendiente = false;
  // Calcula qué porcentaje de la página llevas recorrido y se lo da como ancho a la barra.
  // También muestra el botón de subir solo cuando ya bajaste más de 400 píxeles.
  function alHacerScroll() {
    if (pendiente) return;
    pendiente = true;
    requestAnimationFrame(function () {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      barra.style.width = (max > 0 ? (window.scrollY / max) * 100 : 0) + "%";
      subir.classList.toggle("mostrar", window.scrollY > 400);
      pendiente = false;
    });
  }
  // { passive: true } le avisa al navegador que no voy a cancelar el scroll, así puede hacerlo más fluido.
  window.addEventListener("scroll", alHacerScroll, { passive: true });
  alHacerScroll();

  // ---------- 6. Quitar la pantalla de carga ----------
  // Cuando todo terminó de cargar, espero lo que falte para completar 600 ms (que se alcance a ver la Poké Ball),
  // le pongo la clase 'fuera' (se desvanece) y 500 ms después la borro del todo.
  // Si el cargador no existe (no es la primera vez), no hace nada.
  var inicio = Date.now();
  window.addEventListener("load", function () {
    var c = document.getElementById("cargador");
    if (!c) return;
    setTimeout(function () {
      c.classList.add("fuera");
      setTimeout(function () { c.remove(); }, 500);
    }, Math.max(0, 600 - (Date.now() - inicio)));
  });

  // ---------- 7. Transición suave al cambiar de página ----------
  // Intercepto los clics en enlaces. Si es un enlace normal hacia otra página de ESTA Pokédex, detengo el salto inmediato,
  // le pongo al body la clase 'saliendo' (el CSS lo desvanece en 0.22 s) y 200 ms después navego.
  // Los 'return' del principio son excepciones: clic derecho, Ctrl/Cmd+clic (abrir en pestaña nueva), enlaces externos,
  // o enlaces a la misma página: en todos esos casos dejo que el navegador haga lo suyo.
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a");
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (a.target === "_blank" || a.origin !== window.location.origin) return;
    if (a.pathname === window.location.pathname && a.search === window.location.search) return;
    e.preventDefault();
    document.body.classList.add("saliendo");
    setTimeout(function () { window.location.href = a.href; }, 200);
  });
  // Si vuelves con el botón 'atrás', el navegador puede traer la página congelada ya desvanecida.
  // Con este evento le quito la clase 'saliendo' para que se vea normal.
  window.addEventListener("pageshow", function () { document.body.classList.remove("saliendo"); });
})();

// ---------- Aparición escalonada de las tarjetas ----------
// Hace que las tarjetas aparezcan una por una cuando entran en pantalla. La usa index.js después de cada filtro.
// IntersectionObserver es una herramienta del navegador que avisa 'oye, este elemento ya se ve'.
// Si el navegador es muy viejo y no lo tiene, simplemente muestro todas de golpe.
function revelar(elementos) {
  if (!("IntersectionObserver" in window)) {
    elementos.forEach(function (el) { el.classList.add("visible"); });
    return;
  }
  // 'cola' cuenta cuántas tarjetas aparecieron casi al mismo tiempo para darles un retraso distinto (0, 55, 110 ms...)
  // y que entren como en ola. El '% 8' reinicia el conteo cada 8 tarjetas (el retraso máximo es 7 x 55 = 385 ms).
  var cola = 0;
  var obs = new IntersectionObserver(function (entradas) {
    entradas.forEach(function (en) {
      if (!en.isIntersecting) return;
      en.target.style.setProperty("--d", (cola++ % 8) * 55 + "ms");   // escalonado por filas
      en.target.classList.add("visible");
      obs.unobserve(en.target);
      setTimeout(function () { cola = 0; }, 120);
    });
  }, { rootMargin: "0px 0px -40px 0px", threshold: 0.05 });
  // Arranca: a cada tarjeta le quito 'visible' (queda invisible por el CSS) y le pido al observador que la vigile.
  elementos.forEach(function (el) { el.classList.remove("visible"); obs.observe(el); });
}
