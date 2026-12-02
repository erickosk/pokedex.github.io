// ============================================================
// ARCHIVO: js/musica.js  ->  el reproductor de música de fondo
//
// Cambio grande contra la versión vieja: antes la música intentaba sonar sola apenas abrías la página.
// Ahora EMPIEZA APAGADA y solo suena si tú le das play. Si la prendes, sigue sonando (desde el mismo segundo)
// cuando cambias de página; si la pausas, se queda en pausa en todas; y al cerrar la pestaña se olvida todo.
// ============================================================
// ---------- 1. Agarro los elementos que dibujó cabecera.js ----------
// El <audio>, el botón de play/pausa, la barra de volumen y la cajita que los contiene.
var audio = document.getElementById("musica");
var boton = document.getElementById("btn-musica");
var volumen = document.getElementById("volumen");
var cajaMusica = document.querySelector(".musica");

// ---------- 2. El problema de cambiar de página ----------
// Cada página nueva es un archivo HTML distinto, así que la canción 'se reinicia' al navegar.
// Para disimularlo guardo dos cosas: si la persona quería música ('quiere') y en qué segundo iba ('tiempoBase').
// Se guarda con sessionStorage, o sea, solo vale mientras no cierres la pestaña.
var quiere = false;        // true = la persona activó la música y no la ha pausado
var tiempoBase = 0;        // segundo guardado de la canción (mientras no está cargada)

// Guarda el estado: si la música está activa, el segundo actual y la hora (para calcular cuánto tardó la página en cargar).
// readyState >= 1 significa que el audio ya cargó sus datos básicos; si no, uso el segundo que ya tenía guardado.
// El window.name es un respaldo por si sessionStorage está bloqueado: esa propiedad sobrevive al cambio de página.
function guardar() {
  var tiempo = audio.readyState >= 1 ? audio.currentTime : tiempoBase;
  var texto = JSON.stringify({ quiere: quiere, tiempo: tiempo, hora: Date.now() });
  try { sessionStorage.setItem("pokedex_musica", texto); } catch (e) {}
  window.name = "pokedex_musica:" + texto;   // respaldo si sessionStorage no está disponible
}

// Lee lo guardado: primero intenta con sessionStorage y, si no hay, con el respaldo window.name. Si no hay nada, devuelve null.
// (window.name.slice(15) corta el prefijo 'pokedex_musica:' que mide 15 caracteres).
function leer() {
  try {
    var g = sessionStorage.getItem("pokedex_musica");
    if (g) return JSON.parse(g);
  } catch (e) {}
  if (window.name.indexOf("pokedex_musica:") === 0) {
    try { return JSON.parse(window.name.slice(15)); } catch (e) {}
  }
  return null;
}

// ---------- 3. Volumen ----------
// El volumen sí se recuerda para siempre (localStorage), pero ojo: solo ajusta el nivel, nunca enciende la música.
// Si no hay valor guardado (isNaN), uso 0.4 (40%).
var vol = 0.4;
try { vol = parseFloat(localStorage.getItem("pokedex_volumen")); } catch (e) {}
if (isNaN(vol)) vol = 0.4;
audio.volume = vol;
volumen.value = vol;

// ---------- 4. Colocar la canción en el segundo correcto ----------
// No se puede mover el audio hasta que sepa su duración. Si ya la sabe, muevo de una vez;
// si no, espero al evento 'loadedmetadata' (una sola vez). El '%' evita pasarse del final de la canción.
function irAlSegundo(seg) {
  function colocar() { if (audio.duration) audio.currentTime = seg % audio.duration; }
  if (audio.readyState >= 1) colocar();
  else audio.addEventListener("loadedmetadata", colocar, { once: true });
}

// ---------- 5. Dibujar el botón ----------
// Muestra pausa si está sonando y play si no. La clase 'sonando' es la que enciende el ecualizador animado del CSS.
function dibujarBoton() {
  boton.innerHTML = icono(audio.paused ? "play" : "pause");
  cajaMusica.classList.toggle("sonando", !audio.paused);
}

// ---------- 6. Recuperar el estado al abrir la página ----------
// Solo reanudo si en esta visita la persona ACTIVÓ la música. Le sumo unos segundos extra (máximo 2)
// que compensan lo que tardó en cargar la página, para que el corte se note menos.
var guardado = leer();
if (guardado) {
  tiempoBase = guardado.tiempo || 0;
  if (guardado.quiere === true) {
    quiere = true;
    var extra = Math.min(2, (Date.now() - guardado.hora) / 1000);   // lo que tardó en cargar la página
    irAlSegundo(tiempoBase + extra);
    var intento = audio.play();
    if (intento && intento.catch) {
      // Los navegadores a veces bloquean el audio automático. Si pasa, NO se fuerza: queda en pausa
      // hasta que pulses el botón (a diferencia de la versión vieja, que se quedaba esperando cualquier clic).
      intento.catch(function () { quiere = false; dibujarBoton(); guardar(); });
    }
  }
}

// ---------- 7. Botón de reproducir / pausa ----------
// Si estaba en pausa: marco que sí quiero música, acomodo el segundo si hace falta y llamo a play().
// Si estaba sonando: la pauso. En ambos casos guardo el estado para la siguiente página.
boton.addEventListener("click", function () {
  if (audio.paused) {
    quiere = true;
    if (audio.readyState < 1 && tiempoBase) irAlSegundo(tiempoBase);
    audio.play().catch(function () { quiere = false; dibujarBoton(); });
  } else {
    quiere = false;
    audio.pause();
  }
  guardar();
});
audio.addEventListener("play", dibujarBoton);
audio.addEventListener("pause", dibujarBoton);
dibujarBoton();

// ---------- 8. Control de volumen ----------
// Cada vez que mueves la barra, actualizo el volumen del audio y lo guardo para la próxima visita.
volumen.addEventListener("input", function () {
  audio.volume = volumen.value;
  try { localStorage.setItem("pokedex_volumen", volumen.value); } catch (e) {}
});

// ---------- 9. Guardar el avance ----------
// Cada medio segundo guardo en qué segundo va (solo si la música está activa) y también justo al salir de la página (pagehide).
setInterval(function () { if (quiere) guardar(); }, 500);
window.addEventListener("pagehide", guardar);
