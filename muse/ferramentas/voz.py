#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
01_voz.py — Gera a narração do vídeo (voz humana grátis via edge-tts).

COMO FUNCIONA (leia, é a parte que o ChatGPT costuma errar):
- Voz humana NÃO nasce de código puro. É preciso um modelo de TTS (text-to-speech).
- A rota grátis mais simples é o edge-tts: usa as vozes neurais da Microsoft,
  sem chave de API e sem cadastro. Precisa de internet.
- Se a síntese falhar, interrompe a produção. O tom de teste não é narração
  e nunca substitui a fala automaticamente. Use um motor disponível ou
  importe uma gravação autorizada.

Saídas:
  voz.wav          -> narração completa (mono, 44100 Hz)
  falas.json       -> janelas de tempo de cada fala (para a legenda)
"""
import asyncio
import json
import math
import struct
import subprocess
import wave
from pathlib import Path

PASTA = Path(__file__).resolve().parent
VOZ = "pt-BR-AntonioNeural"   # masculina. Feminina: pt-BR-FranciscaNeural
PAUSA = 0.6                   # segundos de respiro entre falas (natural!)

# Roteiro: uma fala por linha. ÁUDIO PRIMEIRO, sempre.
FALAS = [
    "Você ainda controla prazo em planilha?",
    "Um prazo esquecido pode custar um cliente.",
    "Organize hoje. Respire amanhã.",
]


def duracao_audio(caminho: Path) -> float:
    """Mede a duração real com ffprobe. Nunca estime por contagem de palavras."""
    saida = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration",
         "-of", "csv=p=0", str(caminho)],
        capture_output=True, text=True, check=True)
    return float(saida.stdout.strip())


async def gerar_fala_edge(texto: str, destino: Path) -> None:
    import edge_tts
    comunicador = edge_tts.Communicate(texto, VOZ)
    await comunicador.save(str(destino))


def gerar_fala_fallback(texto: str, destino: Path) -> None:
    """Sem internet: tom suave com duração proporcional ao texto.
    Serve só para o pipeline não travar — NÃO é voz humana."""
    sr = 44100
    dur = max(1.2, len(texto) / 14)  # ~14 caracteres por segundo falado
    with wave.open(str(destino), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr)
        quadros = bytearray()
        for i in range(int(sr * dur)):
            t = i / sr
            envelope = min(1.0, t * 8) * min(1.0, (dur - t) * 8)
            amostra = int(9000 * envelope * math.sin(2 * math.pi * 220 * t))
            quadros += struct.pack("<h", amostra)
        w.writeframes(bytes(quadros))


def main() -> None:
    janelas = []
    arquivos = []
    tempo = 0.3  # respiro inicial antes da primeira fala

    for i, texto in enumerate(FALAS):
        mp3 = PASTA / f"fala_{i}.mp3"
        wav = PASTA / f"fala_{i}.wav"
        try:
            asyncio.run(gerar_fala_edge(texto, mp3))
            subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(mp3),
                            "-ar", "44100", "-ac", "1", str(wav)], check=True)
            origem = "edge-tts (síntese neural; amostra para revisão)"
        except Exception as erro:
            raise RuntimeError(f"Síntese falhou na fala {i}; produção interrompida, sem fallback de tom.") from erro
        dur = duracao_audio(wav)
        janelas.append({"texto": texto, "inicio": round(tempo, 3),
                        "fim": round(tempo + dur, 3), "origem": origem})
        arquivos.append(wav)
        tempo += dur + PAUSA
        print(f"fala {i}: {dur:.2f}s [{origem}] {texto}")

    # Monta a narração completa: silêncio + fala + pausa + fala...
    # Filtro adelay posiciona cada fala; amix soma. Isto é feito em WAV
    # separado do vídeo — misturar direto no encode quebra o mp4 (cap. 6).
    entradas, filtros = [], []
    for i, (arq, jan) in enumerate(zip(arquivos, janelas)):
        entradas += ["-i", str(arq)]
        atraso_ms = int(jan["inicio"] * 1000)
        filtros.append(f"[{i}:a]adelay={atraso_ms}:all=1[a{i}]")
    rotulos = "".join(f"[a{i}]" for i in range(len(arquivos)))
    filtros.append(f"{rotulos}amix=inputs={len(arquivos)}:normalize=0[voz]")
    subprocess.run(["ffmpeg", "-y", "-v", "error", *entradas,
                    "-filter_complex", ";".join(filtros),
                    "-map", "[voz]", "-ar", "44100", "-ac", "1",
                    str(PASTA / "voz.wav")], check=True)

    (PASTA / "falas.json").write_text(
        json.dumps(janelas, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"OK: voz.wav + falas.json ({tempo:.1f}s de narração)")


if __name__ == "__main__":
    main()
