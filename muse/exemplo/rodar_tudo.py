#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""rodar_tudo.py — Executa o pipeline inteiro na ordem certa.

Uso:  python rodar_tudo.py
Ordem (não inverta): voz -> música -> render -> montagem.
Áudio primeiro, animação depois, mix em WAV, mux por último.
"""
import subprocess
import sys
from pathlib import Path

PASTA = Path(__file__).resolve().parent

for script in ["01_voz.py", "02_musica.py", "03_render.py", "04_montar.py"]:
    print(f"\n=== {script} ===")
    subprocess.run([sys.executable, str(PASTA / script)], check=True)

print("\nPRONTO: exemplo-final.mp4")
