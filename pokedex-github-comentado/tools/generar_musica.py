# ============================================================
# ARCHIVO: tools/generar_musica.py  ->  la 'banda' que compone la música con código
#
# Genera audio/musica-pokemon.mp3: una pista lofi relajada y ORIGINAL de unos 2:52, hecha sintetizando cada instrumento
# con matemáticas (ondas senoidales, ruido filtrado...). Nada de samples ni grabaciones de terceros.
# Necesita numpy, scipy y ffmpeg instalados. (La versión vieja traía un MP3 de ~47 minutos y 22.8 MB.)
#
# Receta de la canción:  acordes de piano + bajo + batería con swing + melodía pentatónica aleatoria + eco, reverb y crujido de vinilo.
# ============================================================
"""
Genera la música de fondo de la Pokédex: una pista lofi relajada y ORIGINAL, compuesta con código.
No usa ninguna melodía, sample ni grabación de otra persona, así que no tiene derechos de autor de terceros.

Uso (necesita numpy, scipy y ffmpeg):
    pip install numpy scipy
    python tools/generar_musica.py            # crea audio/musica-pokemon.mp3
Opciones:  --semilla 7   cambia las variaciones de la melodía.
"""
# Librerías: archivos, ejecutar ffmpeg, argumentos, carpetas temporales, escribir WAV; numpy para el audio y scipy.signal para filtros.
import os
import subprocess
import sys
import tempfile
import wave

import numpy as np
from scipy import signal

# Parámetros musicales: SR = muestras por segundo (32000); BPM = ritmo (78, tranquilito); BEAT = duración de un tiempo en segundos;
# BAR = duración de un compás (4 tiempos). La semilla controla el azar: misma semilla = misma melodía siempre.
# Puedes cambiarla con --semilla 9 para obtener otra variación.
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR = 32000                      # frecuencia de muestreo
BPM = 78
BEAT = 60.0 / BPM
BAR = BEAT * 4
SEMILLA = int(sys.argv[sys.argv.index("--semilla") + 1]) if "--semilla" in sys.argv else 7
rng = np.random.default_rng(SEMILLA)

# Convierte una nota MIDI (69 = La 440) a frecuencia en hercios con la fórmula estándar de la escala temperada.
def hz(midi):
    return 440.0 * 2 ** ((midi - 69) / 12.0)

# La progresión de acordes (4 compases que se repiten): Am7, Fmaj7, Cmaj7 y G7. Cada acorde tiene su nota de bajo y 4 notas de piano
# (números MIDI). Es una progresión muy típica del lofi y suena nostálgica y relajada.
ACORDES = [
    dict(bajo=45, notas=[57, 60, 64, 67]),
    dict(bajo=41, notas=[53, 57, 60, 64]),
    dict(bajo=36, notas=[52, 55, 59, 62]),
    dict(bajo=43, notas=[55, 59, 62, 65]),
]
# Las notas que puede usar la melodía: escala pentatónica menor de La. Con esas notas es casi imposible que algo suene 'mal'.
PENTA = [69, 72, 74, 76, 79, 81]    # La menor pentatónica

# La estructura: cada tupla es (cuántos compases, ¿hay batería?, ¿hay melodía?). Empieza solo con acordes, luego entra la batería,
# después la melodía, un tramo sin batería y un final con todo. Así la canción respira y tiene forma.
# 'mezcla' es el lienzo estéreo vacío (2 canales); COLA es un colchón de 4 segundos al final para que suene el eco del último compás.
SECCIONES = [(8, False, False), (16, True, False), (16, True, True), (8, False, True), (8, True, True)]
TOTAL_COMPASES = sum(s[0] for s in SECCIONES)
N = int(TOTAL_COMPASES * BAR * SR)
COLA = int(4 * SR)
mezcla = np.zeros((2, N + COLA))

# Coloca una nota sobre la mezcla: en el segundo 'inicio', con balance izquierda/derecha (pan) y volumen (ganancia).
# Si la nota se sale del final, lo que sobra se suma al principio: así la canción da vuelta en bucle sin cortes.
def poner(pista, inicio, nota, pan=0.5, ganancia=1.0):
    i = int(inicio * SR)
    if i >= N:
        i -= N                       # lo que sobra al final vuelve al principio (bucle sin cortes)
    fin = min(i + len(nota), N + COLA)
    seg = nota[: fin - i]
    pista[0, i:fin] += seg * (1 - pan) * 2 * ganancia * 0.5
    pista[1, i:fin] += seg * pan * 2 * ganancia * 0.5

# Piano eléctrico: se suman 4 'armónicos' (frecuencias f, 2f, 3f y 4f), cada uno con su fuerza y su caída; un poquito de trémolo (4.5 Hz)
# y un ataque rápido de 6 ms para que no haga 'clic'.
def piano(f, dur, vel=1.0):
    """Piano eléctrico suave: armónicos con caída y un poco de trémolo."""
    t = np.arange(int(dur * SR)) / SR
    y = np.zeros_like(t)
    for k, (amp, caida) in enumerate([(1.0, 1.6), (0.45, 3.0), (0.18, 4.5), (0.08, 6.0)], start=1):
        y += amp * np.sin(2 * np.pi * f * k * t + rng.uniform(0, 0.4)) * np.exp(-caida * t)
    y *= 1 + 0.06 * np.sin(2 * np.pi * 4.5 * t)
    ataque = np.minimum(1, t / 0.006)
    return y * ataque * vel * 0.22

# Bajo: una onda senoidal grave más un armónico suave, con caída rápida.
def bajo(f, dur):
    t = np.arange(int(dur * SR)) / SR
    y = np.sin(2 * np.pi * f * t) + 0.25 * np.sin(2 * np.pi * 2 * f * t)
    return y * np.exp(-1.7 * t) * np.minimum(1, t / 0.01) * 0.3

# Bombo (la patada de la batería): una onda cuya frecuencia baja rápido (de ~170 Hz a 42 Hz), lo que da ese golpe grave.
def bombo():
    t = np.arange(int(0.35 * SR)) / SR
    barrido = 130 * np.exp(-18 * t) + 42
    return np.sin(2 * np.pi * np.cumsum(barrido) / SR) * np.exp(-9 * t) * 0.65

# Caja (el 'tarola'): ruido blanco filtrado entre 900 y 7000 Hz (el 'chasquido') mezclado con un tono de 185 Hz (el cuerpo).
def caja():
    t = np.arange(int(0.25 * SR)) / SR
    ruido = rng.standard_normal(len(t))
    b, a = signal.butter(2, [900 / (SR / 2), 7000 / (SR / 2)], "band")
    return (signal.lfilter(b, a, ruido) * np.exp(-18 * t) * 0.5 + np.sin(2 * np.pi * 185 * t) * np.exp(-22 * t) * 0.35) * 0.8

# Hi-hat (los platillos): ruido de alta frecuencia. Si es 'abierto' dura más (0.18 s contra 0.05 s).
def hat(abierto=False):
    t = np.arange(int((0.18 if abierto else 0.05) * SR)) / SR
    b, a = signal.butter(2, 6500 / (SR / 2), "high")
    return signal.lfilter(b, a, rng.standard_normal(len(t))) * np.exp(-(14 if abierto else 55) * t) * 0.22

# Nota de melodía: onda senoidal con vibrato suave (5.2 Hz) que entra poco a poco, como una voz o un sintetizador cálido.
def melodia_nota(f, dur):
    t = np.arange(int(dur * SR)) / SR
    vib = 1 + 0.004 * np.sin(2 * np.pi * 5.2 * t) * np.minimum(1, t / 0.25)
    y = np.sin(2 * np.pi * f * t * vib) + 0.18 * np.sin(2 * np.pi * 2 * f * t * vib)
    return y * np.exp(-2.4 * t) * np.minimum(1, t / 0.02) * 0.2

# ---------- Componer ----------
# Recorro las secciones y, compás por compás, voy colocando instrumentos sobre la mezcla.
# 'ac' es el acorde que toca ahora (compas % 4 repite los 4 acordes) y t0 es el segundo donde empieza el compás.
compas = 0
for n_comp, con_bateria, con_melodia in SECCIONES:
    for c in range(n_comp):
        ac = ACORDES[compas % 4]
        t0 = compas * BAR
        # Acordes de piano: un golpe al inicio del compás y otro sincopado (a los 2.75 tiempos de empezado el compás, justo antes del tiempo 4). Las notas del acorde empiezan con 18 ms
        # de diferencia (j * 0.018), como tocadas con los dedos y no de golpe; el volumen varía al azar un poquito para que suene humano.
        for desfase, vel, dur in ((0.0, 1.0, BAR * 0.75), (BEAT * 2.75, 0.7, BAR * 0.35)):
            for j, m in enumerate(ac["notas"]):
                poner(mezcla, t0 + desfase + j * 0.018, piano(hz(m), dur, vel * rng.uniform(0.85, 1.0)), pan=0.35 + 0.1 * j)
        # Bajo: una nota larga al inicio y otra hacia la segunda mitad del compás; en los compases impares esta segunda nota sube 7 semitonos (una quinta) para variar.
        poner(mezcla, t0, bajo(hz(ac["bajo"]), BEAT * 1.8), 0.5)
        poner(mezcla, t0 + BEAT * 2.5, bajo(hz(ac["bajo"] + (7 if c % 2 else 0)), BEAT * 1.2), 0.5, 0.85)
        # Batería (solo en las secciones que la llevan): bombo en el tiempo 1 y en el 3.5, caja en los tiempos 2 y 4,
        # y 8 hi-hats por compás con 'swing' (los de contratiempo, o sea, el segundo de cada par, se retrasan un poquito) para ese ritmo balanceado tan lofi.
        if con_bateria:
            poner(mezcla, t0, bombo(), 0.5)
            poner(mezcla, t0 + BEAT * 2.5, bombo(), 0.5, 0.8)
            poner(mezcla, t0 + BEAT * 1, caja(), 0.5)
            poner(mezcla, t0 + BEAT * 3, caja(), 0.5)
            for k in range(8):
                swing = 0.06 * BEAT if k % 2 else 0.0
                poner(mezcla, t0 + k * BEAT / 2 + swing, hat(abierto=(k == 7)), 0.62, rng.uniform(0.6, 1.0))
        # Melodía (solo en secciones con melodía y cada dos compases): elijo al azar 3 o 4 posiciones del compás y una nota de la pentatónica
        # para cada una; el 20% de las veces la bajo una octava (-12 semitonos) para dar variedad.
        if con_melodia and c % 2 == 0:
            pos = sorted(rng.choice(np.arange(0, 8), size=int(rng.integers(3, 5)), replace=False))
            for p in pos:
                f = hz(int(rng.choice(PENTA)) + (0 if rng.random() > 0.2 else -12))
                poner(mezcla, t0 + p * BEAT / 2 + (0.05 * BEAT if p % 2 else 0), melodia_nota(f, BEAT * 2.2), 0.65, rng.uniform(0.7, 1.0))
        compas += 1

# Cierre del bucle: la 'cola' (lo que sonó después del final) se suma al principio y la recorto, así cuando la canción se repite no se nota el corte.
mezcla[:, :COLA] += mezcla[:, N:N + COLA]
mezcla = mezcla[:, :N]

# ---------- Mezcla final (aire, calidez y vinilo) ----------
# Eco: copio la mezcla con un retraso de 3/4 de tiempo y la cruzo entre izquierda y derecha, con un 28% de volumen (efecto ping-pong).
retraso = int(BEAT * 0.75 * SR)                       # eco suave
eco = np.zeros_like(mezcla)
eco[0, retraso:] = mezcla[1, :-retraso] * 0.28
eco[1, retraso:] = mezcla[0, :-retraso] * 0.28
mezcla = mezcla + eco

# Reverb (el sonido de 'cuarto'): fabrico una 'respuesta al impulso' con ruido que se apaga rápido y le quito los agudos;
# luego la convoluciono con cada canal. Es una simulación bien sencillita de reverb.
ir = rng.standard_normal(int(1.4 * SR)) * np.exp(-3.2 * np.arange(int(1.4 * SR)) / SR)
b, a = signal.butter(2, 3500 / (SR / 2), "low")
ir = signal.lfilter(b, a, ir)
for canal in (0, 1):
    mezcla[canal] += signal.fftconvolve(mezcla[canal], ir / np.sqrt(np.sum(ir ** 2)) * 0.12, mode="full")[:N]

# Dos filtros: uno quita agudos arriba de 7500 Hz (suena cálido, como cinta vieja) y otro quita graves debajo de 40 Hz (limpia retumbos).
b, a = signal.butter(2, 7500 / (SR / 2), "low")        # sonido cálido
b2, a2 = signal.butter(1, 40 / (SR / 2), "high")
mezcla = signal.lfilter(b2, a2, signal.lfilter(b, a, mezcla, axis=1), axis=1)

# Crujidos de vinilo (clics muy bajitos al azar), normalizo el volumen al 90% para que no sature, y pongo entrada y salida suaves (fade de 20 ms).
clics = (rng.random(N) > 0.9995) * rng.standard_normal(N) * 0.05            # crujido de vinilo suave
mezcla += np.vstack([clics, np.roll(clics, 97)])
mezcla *= 0.9 / np.max(np.abs(mezcla))
fade = int(0.02 * SR)
mezcla[:, :fade] *= np.linspace(0, 1, fade)
mezcla[:, -fade:] *= np.linspace(1, 0, fade)

# ---------- Guardar como MP3 ----------
# Escribo un WAV temporal (en una carpeta que se borra sola) y le pido a ffmpeg que lo convierta a MP3 de 96 kbps,
# quitando metadatos ajenos y poniéndole el título 'Pokedex lofi (original)'. Al final imprime dónde quedó y cuánto pesa.
destino = os.path.join(RAIZ, "audio", "musica-pokemon.mp3")
os.makedirs(os.path.dirname(destino), exist_ok=True)
with tempfile.TemporaryDirectory() as tmp:
    ruta = os.path.join(tmp, "m.wav")
    with wave.open(ruta, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((mezcla.T * 32767).astype("<i2").tobytes())
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", ruta, "-b:a", "96k", "-map_metadata", "-1",
                    "-metadata", "title=Pokedex lofi (original)", destino], check=True)
print("Creado {} ({:.0f} s, {:.1f} MB)".format(destino, N / SR, os.path.getsize(destino) / 1e6))
