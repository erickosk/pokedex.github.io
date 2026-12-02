# ============================================================
# ARCHIVO: iniciar.py  ->  el 'botón de encendido' para usar la Pokédex en tu compu
#
# Levanta un mini servidor web con lo que ya trae Python (no instalas nada). ¿Por qué hace falta? Porque el service worker
# (modo sin conexión / app instalable) NO funciona si abres index.html con doble clic: necesita http://localhost.
# Ejecútalo con:  python iniciar.py
# ============================================================
"""
Inicia la Pokédex en tu computadora con Python.

Uso (desde la carpeta del proyecto):
    python iniciar.py

Abre el navegador en http://localhost:8000 (o el primer puerto libre que encuentre).
Para detenerlo, pulsa Ctrl+C en la terminal. Necesitas internet para ver las imágenes y los datos de cada Pokémon.
"""
# Todas estas librerías vienen incluidas con Python: servidor http, sockets, hilos y el navegador.
import functools
import http.server
import os
import socketserver
import threading
import webbrowser

# RAIZ = la carpeta donde está este archivo. El servidor va a mostrar lo que haya ahí dentro.
RAIZ = os.path.dirname(os.path.abspath(__file__))

# Mi propio 'manejador' de peticiones, que es el SimpleHTTPRequestHandler normal con tres ajustes:
class Manejador(http.server.SimpleHTTPRequestHandler):
    # Ajuste 1: le enseño tipos de archivo que algunos sistemas no conocen (.webmanifest, .js, .svg),
    # para que el navegador los reciba con el tipo correcto y no se queje.
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map,
                      ".webmanifest": "application/manifest+json", ".js": "text/javascript", ".svg": "image/svg+xml"}

    # Ajuste 2: le pido al navegador que NO guarde copias (no-cache). Así, mientras programas, siempre ves tu última versión.
    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")   # mientras desarrollas, siempre ves la última versión
        super().end_headers()

    # Ajuste 3: lo vuelvo callado. Normalmente imprime una línea por cada archivo que se pide y llenaría la terminal.
    def log_message(self, formato, *args):
        pass                                              # sin ruido en la terminal

# La función principal: busca un puerto libre, abre el navegador y se queda atendiendo.
def main():
    # partial 'congela' el parámetro directory=RAIZ en el manejador. allow_reuse_address evita el error de 'puerto ocupado'
    # si cierras y vuelves a abrir el servidor muy rápido.
    manejador = functools.partial(Manejador, directory=RAIZ)
    socketserver.ThreadingTCPServer.allow_reuse_address = True
    # Pruebo los puertos del 8000 al 8010 hasta encontrar uno libre. Escucho solo en 127.0.0.1 (solo tu compu, nadie más de la red).
    for puerto in range(8000, 8011):
        # Intento abrir el servidor en este puerto; si sale bien, 'break' sale del ciclo.
        try:
            servidor = socketserver.ThreadingTCPServer(("127.0.0.1", puerto), manejador)
            break
        # Si el puerto está ocupado (OSError), 'continue' pasa al siguiente.
        except OSError:
            continue
    # Este else pertenece al FOR (no al try): se ejecuta solo si el ciclo terminó sin hacer break, o sea, si no hubo ningún puerto libre.
    else:
        raise SystemExit("No se encontró un puerto libre entre 8000 y 8010.")

    # Armo la dirección, aviso en la terminal y abro el navegador 0.6 segundos después (para dar tiempo a que el servidor arranque).
    # Timer corre en otro hilo, así no frena el servidor.
    url = "http://localhost:{}/index.html".format(puerto)
    print("Pokédex lista en " + url)
    print("Pulsa Ctrl+C para detenerla.")
    threading.Timer(0.6, lambda: webbrowser.open(url)).start()
    # Atiendo peticiones para siempre. Ctrl+C lanza KeyboardInterrupt, que capturo para despedirme con gusto;
    # y el finally cierra el servidor limpiamente pase lo que pase.
    try:
        servidor.serve_forever()
    except KeyboardInterrupt:
        print("\nDetenida.")
    finally:
        servidor.server_close()

# Esto significa 'ejecuta main() solo si me corrieron directamente' (y no si alguien me importó desde otro archivo).
if __name__ == "__main__":
    main()
