#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""legendas.py — gera .ass profissional a partir de falas.json (janelas reais).
Formato falas.json: [{"texto": "...", "inicio": 0.0, "fim": 2.3}, ...]
Uso: python legendas.py falas.json legenda.ass
Estilo: branco bold, contorno preto, sem caixa, embaixo, margem segura.
"""
import json, sys

def ts(s):
    h = int(s//3600); m = int(s%3600//60); seg = s%60
    return f"{h}:{m:02d}:{seg:05.2f}"

def main(src, dst):
    falas = json.load(open(src, encoding="utf-8"))
    if isinstance(falas, dict): falas = falas.get("falas", [])
    linhas = ["""[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, OutlineColour, BackColour, Bold, Outline, Shadow, Alignment, MarginL, MarginR, MarginV
Style: Padrao,Noto Sans Black,64,&H00FFFFFF,&H00000000,&H00000000,-1,4,0,2,60,60,180

[Events]
Format: Layer, Start, End, Style, Text"""]
    for f in falas:
        texto = f["texto"].replace("\n", "\\N")
        linhas.append(f"Dialogue: 0,{ts(f['inicio'])},{ts(f['fim'])},Padrao,{texto}")
    open(dst, "w", encoding="utf-8").write("\n".join(linhas) + "\n")
    print("OK", dst, len(falas), "falas")

if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
