#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
converter_voz.py — Conversão de voz: pegar uma narração qualquer e trocar
o TIMBRE dela pelo timbre de uma voz de referência, mantendo as palavras,
o ritmo e a entonação da narração original.

Quando usar cada ferramenta:
  - clonar_voz.py   -> gerar fala NOVA a partir de texto, com a voz clonada.
  - converter_voz.py -> já existe uma narração (ex.: TTS do Kokoro/edge-tts,
                        ou o Davi gravando no celular) e só o timbre está
                        errado/robótico. Converte e mantém a interpretação.

Rotas open-source e grátis:
  A) OpenVoice v2 (MyShell) — zero-shot: referência curta, sem treinar.
     É a rota implementada aqui. Repositório: github.com/myshell-ai/OpenVoice
  B) RVC — qualidade maior, mas exige TREINAR um modelo com minutos de áudio
     da voz alvo (GPU). Passos no fim deste arquivo e no MANUAL-COMPLETO.

INSTALAÇÃO (rota A, uma vez):
    git clone https://github.com/myshell-ai/OpenVoice.git
    cd OpenVoice && pip install -r requirements.txt
    # Baixe os checkpoints "checkpoints_v2_0417.zip" do release do projeto
    # e descompacte em OpenVoice/checkpoints_v2/
    pip install faster-whisper   # opcional, p/ conferir a fala depois
  Também precisa do ffmpeg no PATH.

USO:
    python converter_voz.py --entrada narracao-tts.wav \
        --referencia voz-alvo.wav --saida narracao-convertida.wav \
        --openvoice-dir ./OpenVoice

LIMITES HONESTOS:
  - Conversão troca timbre, não conserta interpretação robótica: se a
    narração de entrada tem ritmo de robô, a saída também terá. Gere a
    entrada com pausas/respiro humanos (ver skill voz-humana).
  - Referência com ruído/eco contamina o timbre. Use 10–30 s limpos.
  - Em CPU é lento; GPU ou GitHub Actions para trechos longos.
  - Só converta para voz própria ou autorizada. Nunca se passe por terceiro.
"""
import argparse
import subprocess
import sys
from pathlib import Path


def rodar(cmd):
    print("+", " ".join(str(c) for c in cmd))
    r = subprocess.run([str(c) for c in cmd])
    if r.returncode != 0:
        sys.exit(f"ERRO: comando falhou ({r.returncode}): {cmd[0]}")


def preparar(entrada: Path, destino: Path):
    """Mono 22,05 kHz (taxa do OpenVoice), silêncio das pontas cortado."""
    destino.parent.mkdir(parents=True, exist_ok=True)
    rodar(["ffmpeg", "-y", "-v", "error", "-i", entrada,
           "-af", "silenceremove=start_periods=1:start_threshold=-45dB,"
                  "areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,"
                  "loudnorm=I=-16:TP=-1.5:LRA=11",
           "-ac", "1", "-ar", "22050", "-c:a", "pcm_s16le", destino])
    return destino


def converter_openvoice(entrada: Path, referencia: Path, saida: Path,
                        openvoice_dir: Path):
    """
    OpenVoice v2: extrai o embedding de timbre da referência e aplica
    sobre a narração de entrada (ToneColorConverter).
    """
    if not openvoice_dir.exists():
        sys.exit(
            "OpenVoice não encontrado em "
            f"{openvoice_dir}.\nInstale:\n"
            "  git clone https://github.com/myshell-ai/OpenVoice.git\n"
            "  cd OpenVoice && pip install -r requirements.txt\n"
            "  # baixe checkpoints_v2_0417.zip do release e descompacte\n"
            "  # em OpenVoice/checkpoints_v2/")
    sys.path.insert(0, str(openvoice_dir))
    try:
        import torch
        from openvoice import se_extractor
        from openvoice.api import ToneColorConverter
    except ImportError as e:
        sys.exit(f"Falta dependência do OpenVoice ({e}).\n"
                 f"Rode: pip install -r {openvoice_dir}/requirements.txt")

    ckpt = openvoice_dir / "checkpoints_v2" / "converter"
    dispositivo = "cuda" if torch.cuda.is_available() else "cpu"
    conversor = ToneColorConverter(str(ckpt / "config.json"),
                                   device=dispositivo)
    conversor.load_ckpt(str(ckpt / "checkpoint.pth"))

    # Embedding de timbre: da referência (alvo) e da entrada (origem).
    se_alvo, _ = se_extractor.get_se(str(referencia), conversor,
                                     target_dir=str(saida.parent / "_se"),
                                     vad=True)
    se_origem, _ = se_extractor.get_se(str(entrada), conversor,
                                       target_dir=str(saida.parent / "_se"),
                                       vad=True)
    bruto = saida.parent / "_convertido_bruto.wav"
    conversor.convert(audio_src_path=str(entrada), src_se=se_origem,
                      tgt_se=se_alvo, output_path=str(bruto),
                      message="@W1")
    # Pós-tratamento leve anti-robô (mesmo do clonar_voz.py).
    rodar(["ffmpeg", "-y", "-v", "error", "-i", bruto,
           "-af", "highpass=f=70,"
                  "equalizer=f=3000:width_type=o:width=1:g=1.5,"
                  "acompressor=threshold=-18dB:ratio=2.5:attack=8:release=160,"
                  "loudnorm=I=-16:TP=-1.5:LRA=11",
           "-ac", "1", "-ar", "24000", "-c:a", "pcm_s16le", saida])
    print(f"Pronto: {saida}")


def main():
    ap = argparse.ArgumentParser(description="Converter timbre de voz (OpenVoice v2)")
    ap.add_argument("--entrada", required=True, help="narração a converter")
    ap.add_argument("--referencia", required=True, help="voz alvo (10–30 s limpos)")
    ap.add_argument("--saida", default="narracao-convertida.wav")
    ap.add_argument("--openvoice-dir", default="./OpenVoice")
    args = ap.parse_args()

    entrada, referencia = Path(args.entrada), Path(args.referencia)
    for p in (entrada, referencia):
        if not p.exists():
            sys.exit(f"Arquivo não encontrado: {p}")
    saida = Path(args.saida)
    tmp = saida.parent / "_conversao_tmp"
    entrada_pronta = preparar(entrada, tmp / "entrada.wav")
    referencia_pronta = preparar(referencia, tmp / "referencia.wav")
    converter_openvoice(entrada_pronta, referencia_pronta, saida,
                        Path(args.openvoice_dir))


if __name__ == "__main__":
    main()

# ==========================================================================
# ROTA B — RVC (qualidade máxima, exige treino) — passo a passo resumido
# ==========================================================================
# 1. Junte 5–30 min de áudio LIMPO só da voz alvo (sem música/ruído).
# 2. git clone https://github.com/RVC-Project/Retrieval-based-Voice-Conversion-WebUI
#    pip install -r requirements.txt   (precisa de GPU NVIDIA p/ treinar)
# 3. Na interface (python infer-web.py): aba "Train" -> processe o dataset,
#    extraia features (RMVPE p/ pitch), treine ~200 épocas, crie o índice.
# 4. Aba "Inference": suba a narração de entrada, escolha o modelo treinado,
#    pitch conforme a diferença de tom, e converta.
# Sem GPU própria: use o Colab grátis (notebook RVC) — o Actions (CPU) não
# treina RVC em tempo útil. Para o dia a dia, OpenVoice v2 / F5-TTS bastam.
