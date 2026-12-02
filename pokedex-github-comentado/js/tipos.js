// ============================================================
// ARCHIVO: js/tipos.js  ->  la tabla de debilidades (¡funciona sin internet!)
//
// Aquí vive la matemática de los tipos: qué le gana a qué. Con eso calculamos las debilidades,
// resistencias e inmunidades de cualquier Pokémon, incluso con doble tipo. Es de lo poquito de la ficha que no depende de PokeAPI.
// ============================================================
// Para cada tipo ATACANTE tengo 3 listas: contra quién pega x2 (super efectivo), x05 (poco efectivo) y x0 (no le hace nada).
// Lo que no aparece en ninguna lista es daño normal (x1). Ejemplo: 'agua' pega x2 a fuego, tierra y roca.
var EFECTIVIDAD = {
  normal:    { x2: [], x05: ["roca", "acero"], x0: ["fantasma"] },
  fuego:     { x2: ["planta", "hielo", "bicho", "acero"], x05: ["fuego", "agua", "roca", "dragon"], x0: [] },
  agua:      { x2: ["fuego", "tierra", "roca"], x05: ["agua", "planta", "dragon"], x0: [] },
  planta:    { x2: ["agua", "tierra", "roca"], x05: ["fuego", "planta", "veneno", "volador", "bicho", "dragon", "acero"], x0: [] },
  electrico: { x2: ["agua", "volador"], x05: ["electrico", "planta", "dragon"], x0: ["tierra"] },
  hielo:     { x2: ["planta", "tierra", "volador", "dragon"], x05: ["fuego", "agua", "hielo", "acero"], x0: [] },
  lucha:     { x2: ["normal", "hielo", "roca", "siniestro", "acero"], x05: ["veneno", "volador", "psiquico", "bicho", "hada"], x0: ["fantasma"] },
  veneno:    { x2: ["planta", "hada"], x05: ["veneno", "tierra", "roca", "fantasma"], x0: ["acero"] },
  tierra:    { x2: ["fuego", "electrico", "veneno", "roca", "acero"], x05: ["planta", "bicho"], x0: ["volador"] },
  volador:   { x2: ["planta", "lucha", "bicho"], x05: ["electrico", "roca", "acero"], x0: [] },
  psiquico:  { x2: ["lucha", "veneno"], x05: ["psiquico", "acero"], x0: ["siniestro"] },
  bicho:     { x2: ["planta", "psiquico", "siniestro"], x05: ["fuego", "lucha", "veneno", "volador", "fantasma", "acero", "hada"], x0: [] },
  roca:      { x2: ["fuego", "hielo", "volador", "bicho"], x05: ["lucha", "tierra", "acero"], x0: [] },
  fantasma:  { x2: ["psiquico", "fantasma"], x05: ["siniestro"], x0: ["normal"] },
  dragon:    { x2: ["dragon"], x05: ["acero"], x0: ["hada"] },
  siniestro: { x2: ["psiquico", "fantasma"], x05: ["lucha", "siniestro", "hada"], x0: [] },
  acero:     { x2: ["hielo", "roca", "hada"], x05: ["fuego", "agua", "electrico", "acero"], x0: [] },
  hada:      { x2: ["lucha", "dragon", "siniestro"], x05: ["fuego", "veneno", "acero"], x0: [] }
};

// Calcula cuánto daño le hace UN tipo atacante a un Pokémon que puede tener uno o dos tipos.
// Parto de 1 y voy multiplicando por cada tipo del defensor: x0 anula todo, x2 duplica, x0.5 reduce a la mitad.
// Por eso un Pokémon de dos tipos puede salir x4 (2 por 2) o x0.25 (0.5 por 0.5).
function multiplicador(atacante, tiposDefensa) {
  var m = 1;
  tiposDefensa.forEach(function (d) {
    var e = EFECTIVIDAD[atacante];
    if (e.x0.indexOf(d) !== -1) m *= 0;
    else if (e.x2.indexOf(d) !== -1) m *= 2;
    else if (e.x05.indexOf(d) !== -1) m *= 0.5;
  });
  return m;
}

// Prueba los 18 atacantes contra el Pokémon y los acomoda en cubetas según el resultado: x4, x2, x0.5, x0.25 y x0.
// Los de daño normal (x1) no entran a ninguna cubeta, y está bien. detalle.js usa este resultado para pintar la sección de debilidades.
function efectividadContra(tiposDefensa) {
  var grupos = { "4": [], "2": [], "0.5": [], "0.25": [], "0": [] };
  Object.keys(EFECTIVIDAD).forEach(function (a) {
    var m = multiplicador(a, tiposDefensa);
    if (grupos[String(m)]) grupos[String(m)].push(a);
  });
  return grupos;
}
