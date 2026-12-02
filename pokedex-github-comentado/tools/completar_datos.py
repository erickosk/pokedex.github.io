# ============================================================
# ARCHIVO: tools/completar_datos.py  ->  la herramienta que LLENA los datos
#
# Se ejecuta una sola vez (o cuando quieras actualizar): descarga de PokeAPI la información de los 1025 Pokémon en español
# y genera los archivos data/pokemon.json, data/evoluciones.json y js/datos.js que usa la página.
# Es el 'trabajo sucio' que antes (en la versión vieja) se hacía a mano en cada HTML.
# Guarda cada respuesta en tools/.cache/ para que, si se corta el internet, puedas retomar sin empezar de cero.
# ============================================================
"""
Completa los datos de los 1025 Pokémon con la información oficial de PokeAPI (en español):
descripción, altura, peso, habilidad y cadenas de evolución.

Uso (desde la carpeta raíz del proyecto, necesita internet):
    python tools/completar_datos.py            # solo rellena lo que falta
    python tools/completar_datos.py --todo     # reescribe también lo que ya hay

Genera:  data/pokemon.json, data/evoluciones.json y js/datos.js
Las respuestas se guardan en tools/.cache/, así que si se corta puedes volver a ejecutarlo.
No necesita instalar nada (solo Python 3.8 o superior).
"""
# Librerías estándar: hilos (para descargar muchos a la vez), JSON, archivos, hora y peticiones web.
import concurrent.futures as cf
import json
import os
import sys
import time
import urllib.request

# Rutas y constantes: la raíz del proyecto, la carpeta de caché, la dirección de la API y el total de Pokémon.
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.path.join(RAIZ, "tools", ".cache")
API = "https://pokeapi.co/api/v2/"
TOTAL = 1025

# Traducción de los tipos de la API (inglés) a las claves del proyecto (español sin acentos).
TIPOS = {"normal": "normal", "fire": "fuego", "water": "agua", "grass": "planta", "electric": "electrico",
         "ice": "hielo", "fighting": "lucha", "poison": "veneno", "ground": "tierra", "flying": "volador",
         "psychic": "psiquico", "bug": "bicho", "rock": "roca", "ghost": "fantasma", "dragon": "dragon",
         "dark": "siniestro", "steel": "acero", "fairy": "hada"}

# Descarga un dato de la API con TRES protecciones:
#   1) si ya está en el caché del disco, lo usa sin pedirlo otra vez;
#   2) si falla, reintenta hasta 5 veces, esperando cada vez más (1s, 3s, 5s...);
#   3) si todo falla, lanza un error claro para saber qué dato faltó.
def pedir(ruta):
    """Descarga un JSON de PokeAPI (con caché en disco y reintentos)."""
    os.makedirs(CACHE, exist_ok=True)
    archivo = os.path.join(CACHE, ruta.strip("/").replace("/", "_") + ".json")
    if os.path.exists(archivo):
        with open(archivo, encoding="utf-8") as f:
            return json.load(f)
    for intento in range(5):
        try:
            with urllib.request.urlopen(API + ruta.strip("/") + "/", timeout=30) as r:
                datos = json.loads(r.read().decode("utf-8"))
            with open(archivo, "w", encoding="utf-8") as f:
                json.dump(datos, f)
            return datos
        except Exception:
            time.sleep(1 + intento * 2)
    raise RuntimeError("No se pudo descargar " + ruta)

# Dos limpiadores: en_español() busca en una lista de la API la entrada en español; limpiar() quita saltos de línea y espacios raros
# (\f es un salto de página y \u00ad un guion invisible que traen los textos de los juegos).
def en_español(lista, clave="name"):
    for e in lista:
        if e["language"]["name"] == "es":
            return e[clave]
    return None

def limpiar(texto):
    return " ".join(texto.replace("\n", " ").replace("\f", " ").replace("\u00ad", "").split())

# Convierte lo que devuelve la API en los campos que usa la web: descripción (categoría + la última descripción en español),
# altura y peso (la API los da en decímetros y hectogramos, por eso se divide entre 10), habilidad y tipos ordenados por slot.
# Es una función 'pura': no toca archivos ni internet, solo transforma datos. Por eso es fácil de probar.
def construir(n, especie, pokemon, nombre_habilidad):
    """Convierte las respuestas de la API en los campos que usa la web (función pura, fácil de probar)."""
    campos = {}
    genero = en_español(especie.get("genera", []), "genus")
    textos = [e["flavor_text"] for e in especie.get("flavor_text_entries", []) if e["language"]["name"] == "es"]
    frase = limpiar(textos[-1]) if textos else ""
    if genero and frase:
        campos["desc"] = genero + ". " + frase
    elif frase:
        campos["desc"] = frase
    campos["altura"] = "{:.1f} m".format(pokemon["height"] / 10)
    campos["peso"] = "{:.1f} kg".format(pokemon["weight"] / 10)
    if nombre_habilidad:
        campos["habilidad"] = nombre_habilidad
    campos["tipos"] = [TIPOS[t["type"]["name"]] for t in sorted(pokemon["types"], key=lambda t: t["slot"])]
    return campos

# Convierte el árbol de evolución en niveles: [[1],[2],[3]] o [[133],[134,135,136...]] (Eevee).
# Empieza con la raíz y en cada vuelta del while baja un nivel, juntando los hijos de todos los del nivel actual.
def etapas(cadena):
    """Convierte el árbol de evolución de la API en etapas: [[1],[2],[3]] o [[133],[134,135,...]]."""
    niveles = []
    actual = [cadena["chain"]]
    while actual:
        niveles.append([int(c["species"]["url"].rstrip("/").split("/")[-1]) for c in actual])
        actual = [h for c in actual for h in c["evolves_to"]]
    return niveles

# Trae todo lo necesario de UN Pokémon: su especie, sus datos y el nombre en español de su primera habilidad (la no oculta).
def traer(n):
    especie = pedir("pokemon-species/{}".format(n))
    pokemon = pedir("pokemon/{}".format(n))
    habilidades = sorted([a for a in pokemon["abilities"] if not a["is_hidden"]], key=lambda a: a["slot"])
    nombre = None
    if habilidades:
        ab = pedir("ability/" + habilidades[0]["ability"]["name"])
        nombre = en_español(ab.get("names", [])) or habilidades[0]["ability"]["name"].replace("-", " ").title()
    return n, especie, pokemon, nombre

# La función principal. Paso 1: leer data/pokemon.json (la base con id y nombre de cada uno). '--todo' reescribe incluso lo que ya estaba.
def main():
    todo = "--todo" in sys.argv
    with open(os.path.join(RAIZ, "data", "pokemon.json"), encoding="utf-8") as f:
        datos = json.load(f)
    por_n = {d["n"]: d for d in datos}

    # Paso 2: descargo los 1025 con 12 hilos a la vez (ThreadPoolExecutor), lo que acelera muchísimo la descarga.
    # Por cada Pokémon relleno sus campos: los tipos siempre se actualizan; el resto solo si falta (o si usaste --todo).
    # También voy anotando de qué cadenas de evolución forman parte, y cada 100 imprimo el avance.
    print("Descargando datos de {} Pokémon (puede tardar unos minutos)...".format(TOTAL))
    cadenas_vistas = {}
    hechos = 0
    with cf.ThreadPoolExecutor(max_workers=12) as pool:
        for n, especie, pokemon, habilidad in pool.map(traer, range(1, TOTAL + 1)):
            nuevo = construir(n, especie, pokemon, habilidad)
            destino = por_n[n]
            for k, v in nuevo.items():
                if k == "tipos":
                    destino["tipos"] = v            # los tipos siempre se actualizan
                elif todo or not destino.get(k):
                    destino[k] = v
            url = especie["evolution_chain"]["url"]
            cadenas_vistas[url] = None
            hechos += 1
            if hechos % 100 == 0:
                print("  {} / {}".format(hechos, TOTAL))

    # Paso 3: descargo cada cadena de evolución distinta, y la acepto solo si tiene más de 1 etapa, todos sus números están
    # dentro del rango, y ninguno aparece ya en otra cadena. Luego las ordeno por el primer Pokémon.
    print("Descargando cadenas de evolución...")
    cadenas = []
    usados = set()
    for url in cadenas_vistas:
        ident = url.rstrip("/").split("/")[-1]
        niveles = etapas(pedir("evolution-chain/" + ident))
        if len(niveles) > 1:
            plano = [x for e in niveles for x in e]
            if all(1 <= x <= TOTAL for x in plano) and not (set(plano) & usados):
                usados.update(plano)
                cadenas.append(niveles)
    cadenas.sort(key=lambda c: c[0][0])

    # Paso 4: escribo los 3 archivos de salida. js/datos.js se genera como texto, con un Pokémon por línea
    # (var POKEMON = [...]; var EVOLUCIONES = [...];). Los otros dos son JSON de respaldo.
    # OJO: cada vez que corras este script, datos.js se reescribe completo y se pierden los comentarios que le agregues a mano.
    campos = ("n", "id", "nombre", "tipos", "desc", "altura", "peso", "habilidad")
    filas = ["  " + json.dumps({k: d[k] for k in campos if k in d}, ensure_ascii=False, separators=(", ", ": "))
             for d in datos]
    js = ("// Datos de la Pokédex: los 1025 Pokémon de las 9 generaciones.\n"
          "// Generado con tools/completar_datos.py a partir de PokeAPI.\n"
          "var POKEMON = [\n" + ",\n".join(filas) + "\n];\n\n"
          "// Cadenas de evolución: cada etapa es una lista de números de Pokédex\n"
          "var EVOLUCIONES = [\n" + ",\n".join("  " + json.dumps(c, separators=(",", ":")) for c in cadenas) + "\n];\n")
    with open(os.path.join(RAIZ, "js", "datos.js"), "w", encoding="utf-8") as f:
        f.write(js)
    with open(os.path.join(RAIZ, "data", "pokemon.json"), "w", encoding="utf-8") as f:
        json.dump(datos, f, ensure_ascii=False, indent=1)
    with open(os.path.join(RAIZ, "data", "evoluciones.json"), "w") as f:
        json.dump(cadenas, f, separators=(",", ":"))
    completos = sum(1 for d in datos if d.get("desc"))
    print("Listo: {} Pokémon con descripción, {} cadenas de evolución.".format(completos, len(cadenas)))

# Solo se ejecuta si me corres directamente (python tools/completar_datos.py).
if __name__ == "__main__":
    main()
