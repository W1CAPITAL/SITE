#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""audio_fx.py — nightcore, rock masculino, subliminal (ffmpeg + rubberband).

Uso:
  python audio_fx.py nightcore entrada.mp3 saida.wav   # atempo 1.25 + pitch +2
  python audio_fx.py rock entrada.mp3 saida.wav        # pitch -5 (voz masculina grave)
  python audio_fx.py subliminal voz.wav saida.wav      # afirmações a 0.03 lowpass+eco
Requer ffmpeg com librubberband (padrão nas builds atuais).
"""
import subprocess, sys

def run(cmd): subprocess.run(cmd, check=True)

def nightcore(src, dst):
    run(["ffmpeg","-y","-i",src,"-filter:a",
         "atempo=1.25,rubberband=pitch=1.122462,loudnorm=I=-14:TP=-1:LRA=11",dst])

def rock(src, dst):
    # -5 semitons = 2^(-5/12) ≈ 0.749; formante deslocado junto (grave masculino)
    run(["ffmpeg","-y","-i",src,"-filter:a",
         "rubberband=pitch=0.749154:formant=shifted,"
         "equalizer=f=120:width_type=o:width=1:g=3,acompressor=threshold=-18dB:ratio=3,"
         "loudnorm=I=-14:TP=-1:LRA=11",dst])

def subliminal(src, dst):
    run(["ffmpeg","-y","-i",src,"-filter:a",
         "lowpass=f=1200,aecho=0.8:0.7:60:0.25,volume=0.03",dst])

if __name__ == "__main__":
    modo, src, dst = sys.argv[1], sys.argv[2], sys.argv[3]
    {"nightcore": nightcore, "rock": rock, "subliminal": subliminal}[modo](src, dst)
    print("OK", dst)
