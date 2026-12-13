#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""capa.py — compõe capa 1280x720 estilo -kanade a partir de uma imagem-base.
Uso: python capa.py base.jpg saida.jpg ["TEXTO CURTO"]
Regra: personagem de corpo visível, fundo claro/vivo, sem texto gigante.
Texto é opcional e curto; sem texto costuma render mais no nicho.
"""
import sys
from PIL import Image, ImageDraw, ImageFont, ImageEnhance

def main(src, dst, texto=""):
    img = Image.open(src).convert("RGB")
    # cover-crop para 1280x720
    escala = max(1280/img.width, 720/img.height)
    img = img.resize((int(img.width*escala), int(img.height*escala)))
    x = (img.width-1280)//2; y = (img.height-720)//2
    img = img.crop((x, y, x+1280, y+720))
    img = ImageEnhance.Color(img).enhance(1.15)
    img = ImageEnhance.Brightness(img).enhance(1.05)
    if texto:
        d = ImageDraw.Draw(img)
        try: fonte = ImageFont.truetype("DejaVuSans-Bold.ttf", 92)
        except Exception: fonte = ImageFont.load_default()
        d.text((42, 720-140), texto, font=fonte, fill="white",
               stroke_width=6, stroke_fill="black")
    img.save(dst, quality=90)
    print("OK", dst)

if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else "")
