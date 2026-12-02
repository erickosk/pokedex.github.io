// ============================================================
// ARCHIVO: js/favoritos.js  ->  la estrellita de favoritos
//
// Los favoritos se guardan en TU navegador (localStorage), así que no hace falta cuenta ni servidor.
// Ojo: si cambias de navegador o borras los datos del sitio, se pierden. Esto es nuevo, la versión vieja no tenía favoritos.
// ============================================================
// Devuelve la lista de ids favoritos (['pikachu', 'eevee']). Si no hay nada guardado o el JSON está dañado, devuelve lista vacía.
function leerFavoritos() {
  try { return JSON.parse(localStorage.getItem("pokedex_favs") || "[]"); } catch (e) { return []; }
}
// Responde sí/no: ¿este id está en la lista? (indexOf devuelve -1 cuando no lo encuentra).
function esFavorito(id) { return leerFavoritos().indexOf(id) !== -1; }
// Si ya era favorito lo quita, si no lo era lo agrega (por eso 'alternar'). Luego guarda la lista.
// Devuelve true si AHORA es favorito, para que quien la llame pinte la estrella llena o vacía.
function alternarFavorito(id) {
  var f = leerFavoritos();
  var i = f.indexOf(id);
  if (i === -1) f.push(id); else f.splice(i, 1);
  try { localStorage.setItem("pokedex_favs", JSON.stringify(f)); } catch (e) {}
  return i === -1;   // true si ahora es favorito
}
