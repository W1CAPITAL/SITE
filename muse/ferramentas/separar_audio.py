#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
separar_audio.py — Extrair SÓ A MÚSICA (ou só a voz) de um vídeo/áudio.

Quando o Davi manda um vídeo e pede "a música desse vídeo", a resposta NÃO é
inventar uma música parecida nem sintetizar um tom: é separar as trilhas do
áudio original com um modelo de separação de fontes.

  Rota principal: Demucs (Meta, open-source) — modelo htdemucs.
                  Separa em "vocals" (voz) e "no_vocals" (música/instrumental).
  Alternativa leve: Spleeter (Deezer) — mais rápido e leve, qualidade menor.

INSTALAÇÃO (uma vez):
    pip install demucs        # rota principal (baixa o modelo na 1ª vez)
    pip install spleeter      # alternativa leve (opcional)
  Também precisa do ffmpeg no PATH.

USO:
    # Só a música de um vídeo:
    python separar_audio.py --entrada video.mp4 --so musica
    # -> saida/musica.wav

    # Só a voz:
    python separar_audio.py --entrada video.mp4 --so voz

    # Os dois, já em mp3 para mandar no WhatsApp:
    python separar_audio.py --entrada video.mp4 --so ambos --mp3

    # Música já em nightcore (acelera + sobe o tom), sem a voz original:
    python separar_audio.py --entrada video.mp4 --so musica --nightcore

LIMITES HONESTOS:
  - Separação NÃO é perfeita: pode sobrar eco/fantasma da voz na música e
    pedaço de instrumento na voz, principalmente com reverb pesado.
  - Em CPU leva alguns minutos por música; com GPU é rápido. No GitHub
    Actions use o workflow muse-separar-musica.yml.
  - Extrair a música não muda o dono dela: usar em vídeo público continua
    sujeito a claim de copyright. Nightcore reduz detecção, não garante nada.
"""
import argparse
import shutil
import subprocess
import sys
from pathlib import Path


def rodar(cmd):
    print("+", " ".join(str(c) for c in cmd))
    r = subprocess.run([str(c) for c in cmd])
    if r.returncode != 0:
        sys.exit(f"ERRO: comando falhou ({r.returncode}): {cmd[0]}")


def extrair_audio(entrada: Path, destino: Path) -> Path:
    """Tira a trilha de áudio do vídeo (ou normaliza um áudio) p/ WAV estéreo."""
    destino.parent.mkdir(parents=True, exist_ok=True)
    rodar(["ffmpeg", "-y", "-v", "error", "-i", entrada,
           "-vn", "-ac", "2", "-ar", "44100", "-c:a", "pcm_s16le", destino])
    return destino


def separar_demucs(audio: Path, pasta: Path):
    """Demucs htdemucs em 2 trilhas: vocals + no_vocals."""
    if shutil.which("demucs") is None and importlib_falta("demucs"):
        sys.exit("Instale o Demucs:  pip install demucs")
    # --two-stems=vocals => gera vocals.wav e no_vocals.wav
    rodar([sys.executable, "-m", "demucs", "--two-stems=vocals",
           "-n", "htdemucs", "-o", pasta, audio])
    base = pasta / "htdemucs" / audio.stem
    return base / "vocals.wav", base / "no_vocals.wav"


def separar_spleeter(audio: Path, pasta: Path):
    """Spleeter 2stems: vocals + accompaniment (alternativa leve)."""
    if shutil.which("spleeter") is None:
        sys.exit("Instale o Spleeter:  pip install spleeter")
    rodar(["spleeter", "separate", "-p", "spleeter:2stems",
           "-o", pasta, audio])
    base = pasta / audio.stem
    return base / "vocals.wav", base / "accompaniment.wav"


def importlib_falta(modulo: str) -> bool:
    import importlib.util
    return importlib.util.find_spec(modulo) is None


def tratar(origem: Path, destino: Path, nightcore: bool, mp3: bool):
    """Copia/normaliza a trilha; opcional: nightcore e/ou mp3."""
    filtros = []
    if nightcore:
        # atempo acelera sem mudar o tom; rubberband sobe +2 semitons.
        filtros += ["atempo=1.25", "rubberband=pitch=1.122462"]
    filtros.append("loudnorm=I=-14:TP=-1.5:LRA=11")
    if mp3:
        destino = destino.with_suffix(".mp3")
        codec = ["-c:a", "libmp3lame", "-b:a", "192k"]
    else:
        codec = ["-c:a", "pcm_s16le"]
    rodar(["ffmpeg", "-y", "-v", "error", "-i", origem,
           "-af", ",".join(filtros), *codec, destino])
    print(f"Pronto: {destino}")
    return destino


def main():
    ap = argparse.ArgumentParser(description="Separar música/voz (Demucs)")
    ap.add_argument("--entrada", required=True, help="vídeo ou áudio de origem")
    ap.add_argument("--so", choices=["musica", "voz", "ambos"], default="musica")
    ap.add_argument("--saida-dir", default="saida")
    ap.add_argument("--motor", choices=["demucs", "spleeter"], default="demucs")
    ap.add_argument("--nightcore", action="store_true",
                    help="aplica nightcore na música separada")
    ap.add_argument("--mp3", action="store_true", help="entregar em mp3")
    args = ap.parse_args()

    entrada = Path(args.entrada)
    if not entrada.exists():
        sys.exit(f"Arquivo não encontrado: {entrada}")
    saida = Path(args.saida_dir)
    tmp = saida / "_tmp"
    audio = extrair_audio(entrada, tmp / "audio-original.wav")

    if args.motor == "demucs":
        voz, musica = separar_demucs(audio, tmp)
    else:
        voz, musica = separar_spleeter(audio, tmp)

    if args.so in ("musica", "ambos"):
        tratar(musica, saida / "musica.wav", args.nightcore, args.mp3)
    if args.so in ("voz", "ambos"):
        tratar(voz, saida / "voz.wav", False, args.mp3)


if __name__ == "__main__":
    main()
