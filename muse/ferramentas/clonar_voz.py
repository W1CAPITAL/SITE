#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
clonar_voz.py — Clonagem de voz open-source e GRÁTIS (sem ElevenLabs).

Por que isto existe: voz padrão de IA (a que todo mundo reconhece) é proibida
nas entregas do Davi. Com 5–15 segundos de uma gravação limpa, dá para gerar
falas novas com o timbre daquela voz usando modelos abertos:

  Rota A (recomendada): F5-TTS  — qualidade alta, fala pt-BR bem, zero-shot
                        (não precisa treinar; só a referência + transcrição).
  Rota B (alternativa): XTTS v2 (Coqui) — também zero-shot, pt-BR nativo,
                        um pouco mais robótico em frases longas.

INSTALAÇÃO (uma vez):
    pip install f5-tts            # rota A (baixa o modelo na 1ª execução)
    pip install TTS               # rota B (XTTS v2; baixa ~1,8 GB)
    pip install faster-whisper    # transcrição automática da referência
  Também precisa do ffmpeg no PATH.

USO:
    # 1) Só preparar a referência (corta silêncio, normaliza, 24 kHz mono):
    python clonar_voz.py --ref referencia.wav --preparar-only

    # 2) Clonar e falar um texto novo:
    python clonar_voz.py --ref referencia.wav \
        --texto "Doutor, alguma novidade no meu processo?" \
        --saida fala-nova.wav

    # 3) Texto longo em arquivo (uma fala por linha ou parágrafo):
    python clonar_voz.py --ref referencia.wav --texto-arquivo roteiro.txt \
        --saida narracao.wav --motor f5

LIMITES HONESTOS:
  - Precisa de GPU para ser rápido. Em CPU (PC comum / GitHub Actions) funciona,
    mas cada frase pode levar minutos. Para roteiro longo, use o workflow
    muse-clonar-voz.yml ou uma GPU (Colab grátis serve).
  - A qualidade do clone é a qualidade da referência: gravação com eco, ruído
    ou música atrás = clone com eco, ruído e música atrás.
  - Só clone voz própria ou com autorização expressa da pessoa. Nunca clone
    voz de terceiro para se passar por ele.
  - Clone não é a pessoa: nunca apresente a fala gerada como gravação real.
"""
import argparse
import re
import subprocess
import sys
from pathlib import Path


def rodar(cmd):
    """Executa um comando e para tudo se ele falhar (sem erro silencioso)."""
    print("+", " ".join(str(c) for c in cmd))
    r = subprocess.run([str(c) for c in cmd])
    if r.returncode != 0:
        sys.exit(f"ERRO: comando falhou ({r.returncode}): {cmd[0]}")


# --------------------------------------------------------------------------
# 1) PREPARAR A REFERÊNCIA
# --------------------------------------------------------------------------
def preparar_referencia(ref: Path, destino: Path, segundos: float = 12.0) -> Path:
    """
    Deixa a referência do jeito que o modelo quer:
      - mono, 24 kHz, WAV 16-bit
      - silêncio do início/fim cortado
      - volume normalizado (loudnorm) sem estourar
      - no máximo ~12 s (o F5-TTS trabalha melhor com 5–15 s de fala limpa)
    Escolha um trecho SEM música, SEM outra pessoa falando e SEM eco.
    """
    destino.parent.mkdir(parents=True, exist_ok=True)
    filtro = (
        "silenceremove=start_periods=1:start_threshold=-45dB,"
        "areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,"
        f"atrim=0:{segundos},loudnorm=I=-16:TP=-1.5:LRA=11"
    )
    rodar(["ffmpeg", "-y", "-v", "error", "-i", ref,
           "-af", filtro, "-ac", "1", "-ar", "24000",
           "-c:a", "pcm_s16le", destino])
    print(f"Referência preparada: {destino}")
    return destino


# --------------------------------------------------------------------------
# 2) TRANSCREVER A REFERÊNCIA (o F5-TTS precisa saber o que foi dito nela)
# --------------------------------------------------------------------------
def transcrever(ref: Path) -> str:
    """Transcreve com faster-whisper (grátis, roda em CPU)."""
    try:
        from faster_whisper import WhisperModel
    except ImportError:
        sys.exit("Instale a transcrição:  pip install faster-whisper\n"
                 "Ou passe a transcrição na mão com --ref-texto \"...\"")
    modelo = WhisperModel("small", device="cpu", compute_type="int8")
    segmentos, _ = modelo.transcribe(str(ref), language="pt")
    texto = " ".join(s.text.strip() for s in segmentos).strip()
    print(f"Transcrição da referência: {texto!r}")
    return texto


# --------------------------------------------------------------------------
# 3) QUEBRAR O TEXTO EM FRASES (chunking)
#    Frase curta = clone mais natural. Pausa entre frases = respiro humano.
# --------------------------------------------------------------------------
def quebrar_em_frases(texto: str, max_chars: int = 180):
    texto = re.sub(r"\s+", " ", texto).strip()
    frases = re.split(r"(?<=[.!?…])\s+", texto)
    pedacos, atual = [], ""
    for f in frases:
        if len(atual) + len(f) + 1 <= max_chars:
            atual = f"{atual} {f}".strip()
        else:
            if atual:
                pedacos.append(atual)
            # frase gigante sozinha: quebra nas vírgulas
            while len(f) > max_chars:
                corte = f.rfind(",", 0, max_chars)
                if corte < 40:
                    corte = max_chars
                pedacos.append(f[:corte + 1].strip())
                f = f[corte + 1:].strip()
            atual = f
    if atual:
        pedacos.append(atual)
    return [p for p in pedacos if p]


# --------------------------------------------------------------------------
# 4A) F5-TTS (rota recomendada)
# --------------------------------------------------------------------------
def gerar_f5(ref: Path, ref_texto: str, frases, pasta: Path):
    try:
        from f5_tts.api import F5TTS
    except ImportError:
        sys.exit("Instale o F5-TTS:  pip install f5-tts\n"
                 "(na 1ª execução ele baixa o modelo do Hugging Face)")
    modelo = F5TTS()  # usa GPU se houver; senão CPU (lento, mas funciona)
    saidas = []
    for i, frase in enumerate(frases):
        saida = pasta / f"clone_{i:03d}.wav"
        print(f"[{i + 1}/{len(frases)}] {frase}")
        modelo.infer(ref_file=str(ref), ref_text=ref_texto,
                     gen_text=frase, file_wave=str(saida))
        saidas.append(saida)
    return saidas


# --------------------------------------------------------------------------
# 4B) XTTS v2 (alternativa)
# --------------------------------------------------------------------------
def gerar_xtts(ref: Path, frases, pasta: Path):
    try:
        from TTS.api import TTS
    except ImportError:
        sys.exit("Instale o XTTS:  pip install TTS\n"
                 "(na 1ª execução ele baixa o modelo XTTS v2, ~1,8 GB)")
    import torch
    dispositivo = "cuda" if torch.cuda.is_available() else "cpu"
    modelo = TTS("tts_models/multilingual/multi-dataset/xtts_v2").to(dispositivo)
    saidas = []
    for i, frase in enumerate(frases):
        saida = pasta / f"clone_{i:03d}.wav"
        print(f"[{i + 1}/{len(frases)}] {frase}")
        modelo.tts_to_file(text=frase, speaker_wav=str(ref),
                           language="pt", file_path=str(saida))
        saidas.append(saida)
    return saidas


# --------------------------------------------------------------------------
# 5) JUNTAR AS FRASES COM PAUSA NATURAL + PÓS-TRATAMENTO ANTI-ROBÔ
# --------------------------------------------------------------------------
def juntar_e_tratar(pedacos, saida: Path, pausa: float = 0.45):
    """
    Cola as frases com pausa de respiro e aplica tratamento leve:
    corte de grave embolado, presença suave e compressão discreta.
    Sem isso o clone soa "limpo demais" — que é justamente a cara de IA.
    """
    lista = saida.parent / "_concat.txt"
    silencio = saida.parent / "_silencio.wav"
    rodar(["ffmpeg", "-y", "-v", "error", "-f", "lavfi",
           "-i", "anullsrc=r=24000:cl=mono", "-t", str(pausa),
           "-c:a", "pcm_s16le", silencio])
    linhas = []
    for i, p in enumerate(pedacos):
        if i:
            linhas.append(f"file '{silencio.name}'")
        linhas.append(f"file '{p.name}'")
    lista.write_text("\n".join(linhas), encoding="utf-8")
    bruto = saida.parent / "_clone_bruto.wav"
    rodar(["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0",
           "-i", lista, "-c:a", "pcm_s16le", bruto])
    filtro = ("highpass=f=70,"
              "equalizer=f=3000:width_type=o:width=1:g=1.5,"
              "acompressor=threshold=-18dB:ratio=2.5:attack=8:release=160,"
              "loudnorm=I=-16:TP=-1.5:LRA=11")
    rodar(["ffmpeg", "-y", "-v", "error", "-i", bruto, "-af", filtro,
           "-ac", "1", "-ar", "24000", "-c:a", "pcm_s16le", saida])
    print(f"Pronto: {saida}")


def main():
    ap = argparse.ArgumentParser(description="Clonar voz (F5-TTS / XTTS v2)")
    ap.add_argument("--ref", required=True, help="gravação de referência (5–15 s limpos)")
    ap.add_argument("--ref-texto", help="o que é dito na referência (senão transcreve)")
    ap.add_argument("--texto", help="texto novo para a voz clonada falar")
    ap.add_argument("--texto-arquivo", help="arquivo .txt com o roteiro")
    ap.add_argument("--saida", default="fala-clonada.wav")
    ap.add_argument("--motor", choices=["f5", "xtts"], default="f5")
    ap.add_argument("--preparar-only", action="store_true",
                    help="só prepara a referência e para (teste rápido)")
    args = ap.parse_args()

    ref = Path(args.ref)
    if not ref.exists():
        sys.exit(f"Referência não encontrada: {ref}")
    saida = Path(args.saida)
    pasta = saida.parent / "_clone_tmp"
    pasta.mkdir(parents=True, exist_ok=True)

    ref_pronta = preparar_referencia(ref, pasta / "referencia-pronta.wav")
    if args.preparar_only:
        print("OK — referência pronta. Agora rode sem --preparar-only.")
        return

    texto = args.texto or (Path(args.texto_arquivo).read_text(encoding="utf-8")
                           if args.texto_arquivo else None)
    if not texto:
        sys.exit("Passe --texto \"...\" ou --texto-arquivo roteiro.txt")
    frases = quebrar_em_frases(texto)
    print(f"{len(frases)} frase(s) para gerar.")

    if args.motor == "f5":
        ref_texto = args.ref_texto or transcrever(ref_pronta)
        pedacos = gerar_f5(ref_pronta, ref_texto, frases, pasta)
    else:
        pedacos = gerar_xtts(ref_pronta, frases, pasta)
    juntar_e_tratar(pedacos, saida)


if __name__ == "__main__":
    main()
