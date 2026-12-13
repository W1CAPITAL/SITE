#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
02_musica.py — Música e bateria 100% sintetizadas por código (sem arquivo externo).

Isto SIM dá para fazer do zero, sem ferramenta nenhuma:
- Nota musical = onda senoidal numa frequência (Lá 440 Hz, etc.)
- Acorde = várias notas somadas
- Bumbo = seno grave caindo de frequência; caixa = ruído com envelope;
  chimbal = ruído agudo curtinho
- Tudo somado amostra a amostra e salvo com o módulo `wave` da biblioteca padrão.

Saída: musica.wav (estéreo, 44100 Hz, 15 segundos)
Progressão: Lá menor -> Fá -> Dó -> Sol (Am F C G), 120 BPM.
"""
import math
import random
import struct
import wave
from pathlib import Path

PASTA = Path(__file__).resolve().parent
SR = 44100
DURACAO = 15.0
BPM = 120
BATIDA = 60.0 / BPM           # 0,5 s por batida
COMPASSO = BATIDA * 4         # 4 batidas por compasso

# Frequências das notas (Hz). Fórmula: f = 440 * 2^((n-69)/12), n = nota MIDI.
def freq(midi: int) -> float:
    return 440.0 * 2 ** ((midi - 69) / 12)

# Acordes como notas MIDI: Am(57,60,64) F(53,57,60) C(48,52,55) G(55,59,62)
ACORDES = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]]
BAIXOS = [45, 41, 36, 43]     # fundamental de cada acorde, uma oitava abaixo


def envelope(t: float, dur: float, ataque: float = 0.01) -> float:
    """Sobe rápido, desce suave. Sem envelope, cada nota estala (clique)."""
    if t < ataque:
        return t / ataque
    return max(0.0, 1.0 - (t - ataque) / max(dur - ataque, 0.001)) ** 1.5


def main() -> None:
    total = int(SR * DURACAO)
    esquerda = [0.0] * total
    direita = [0.0] * total
    random.seed(42)  # ruído reproduzível

    def somar(inicio_s: float, amostras, ganho_e: float, ganho_d: float) -> None:
        base = int(inicio_s * SR)
        for i, valor in enumerate(amostras):
            pos = base + i
            if 0 <= pos < total:
                esquerda[pos] += valor * ganho_e
                direita[pos] += valor * ganho_d

    def nota(midi: int, dur: float, volume: float = 0.18):
        f = freq(midi)
        return [volume * envelope(i / SR, dur) *
                (math.sin(2 * math.pi * f * i / SR)
                 + 0.4 * math.sin(4 * math.pi * f * i / SR))  # harmônico = timbre
                for i in range(int(SR * dur))]

    def bumbo(dur: float = 0.25):
        # Seno que cai de 150 Hz para 50 Hz = pancada grave.
        saida, fase = [], 0.0
        for i in range(int(SR * dur)):
            t = i / SR
            f = 50 + 100 * math.exp(-t * 30)
            fase += 2 * math.pi * f / SR
            saida.append(0.9 * math.exp(-t * 12) * math.sin(fase))
        return saida

    def ruido(dur: float, volume: float, agudo: bool):
        saida, anterior = [], 0.0
        for i in range(int(SR * dur)):
            branco = random.uniform(-1, 1)
            # Filtro simples: chimbal = diferença (agudo); caixa = média (médio).
            valor = (branco - anterior) if agudo else (branco + anterior) / 2
            anterior = branco
            saida.append(volume * math.exp(-(i / SR) * (60 if agudo else 25)) * valor)
        return saida

    n_compassos = int(DURACAO / COMPASSO) + 1
    for compasso in range(n_compassos):
        t0 = compasso * COMPASSO
        acorde = ACORDES[compasso % 4]
        baixo = BAIXOS[compasso % 4]
        # Pad: acorde sustentado o compasso inteiro, aberto no estéreo.
        for j, midi in enumerate(acorde):
            somar(t0, nota(midi, COMPASSO, 0.10),
                  0.9 if j % 2 == 0 else 0.5, 0.5 if j % 2 == 0 else 0.9)
        # Baixo marcando as batidas 1 e 3.
        somar(t0, nota(baixo, BATIDA * 0.9, 0.35), 0.8, 0.8)
        somar(t0 + BATIDA * 2, nota(baixo, BATIDA * 0.9, 0.35), 0.8, 0.8)
        # Bateria: bumbo 1/3, caixa 2/4, chimbal em colcheias.
        somar(t0, bumbo(), 1, 1)
        somar(t0 + BATIDA * 2, bumbo(), 1, 1)
        somar(t0 + BATIDA, ruido(0.18, 0.5, agudo=False), 0.8, 0.8)
        somar(t0 + BATIDA * 3, ruido(0.18, 0.5, agudo=False), 0.8, 0.8)
        for k in range(8):
            somar(t0 + k * BATIDA / 2, ruido(0.05, 0.18, agudo=True), 0.6, 0.6)

    # Normaliza para não estourar (clipar) e salva em 16 bits.
    pico = max(max(abs(v) for v in esquerda), max(abs(v) for v in direita), 0.001)
    ganho = 0.85 / pico
    with wave.open(str(PASTA / "musica.wav"), "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        quadros = bytearray()
        fade = int(SR * 0.5)
        for i in range(total):
            g = ganho * (i / fade if i < fade else
                         (total - i) / fade if i > total - fade else 1.0)
            quadros += struct.pack("<hh",
                                   int(max(-1, min(1, esquerda[i] * g)) * 32767),
                                   int(max(-1, min(1, direita[i] * g)) * 32767))
        w.writeframes(bytes(quadros))
    print(f"OK: musica.wav ({DURACAO:.0f}s, Am-F-C-G, {BPM} BPM, 100% código)")


if __name__ == "__main__":
    main()
