// ============================================================
// ARCHIVO: js/index.js  ->  el cerebro de la página principal (index.html)
//
// En la versión vieja las 40 tarjetas estaban escritas a mano en el HTML. Ahora este archivo
// LAS DIBUJA TODAS (1025) a partir de la lista POKEMON de datos.js. Además maneja el buscador, los filtros
// por tipo y región, el orden, la vista de lista, los favoritos y las herramientas del panel.
// ============================================================
// Dos Pokémon de ejemplo por cada tipo. Salen en la cajita azul del panel cuando eliges un tipo en la barra.
var ejemplosTipo = {
  normal: ["Tauros", "Snorlax"], fuego: ["Charmander", "Rapidash"], agua: ["Squirtle", "Poliwrath"],
  planta: ["Bulbasaur", "Exeggutor"], electrico: ["Pikachu", "Jolteon"], hielo: ["Articuno", "Lapras"],
  lucha: ["Machop", "Hitmonlee"], veneno: ["Ekans", "Gengar"], tierra: ["Sandshrew", "Rhydon"],
  volador: ["Pidgey", "Zubat"], psiquico: ["Mewtwo", "Alakazam"], bicho: ["Caterpie", "Scyther"],
  roca: ["Geodude", "Onix"], fantasma: ["Gastly", "Haunter"], dragon: ["Dratini", "Dragonite"],
  siniestro: ["Umbreon", "Tyranitar"], acero: ["Steelix", "Metagross"], hada: ["Gardevoir", "Togekiss"]
};

// Agarro los elementos de la página con los que voy a trabajar: el buscador, el contenedor de tarjetas,
// la cajita de info del tipo y el texto del contador.
var caja = document.getElementById("buscar");
var contenedorTarjetas = document.getElementById("tarjetas");
var info = document.getElementById("info-tipo");
var contador = document.getElementById("contador");

// Tipo y región elegidos: vienen en la dirección (index.html?tipo=fuego&region=kanto).
// Si el tipo no es uno de los 18 válidos lo ignoro (null). buscarRegion() devuelve la región o null si no existe.
var tipoElegido = paramsPagina.get("tipo");
if (menuTipos.indexOf(tipoElegido) === -1) tipoElegido = null;
var regionElegida = buscarRegion(paramsPagina.get("region"));

// Pequeñas ayudas para recordar preferencias en el navegador: orden (número/A-Z/Z-A) y vista (tarjetas/lista).
// Todas se guardan con el prefijo 'pokedex_' para no mezclarse con otros sitios.
function leerPref(clave, defecto) { try { return localStorage.getItem("pokedex_" + clave) || defecto; } catch (e) { return defecto; } }
function guardarPref(clave, valor) { try { localStorage.setItem("pokedex_" + clave, valor); } catch (e) {} }
// Estado inicial de la página: el orden y la vista recordados, el segundo tipo del filtro (vacío = ninguno)
// y si el botón 'Solo favoritos' está activo.
var orden = leerPref("orden", "num");
var vista = leerPref("vista", "tarjetas");
var tipo2 = "";
var soloFav = false;

// Texto e icono del botón que cambia entre tarjetas y lista. Muestra lo contrario de lo que estás viendo (a lo que cambiarías).
function etiquetaVista() {
  return vista === "lista" ? icono("grid") + " " + t("v_tarjetas") : icono("list") + " " + t("v_lista");
}

// Convierte un nombre en enlace a su ficha. En la versión vieja esto solo funcionaba para 8 nombres anotados a mano en una lista (paginas);
// ahora cualquier nombre se busca en la lista de 1025 con buscarPokemon() y el enlace se arma solo.
function enlace(nombre) {
  var p = buscarPokemon(nombre);
  return p ? '<a href="pokemon.html?id=' + p.id + '">' + p.nombre + '</a>' : nombre;
}

// ---------- 1. Banner de la región ----------
// Por defecto se muestran todos. Si hay región elegida, me quedo solo con los Pokémon de esa región (filter)
// y creo un banner de colores arriba con su nombre, descripción, generación, rango de la Pokédex, cantidad e iniciales.
var pokemonVisibles = POKEMON;
if (regionElegida) {
  pokemonVisibles = POKEMON.filter(function (p) { return regionDe(p).id === regionElegida.id; });

  var banner = document.createElement("article");
  banner.className = "region-banner";
  banner.style.setProperty("--rc", regionElegida.color);
  banner.innerHTML =
    "<h2>" + regionElegida.nombre + "</h2>" +
    "<p>" + textoRegion(regionElegida) + "</p>" +
    '<div class="datos-region">' +
      '<div class="dato"><small>' + t("generacion") + "</small><b>" + regionElegida.gen + "</b></div>" +
      '<div class="dato"><small>' + t("pokedex_nac") + '</small><b>#' + String(regionElegida.desde).padStart(3, "0") + " – #" + String(regionElegida.hasta).padStart(3, "0") + "</b></div>" +
      '<div class="dato"><small>' + t("pokemon_nuevos") + "</small><b>" + regionElegida.total + "</b></div>" +
      '<div class="dato"><small>' + t("iniciales") + "</small>" + regionElegida.iniciales.map(function (n) {
        var p = buscarPokemon(n);
        return p ? '<a href="pokemon.html?id=' + p.id + '" style="color:#ffe600">' + n + "</a>" : n;
      }).join(" · ") + "</div>" +
    "</div>";
  contenedorTarjetas.appendChild(banner);
}

// ---------- 2. Dibujar las tarjetas ----------
// Uso un 'fragmento' (una bolsita en memoria) para armar todas las tarjetas y meterlas a la página de un solo golpe;
// es mucho más rápido que agregarlas una por una. Cada tarjeta es un enlace (<a>) a su ficha.
// Los atributos data-* guardan información (tipos, id, número, nombre) que luego usan el filtro y el orden.
var fragmento = document.createDocumentFragment();
pokemonVisibles.forEach(function (p) {
  var a = document.createElement("a");
  a.className = "tarjeta " + p.tipos[0];
  a.href = "pokemon.html?id=" + p.id;
  a.dataset.tipos = p.tipos.join(" ");
  a.dataset.id = p.id;
  a.dataset.n = p.n;
  a.dataset.nombre = p.nombre.toLowerCase();

  // La estrellita de favoritos (arriba a la derecha de la tarjeta). Aparece llena si ya es favorito.
  var estrella = document.createElement("span");
  estrella.className = "estrella";
  estrella.setAttribute("role", "button");
  estrella.setAttribute("aria-label", t("fav_add"));
  estrella.title = t("fav_add");
  estrella.innerHTML = icono("star");
  if (esFavorito(p.id)) estrella.classList.add("activa");
  a.appendChild(estrella);

  var h2 = document.createElement("h2");
  h2.textContent = p.nombre;
  var num = document.createElement("p");
  num.textContent = "#" + String(p.n).padStart(3, "0");

  // Armo el resto de la tarjeta: imagen (de 140 px), nombre, número con ceros (#001) y las etiquetas de tipo.
  // padStart(3, '0') rellena con ceros a la izquierda hasta tener 3 dígitos.
  a.appendChild(crearImagen(p, 140));
  a.appendChild(h2);
  a.appendChild(num);
  var fila = document.createElement("div");
  fila.className = "chips";
  p.tipos.forEach(function (tp) {
    var s = document.createElement("span");
    s.className = "tipo t-" + tp;
    s.textContent = nombreTipo(tp);
    fila.appendChild(s);
  });
  a.appendChild(fila);
  fragmento.appendChild(a);
});
// Aquí sí se agregan todas las tarjetas a la página de un solo golpe.
contenedorTarjetas.appendChild(fragmento);

// Mensaje de 'sin resultados' / 'sin favoritos': empieza oculto y mostrarVacio() lo llena y lo muestra cuando haga falta.
var vacio = document.createElement("div");
vacio.className = "vacio";
vacio.hidden = true;
contenedorTarjetas.appendChild(vacio);
function mostrarVacio(titulo, texto) {
  vacio.innerHTML = '<div class="bola"></div><h3>' + titulo + "</h3><p>" + texto + "</p>";
  vacio.hidden = false;
}

// Guardo todas las tarjetas en un arreglo normal para poder ordenarlas y filtrarlas fácil.
var tarjetas = Array.prototype.slice.call(contenedorTarjetas.querySelectorAll(".tarjeta"));

// Favoritos: clic en la estrella SIN abrir la ficha. Como toda la tarjeta es un enlace, tengo que frenar el clic
// (preventDefault y stopPropagation). El 'true' del final hace que este código se ejecute ANTES que el del enlace.
// Si estás viendo 'solo favoritos' y quitas uno, se vuelve a filtrar para que desaparezca de la lista.
contenedorTarjetas.addEventListener("click", function (e) {
  var est = e.target.closest(".estrella");
  if (!est) return;
  e.preventDefault();
  e.stopPropagation();
  var id = est.closest(".tarjeta").dataset.id;
  var ahora = alternarFavorito(id);
  est.classList.toggle("activa", ahora);
  if (soloFav) filtrar();
}, true);

// ---------- 3. Ordenar ----------
// Ordena las tarjetas por nombre (A-Z o Z-A, con localeCompare para respetar acentos) o por número de Pokédex.
// Se reacomodan moviendo los elementos que ya existen; insertBefore(c, vacio) deja el mensaje de 'vacío' siempre al final.
function ordenar() {
  var lista = tarjetas.slice();
  if (orden === "az") lista.sort(function (a, b) { return a.dataset.nombre.localeCompare(b.dataset.nombre); });
  else if (orden === "za") lista.sort(function (a, b) { return b.dataset.nombre.localeCompare(a.dataset.nombre); });
  else lista.sort(function (a, b) { return a.dataset.n - b.dataset.n; });
  lista.forEach(function (c) { contenedorTarjetas.insertBefore(c, vacio); });
}

// ---------- 4. Filtrar ----------
// Devuelve las tarjetas que no están ocultas en este momento.
function visibles() { return tarjetas.filter(function (c) { return c.style.display !== "none"; }); }

// El filtro principal. Una tarjeta se queda visible solo si cumple TODO a la vez (&&):
//   - su texto contiene lo que escribiste en el buscador (nombre, número o tipo),
//   - tiene el tipo elegido en la barra (si hay uno),
//   - tiene el segundo tipo del selector 'También de tipo' (si hay uno),
//   - y es favorito, si 'Solo favoritos' está activo.
// Después actualizo el contador, y si no quedó nada muestro el mensaje adecuado. La versión vieja solo filtraba por texto y un tipo.
function filtrar() {
  var texto = caja.value.toLowerCase().trim();
  var favs = leerFavoritos();
  var cuantos = 0;
  tarjetas.forEach(function (c) {
    var tipos = c.dataset.tipos.split(" ");
    var ok = c.textContent.toLowerCase().includes(texto) &&
             (!tipoElegido || tipos.indexOf(tipoElegido) !== -1) &&
             (!tipo2 || tipos.indexOf(tipo2) !== -1) &&
             (!soloFav || favs.indexOf(c.dataset.id) !== -1);
    c.style.display = ok ? "" : "none";
    if (ok) cuantos++;
  });
  contador.innerHTML = t("mostrando", { a: cuantos, b: POKEMON.length });
  vacio.hidden = true;
  if (cuantos === 0) {
    if (soloFav && !texto) mostrarVacio(t("sin_fav"), t("sin_fav_txt"));
    else mostrarVacio(t("sin_res"), t("sin_res_txt"));
  }
  revelar(visibles());
}

// ---------- 5. Panel derecho: info del tipo ----------
// Si hay un tipo elegido, muestro su etiqueta y sus dos ejemplos en la cajita azul, y resalto su botón en la barra.
// Si no hay, resalto el botón 'Todos'.
if (tipoElegido) {
  var ej = ejemplosTipo[tipoElegido];
  info.innerHTML = '<span class="tipo t-' + tipoElegido + '">' + nombreTipo(tipoElegido) + "</span>" +
                   "<p>" + t("ejemplos") + " " + enlace(ej[0]) + ", " + enlace(ej[1]) + "</p>";
  document.querySelector(".menu-tipos .t-" + tipoElegido).classList.add("activo");
} else {
  document.querySelector(".menu-tipos .t-todos").classList.add("activo");
}

// ---------- 6. Panel derecho: regiones ----------
// Armo los botones de regiones (Todas + las 9). hrefRegion() construye cada enlace conservando el tipo elegido,
// así puedes combinar tipo y región. La región activa se marca y cada botón toma el color de su región (--rc).
var listaRegiones = document.getElementById("lista-regiones");
function hrefRegion(id) {
  var partes = [];
  if (id) partes.push("region=" + id);
  if (tipoElegido) partes.push("tipo=" + tipoElegido);
  return "index.html" + (partes.length ? "?" + partes.join("&") : "");
}
var htmlRegiones = '<a class="reg' + (regionElegida ? "" : " activo") + '" href="' + hrefRegion("") + '">' + t("todas") + "</a>";
REGIONES.forEach(function (r) {
  htmlRegiones += '<a class="reg' + (regionElegida && regionElegida.id === r.id ? " activo" : "") +
                  '" style="--rc:' + r.color + '" href="' + hrefRegion(r.id) + '">' + r.nombre + "</a>";
});
listaRegiones.innerHTML = htmlRegiones;

// ---------- 7. Panel derecho: herramientas ----------
// 'Pokémon del día': tomo el número de días desde 1970 y lo multiplico por 7919 (un número primo) para 'barajar'.
// El resultado, módulo 1025 (el resto de dividir entre 1025), da un Pokémon que es el mismo durante todo el día (según tu zona horaria) y cambia mañana.
var diaN = Math.floor(new Date().setHours(0, 0, 0, 0) / 86400000);
var delDia = POKEMON[(diaN * 7919) % POKEMON.length];
// Las opciones del selector 'También de tipo': 'Cualquiera' y luego los 18 tipos.
var opcionesTipo2 = '<option value="">' + t("cualquiera") + "</option>" + menuTipos.map(function (c) {
  return '<option value="' + c + '">' + nombreTipo(c) + "</option>";
}).join("");

// Dibujo todo el bloque de herramientas: selector de orden, selector de segundo tipo, botón de vista,
// botón de favoritos, Aleatorio, Comparar y el Pokémon del día. Todo con textos traducidos con t().
document.getElementById("herramientas").innerHTML =
  '<label>' + t("orden") + '<select id="sel-orden">' +
    '<option value="num">' + t("ord_num") + '</option><option value="az">' + t("ord_az") + '</option><option value="za">' + t("ord_za") + "</option></select></label>" +
  '<label>' + t("tambien") + '<select id="sel-tipo2">' + opcionesTipo2 + "</select></label>" +
  '<div class="fila-botones">' +
    '<button type="button" id="btn-vista" class="mini">' + etiquetaVista() + "</button>" +
    '<button type="button" id="btn-fav" class="mini">' + icono("star") + " " + t("solo_fav") + "</button>" +
  "</div>" +
  '<div class="fila-botones">' +
    '<a class="mini" href="pokemon.html?id=aleatorio">' + icono("shuffle") + " " + t("aleatorio") + "</a>" +
    '<a class="mini" href="comparar.html">' + icono("compare") + " " + t("comparar") + "</a>" +
  "</div>" +
  '<a class="mini ancho" href="pokemon.html?id=' + delDia.id + '">' + icono("calendar") + " " + t("del_dia") + ": <b>" + delDia.nombre + "</b></a>";

// Conecto los controles. Al cambiar el orden: lo guardo, reordeno y reanimo las tarjetas.
// Al cambiar el segundo tipo: guardo la elección y vuelvo a filtrar.
var selOrden = document.getElementById("sel-orden");
selOrden.value = orden;
selOrden.addEventListener("change", function () { orden = selOrden.value; guardarPref("orden", orden); ordenar(); revelar(visibles()); });
document.getElementById("sel-tipo2").addEventListener("change", function (e) { tipo2 = e.target.value; filtrar(); });

// Cambia entre vista de tarjetas y de lista: solo agrega o quita la clase 'lista' (el CSS hace el cambio de diseño).
function aplicarVista() {
  contenedorTarjetas.classList.toggle("lista", vista === "lista");
  document.getElementById("btn-vista").innerHTML = etiquetaVista();
}
document.getElementById("btn-vista").addEventListener("click", function () {
  vista = vista === "lista" ? "tarjetas" : "lista";
  guardarPref("vista", vista);
  aplicarVista();
});
// Botón 'Solo favoritos': alterna la variable soloFav, se ilumina cuando está activo y vuelve a filtrar.
document.getElementById("btn-fav").addEventListener("click", function (e) {
  soloFav = !soloFav;
  e.currentTarget.classList.toggle("activo", soloFav);
  filtrar();
});

// ---------- 8. Eventos y arranque ----------
// Cada letra que escribes en el buscador dispara el filtro (evento 'input').
caja.addEventListener("input", filtrar);
// Atajos de teclado: '/' enfoca el buscador (como en muchas webs) siempre que no estés escribiendo ya en otro campo,
// y 'Escape' dentro del buscador lo limpia y lo cierra.
document.addEventListener("keydown", function (e) {      // la tecla "/" enfoca el buscador
  if (e.key === "/" && document.activeElement !== caja && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); caja.focus(); }
  if (e.key === "Escape" && document.activeElement === caja) { caja.value = ""; filtrar(); caja.blur(); }
});

// Arranque: aplico la vista guardada, ordeno y filtro por primera vez. Con esto aparece todo en pantalla.
aplicarVista();
ordenar();
filtrar();
