#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
04_montar.py — Montagem final com ffmpeg (a ordem importa!).

REGRA DE OURO aprendida errando: renderize o MIX DE ÁUDIO para WAV primeiro,
depois junte (mux) com o vídeo num segundo passo. Misturar com `amix` direto
no comando que codifica o vídeo gera mp4 com timestamp quebrado: duração
errada, vídeo mudo e player que não carrega.

Passos:
  1. Mix: voz na frente + música abaixada (ducking simples por volume).
  2. Legenda .ass profissional a partir de falas.json (fonte pesada,
     contorno, sem caixa) — queimada no vídeo.
  3. Mux: vídeo + mix + legenda, loudnorm -16 LUFS, faststart.
  4. Verificação: ffprobe (durações) + decodificar até o fim.
"""
import json
import subprocess
from pathlib import Path

PASTA = Path(__file__).resolve().parent


def rodar(comando: list[str]) -> None:
    print("+", " ".join(comando[:6]), "...")
    subprocess.run(comando, check=True)


def tempo_ass(segundos: float) -> str:
    h = int(segundos // 3600); m = int(segundos % 3600 // 60)
    s = segundos % 60
    return f"{h}:{m:02d}:{s:05.2f}"


def gerar_legenda() -> Path:
    falas = json.loads((PASTA / "falas.json").read_text(encoding="utf-8"))
    linhas = [
        "[Script Info]", "ScriptType: v4.00+", "PlayResX: 1080", "PlayResY: 1920",
        "", "[V4+ Styles]",
        "Format: Name, Fontname, Fontsize, PrimaryColour, OutlineColour, "
        "BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV",
        # Branco, contorno preto grosso, sem caixa, embaixo com margem.
        "Style: Padrao,Noto Sans Black,64,&H00FFFFFF,&H00000000,1,5,2,2,60,60,240",
        "", "[Events]",
        "Format: Layer, Start, End, Style, Text",
    ]
    for fala in falas:
        linhas.append(
            f"Dialogue: 0,{tempo_ass(fala['inicio'])},{tempo_ass(fala['fim'])},"
            f"Padrao,{fala['texto']}")
    destino = PASTA / "legenda.ass"
    destino.write_text("\n".join(linhas), encoding="utf-8")
    return destino


def main() -> None:
    # 1) MIX EM WAV (voz 1.0, música 0.25 — voz sempre na frente).
    rodar(["ffmpeg", "-y", "-v", "error",
           "-i", str(PASTA / "voz.wav"), "-i", str(PASTA / "musica.wav"),
           "-filter_complex",
           "[0:a]aresample=44100,pan=stereo|c0=c0|c1=c0[voz];"
           "[1:a]volume=0.25[mus];"
           "[voz][mus]amix=inputs=2:duration=longest:normalize=0,"
           "loudnorm=I=-16:TP=-1:LRA=11[mix]",
           "-map", "[mix]", "-ar", "44100", str(PASTA / "mix.wav")])

    # 2) LEGENDA .ass
    legenda = gerar_legenda()

    # 3) MUX FINAL (segundo passo!) com faststart para tocar via streaming.
    final = PASTA / "exemplo-final.mp4"
    rodar(["ffmpeg", "-y", "-v", "error",
           "-i", str(PASTA / "video_sem_audio.mp4"), "-i", str(PASTA / "mix.wav"),
           "-vf", f"ass={legenda.name}",
           "-map", "0:v", "-map", "1:a",
           "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "19",
           "-c:a", "aac", "-b:a", "160k", "-shortest",
           "-movflags", "+faststart", str(final)], )

    # 4) VERIFICAÇÃO — nunca confie no "OK" do ffmpeg.
    sonda = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries",
         "stream=codec_type,width,height,duration,start_time",
         "-of", "default=noprint_wrappers=1", str(final)],
        capture_output=True, text=True, check=True)
    print(sonda.stdout)
    subprocess.run(["ffmpeg", "-v", "error", "-i", str(final),
                    "-f", "null", "-"], check=True)  # decodifica até o fim
    print(f"OK: {final.name} verificado (ffprobe + decode completo)")


if __name__ == "__main__":
    main()
