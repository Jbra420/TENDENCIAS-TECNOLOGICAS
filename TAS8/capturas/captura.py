"""Ejecuta comandos y exporta su salida real a una imagen PNG.

Uso: python3 captura.py salida.png "Título" [--ultimas N] "comando" ["comando" ...]

La salida no se edita: solo se quitan los códigos de color y, con --ultimas,
se indica en la propia imagen cuántas líneas iniciales se omitieron.
Requiere Pillow y macOS (usa la fuente Menlo).
"""
import re
import subprocess
import sys
import textwrap
from PIL import Image, ImageDraw, ImageFont

FUENTE = "/System/Library/Fonts/Menlo.ttc"
ANCHO = 118  # caracteres por línea


def main():
    destino, titulo, *resto = sys.argv[1:]
    ultimas = 0
    if resto[0] == "--ultimas":
        ultimas, resto = int(resto[1]), resto[2:]

    lineas = []  # (texto, es_comando)
    for i, cmd in enumerate(resto):
        if i:
            lineas.append(("", False))
        for j, l in enumerate(textwrap.wrap(cmd, ANCHO - 4, break_on_hyphens=False)):
            lineas.append((("$ " if j == 0 else "    ") + l, True))
        r = subprocess.run(cmd, shell=True, text=True, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
        salida = re.sub(r"\x1b\[[0-9;?]*[A-Za-z]", "", r.stdout).replace("\t", "    ").rstrip("\n")
        salida = salida.split("\n") if salida else []
        if ultimas and len(salida) > ultimas:
            lineas.append((f"[... {len(salida) - ultimas} líneas omitidas ...]", False))
            salida = salida[-ultimas:]
        for l in salida:
            for parte in [l[k:k + ANCHO] for k in range(0, len(l), ANCHO)] or [""]:
                lineas.append((parte, False))
        print(f"[{r.returncode}] {cmd}")

    normal = ImageFont.truetype(FUENTE, 26)
    negrita = ImageFont.truetype(FUENTE, 26, index=1)
    alto, margen, barra = 37, 36, 64
    ancho = int(max(normal.getlength(t) for t, _ in lineas)) + 2 * margen
    ancho = max(ancho, 1300)
    img = Image.new("RGB", (ancho, barra + 2 * margen + alto * len(lineas)), (30, 30, 30))
    d = ImageDraw.Draw(img)
    d.rectangle([0, 0, ancho, barra], fill=(56, 56, 58))
    d.text((margen, 16), titulo, font=normal, fill=(220, 220, 220))
    y = barra + margen
    for t, es_cmd in lineas:
        d.text((margen, y), t, font=negrita if es_cmd else normal,
               fill=(120, 220, 140) if es_cmd else (222, 222, 222))
        y += alto
    img.save(destino)


main()
