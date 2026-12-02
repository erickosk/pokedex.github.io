// ============================================================
// ARCHIVO: js/comparar.js  ->  el comparador de dos Pokémon (comparar.html)
//
// Ejemplo: comparar.html?a=pikachu&b=raichu muestra los dos lado a lado, con sus tipos y sus 6 estadísticas base
// en barras. Gana (verde) el que tenga más en cada estadística. Es una función 100% nueva.
// Las estadísticas se piden a PokeAPI, así que necesita internet.
// ============================================================
// Agarro los dos cuadros de texto, la línea de mensajes y el espacio donde irá el resultado.
var inA = document.getElementById("comp-a");
var inB = document.getElementById("comp-b");
var msg = document.getElementById("comp-msg");
var res = document.getElementById("comp-res");

// Autocompletar: lleno una lista (datalist) con los 1025 nombres. El navegador la usa para sugerir mientras escribes.
// El replace de las comillas evita que un nombre con comillas rompa el HTML.
document.getElementById("lista-pokemon").innerHTML = POKEMON.map(function (p) {
  return '<option value="' + p.nombre.replace(/"/g, "&quot;") + '">#' + p.n + "</option>";
}).join("");

// Arma la 'tarjetita' de un Pokémon del comparador: imagen de 160 px, nombre con número y sus etiquetas de tipo.
// Le quito el loading='lazy' porque el comparador siempre está a la vista.
function tarjetaComp(p, api) {
  var d = document.createElement("div");
  d.className = "comp-poke " + p.tipos[0];
  var im = crearImagen(p, 160);
  im.removeAttribute("loading");
  d.appendChild(im);
  var h = document.createElement("h3");
  h.textContent = p.nombre + " " + numero(p.n);
  d.appendChild(h);
  var tp = document.createElement("div");
  tp.innerHTML = p.tipos.map(chipTipo).join(" ");
  d.appendChild(tp);
  return d;
}
// Dos mini ayudas: numero(25) -> '#025' y chipTipo('fuego') -> la etiqueta de color del tipo.
function numero(n) { return "#" + String(n).padStart(3, "0"); }
function chipTipo(tp) { return '<span class="tipo t-' + tp + '">' + nombreTipo(tp) + "</span>"; }

// La función principal. Pasos:
//   1) busco los dos Pokémon por lo que escribiste;
//   2) si falta uno o hay un nombre inválido, muestro el mensaje y me detengo (los 'return');
//   3) actualizo la dirección con history.replaceState para que puedas copiar el enlace de esa comparación;
//   4) pido a PokeAPI los datos de los dos AL MISMO TIEMPO (Promise.all) y espero a que lleguen.
function comparar() {
  var a = buscarPokemon(inA.value), b = buscarPokemon(inB.value);
  res.innerHTML = "";
  if (!inA.value && !inB.value) { msg.textContent = t("comp_vacio"); return; }
  if (!a) { msg.textContent = t("comp_noenc", { x: inA.value }); return; }
  if (!b) { msg.textContent = t("comp_noenc", { x: inB.value }); return; }
  msg.textContent = t("cargando");
  history.replaceState(null, "", "?a=" + a.id + "&b=" + b.id);
  // Cuando llegan: saco las 6 estadísticas de cada uno (statsAPI, de api.js) y sumo el total con reduce.
  Promise.all([pedirAPI("pokemon/" + a.n), pedirAPI("pokemon/" + b.n)]).then(function (r) {
    msg.textContent = "";
    var sa = statsAPI(r[0]), sb = statsAPI(r[1]);
    var ta = sa.reduce(function (s, x) { return s + x.valor; }, 0), tb = sb.reduce(function (s, x) { return s + x.valor; }, 0);
    res.appendChild(tarjetaComp(a));
    var centro = document.createElement("div");
    centro.className = "comp-centro";
    var html = "";
    // Cada fila de la tabla: valor izquierdo, barra, nombre de la estadística, barra, valor derecho.
    // 'gana' se le pone al valor más alto, 'pierde' al más bajo y nada si empatan.
    // Las barras miden valor/2.55, porque 255 es el máximo posible de una estadística (así 255 = 100% del ancho).
    function fila(nombre, va, vb) {
      var ca = va > vb ? "gana" : va < vb ? "pierde" : "", cb = vb > va ? "gana" : vb < va ? "pierde" : "";
      return '<div class="comp-fila"><b class="' + ca + '">' + va + '</b><div class="comp-barra izq"><i class="' + ca + '" data-w="' + Math.min(100, va / 2.55) + '"></i></div>' +
             '<span>' + nombre + '</span><div class="comp-barra"><i class="' + cb + '" data-w="' + Math.min(100, vb / 2.55) + '"></i></div><b class="' + cb + '">' + vb + "</b></div>";
    }
    // Pinto las 6 filas (PS, Ataque, Defensa...) y al final la de Total. Después pongo en medio las barras y a los lados las tarjetas.
    sa.forEach(function (s, i) { html += fila(t(s.clave), s.valor, sb[i].valor); });
    html += fila(t("total"), ta, tb);
    centro.innerHTML = html;
    res.appendChild(centro);
    res.appendChild(tarjetaComp(b));
    // Las barras empiezan con ancho 0 y 60 ms después les pongo su ancho real: esa pausa es la que permite que el CSS
    // haga la animación de 'crecer' (transition). Si falla la red, el catch muestra el mensaje de error.
    setTimeout(function () { centro.querySelectorAll("i").forEach(function (i) { i.style.width = i.getAttribute("data-w") + "%"; }); }, 60);
  }).catch(function () { msg.textContent = t("error_api"); });
}

// Botones y teclado: 'Comparar' ejecuta la comparación; 'Intercambiar' cambia los dos Pokémon de lugar;
// y Enter en cualquiera de los dos cuadros también compara.
document.getElementById("comp-ir").addEventListener("click", comparar);
document.getElementById("comp-swap").addEventListener("click", function () { var x = inA.value; inA.value = inB.value; inB.value = x; comparar(); });
[inA, inB].forEach(function (i) { i.addEventListener("keydown", function (e) { if (e.key === "Enter") comparar(); }); });

// Al abrir la página: si la dirección ya trae a y b (por ejemplo, un enlace compartido), relleno los cuadros
// con esos Pokémon y comparo de una vez. Si no trae nada, comparar() solo muestra el mensaje 'Elige dos Pokémon'.
var qa = paramsPagina.get("a"), qb = paramsPagina.get("b");
if (qa) { var pa = buscarPokemon(qa); if (pa) inA.value = pa.nombre; }
if (qb) { var pb = buscarPokemon(qb); if (pb) inB.value = pb.nombre; }
comparar();
