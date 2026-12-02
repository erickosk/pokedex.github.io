// ============================================================
// ARCHIVO: js/cabecera.js  ->  el encabezado que se repite en TODAS las páginas
//
// Idea básica: en vez de copiar y pegar el logo, la barra de tipos y el reproductor
// de música en cada HTML, lo escribimos UNA sola vez aquí y se 'pinta' solo.
//
// Ojo con el orden: este archivo se carga después de datos.js, regiones.js, idioma.js,
// favoritos.js e iconos.js, porque usa cosas de ellos (t(), icono(), idioma, POKEMON...).
//
// Diferencia con la Pokédex vieja: allá solo había 15 tipos y todo el texto estaba fijo;
// aquí hay 18 tipos, dos idiomas, tema oscuro, pantalla de carga y fondo animado.
// ============================================================
// Le pongo la clase 'js' a la etiqueta <html>. El CSS la usa para saber que JavaScript
// SÍ está funcionando (así las tarjetas pueden empezar invisibles y aparecer con animación;
// si no hubiera JavaScript, se quedarían ocultas para siempre).
document.documentElement.classList.add("js");

// Tema claro u oscuro: leo lo que guardaste la última vez en el navegador (localStorage).
// Lo hago aquí, tempranito, para que la página NO parpadee de blanco a negro al cargar.
// El try/catch es por si el navegador bloquea el almacenamiento (modo privado, etc.): no pasa nada, se ignora.
try { if (localStorage.getItem("pokedex_tema") === "oscuro") document.documentElement.setAttribute("data-tema", "oscuro"); } catch (e) {}

// Los 18 tipos en el orden en que salen en la barra de arriba.
// Son 'claves' en español sin acentos (electrico, psiquico...). Las usa el CSS (clase t-fuego, t-agua...),
// el filtro del index y la tabla de debilidades. En la versión vieja eran solo 15: faltaban siniestro, acero y hada.
var menuTipos = ["normal", "fuego", "agua", "planta", "electrico", "hielo", "lucha", "veneno", "tierra",
                 "volador", "psiquico", "bicho", "roca", "fantasma", "dragon", "siniestro", "acero", "hada"];

// Convierte la clave en el texto bonito según el idioma: 'electrico' -> 'Eléctrico' (es) o 'Electric' (en).
// Si por alguna razón no encuentra la traducción, devuelve la clave tal cual para no romperse.
function nombreTipo(clave) {
  return (TIPOS_NOMBRE[idioma] && TIPOS_NOMBRE[idioma][clave]) || clave;
}

// Leo la dirección de la página (lo que va después del '?') para ver si hay una región elegida.
// Si la hay, la conservo en los enlaces de la barra de tipos: así puedes filtrar 'Fuego' dentro de 'Kanto'
// sin que se te borre la región. 'prefijo' y 'union' son solo piezas para armar esos enlaces.
// (paramsPagina se reutiliza en index.js, detalle.js y comparar.js, por eso es global).
var paramsPagina = new URLSearchParams(window.location.search);
var regionPagina = paramsPagina.get("region");
var prefijo = regionPagina ? "?region=" + encodeURIComponent(regionPagina) : "";
var union = regionPagina ? "&" : "?";

// Armo el HTML de la barra: primero el botón 'Todos' y luego un enlace por cada tipo.
// Cada enlace es index.html?tipo=fuego (más la región si hay). Es puro texto que luego se mete con document.write.
var enlaces = '<a class="tipo t-todos" href="index.html' + prefijo + '">' + t("todos") + '</a>';
menuTipos.forEach(function (clave) {
  enlaces += '<a class="tipo t-' + clave + '" href="index.html' + prefijo + union + 'tipo=' + clave + '">' + nombreTipo(clave) + '</a>';
});

// Pantalla de carga (la Poké Ball que gira): solo se muestra la PRIMERA vez que abres la Pokédex en esta pestaña.
// Uso sessionStorage (se borra al cerrar la pestaña) para recordar que ya la viste.
var primeraVez = true;
try { primeraVez = !sessionStorage.getItem("pokedex_visto"); sessionStorage.setItem("pokedex_visto", "1"); } catch (e) {}
var cargador = primeraVez
  ? '<div class="cargador" id="cargador"><div class="bola-carga"></div><p>' + t("cargando_txt") + '</p></div>'
  : '';

// Poké Balls decorativas que suben despacito por el fondo. Cada una es [tamaño, posición horizontal, duración, retraso].
// Los números se pasan al CSS como variables (--t, --d, --r) y la animación 'subir' hace el resto.
var bolas = [[50, 6, 34, 0], [80, 22, 46, -12], [40, 38, 30, -5], [64, 55, 40, -22], [90, 72, 52, -30], [46, 88, 36, -8]];
var fondo = '<div class="fondo-animado" aria-hidden="true">' + bolas.map(function (b) {
  return '<span style="--t:' + b[0] + 'px;left:' + b[1] + '%;--d:' + b[2] + 's;--r:' + b[3] + 's"></span>';
}).join("") + '</div>';

// Aquí se escribe TODO el encabezado en la página, justo donde está el <script> que carga este archivo.
// document.write es una técnica 'vieja escuela', pero es simple y garantiza que el header exista antes que lo demás.
document.write(
  cargador + fondo +
  '<header>' +
    '<div class="fila-logo">' +
      '<div class="lente"></div>' +
      '<div class="punto p1"></div><div class="punto p2"></div><div class="punto p3"></div>' +
      '<h1>Pokédex</h1>' +
    '</div>' +
    '<nav class="menu-tipos" aria-label="Tipos de Pokémon">' + enlaces + '</nav>' +
    // Control de música: botón de play/pausa, un ecualizador animado y el volumen. Lo maneja musica.js.
    // preload="none" = no baja el MP3 hasta que le des play (ahorra datos). Ya no suena sola como en la versión vieja.
    '<div class="musica">' +
      '<button id="btn-musica" title="Música" aria-label="Música">' + icono("play") + '</button>' +
      '<span class="ecualizador" aria-hidden="true"><i></i><i></i><i></i></span>' +
      '<input type="range" id="volumen" min="0" max="1" step="0.05" value="0.4" title="Volumen" aria-label="Volumen">' +
      '<audio id="musica" src="audio/musica-pokemon.mp3" loop preload="none"></audio>' +
    '</div>' +
  '</header>'
);

// ---------- Imágenes ----------
// A diferencia de la Pokédex vieja (que traía 20 PNG en una carpeta images/), aquí NO hay imágenes en el proyecto:
// todas se piden al repositorio oficial PokeAPI/sprites en GitHub, usando el número del Pokémon (1.png, 2.png...).
var URL_OFICIAL = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/";
// Plan B: una Poké Ball dibujada en SVG y metida en un 'data:' (la imagen viaja dentro del texto, no hay que descargar nada).
// Se usa si una imagen no carga (sin internet, por ejemplo).
var ICONO_VACIO = "data:image/svg+xml;utf8," + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="#fff" stroke="#222" stroke-width="6"/>' +
  '<path d="M4 50a46 46 0 0 1 92 0z" fill="#ed1c24" stroke="#222" stroke-width="6"/><circle cx="50" cy="50" r="12" fill="#fff" stroke="#222" stroke-width="6"/></svg>');

// Se llama cuando una imagen falla. Primero apago el onerror (para no entrar en un ciclo infinito si el plan B también falla),
// le pongo la clase 'sin-imagen' (el CSS la vuelve grisecita) y cambio el src por la Poké Ball.
function alFallarImagen(img) {
  img.onerror = null;
  img.classList.add("sin-imagen");
  img.src = ICONO_VACIO;
}

// Fabrica la etiqueta <img> de un Pokémon. Parámetros: p = el Pokémon, tam = tamaño en píxeles,
// archivo = (opcional) otro número de imagen, lo uso para las formas alternativas (Mega, Alola...).
// loading='lazy' = la imagen se baja solo cuando está por aparecer en pantalla (clave con 1025 Pokémon).
function crearImagen(p, tam, archivo) {
  var img = document.createElement("img");
  img.alt = p.nombre;
  img.width = tam;
  img.height = tam;
  img.loading = "lazy";
  img.decoding = "async";
  img.onerror = function () { alFallarImagen(img); };
  img.src = URL_OFICIAL + (archivo || p.n) + ".png";
  return img;
}

// Encuentra un Pokémon por lo que le pases: nombre, id ('pikachu'), número ('25') o '#25'.
// Si es número, lo busco directo en el arreglo (posición = número - 1). Si no, recorro la lista comparando id y nombre.
// Devuelve null si no existe. La usan la ficha (para encontrar el Pokémon del ?id=), el comparador y los enlaces de ejemplo del index.
function buscarPokemon(clave) {
  clave = String(clave).toLowerCase().trim();
  if (/^#?\d+$/.test(clave)) return POKEMON[parseInt(clave.replace("#", ""), 10) - 1] || null;
  for (var i = 0; i < POKEMON.length; i++) {
    if (POKEMON[i].id === clave || POKEMON[i].nombre.toLowerCase() === clave) return POKEMON[i];
  }
  return null;
}
