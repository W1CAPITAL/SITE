#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
03_render.py — Vídeo 2D animado quadro a quadro com PIL (1080x1920, 30 fps).

A técnica (é assim que os vídeos 2D do pacote foram feitos):
- Para cada quadro (frame), desenhe a cena inteira com PIL usando o TEMPO
  como entrada: posição = função do tempo. Nada de HTML/CSS.
- Easing: movimento natural não é linear. Use funções como ease_out_cubic
  para entradas e seno para flutuação.
- Texto grande, fonte pesada, contorno escuro (stroke_width) — sem isso
  parece slide amador.
- Os quadros vão por pipe direto para o ffmpeg (rawvideo), sem salvar
  milhares de PNGs no disco.

Cena do exemplo: fundo degradê vinho, partículas subindo, círculo-personagem
quicando com sombra, título que entra com easing, legenda da fala atual
(sincronizada por falas.json) e barra de progresso.

Saída: video_sem_audio.mp4 (15 s)
"""
import json
import math
import random
import subprocess
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

PASTA = Path(__file__).resolve().parent
LARGURA, ALTURA, FPS, DURACAO = 1080, 1920, 30, 15.0

# Fonte pesada. No Windows troque por C:/Windows/Fonts/arialbd.ttf ou similar.
CANDIDATAS = [
    "/usr/share/fonts/truetype/noto/NotoSans-Black.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
    "C:/Windows/Fonts/arialbd.ttf",
]
FONTE = next((c for c in CANDIDATAS if Path(c).exists()), None)


def fonte(tamanho: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(FONTE, tamanho) if FONTE else ImageFont.load_default()


def ease_out_cubic(x: float) -> float:
    return 1 - (1 - x) ** 3


def limitar(x: float, minimo: float = 0.0, maximo: float = 1.0) -> float:
    return max(minimo, min(maximo, x))


def fundo_degrade() -> Image.Image:
    """Degradê vertical vinho escuro -> preto, desenhado uma vez e reutilizado."""
    img = Image.new("RGB", (LARGURA, ALTURA))
    desenho = ImageDraw.Draw(img)
    topo, base = (74, 10, 26), (8, 4, 10)
    for y in range(ALTURA):
        p = y / ALTURA
        desenho.line([(0, y), (LARGURA, y)],
                     fill=tuple(int(topo[i] + (base[i] - topo[i]) * p)
                                for i in range(3)))
    return img


def texto_central(desenho, texto, y, tamanho, cor=(255, 255, 255),
                  contorno=6, largura_max=940):
    """Texto centralizado, quebrando em linhas se passar da largura."""
    f = fonte(tamanho)
    palavras, linhas, atual = texto.split(), [], ""
    for palavra in palavras:
        teste = f"{atual} {palavra}".strip()
        if desenho.textlength(teste, font=f) <= largura_max or not atual:
            atual = teste
        else:
            linhas.append(atual); atual = palavra
    linhas.append(atual)
    for linha in linhas:
        largura = desenho.textlength(linha, font=f)
        desenho.text(((LARGURA - largura) / 2, y), linha, font=f, fill=cor,
                     stroke_width=contorno, stroke_fill=(0, 0, 0))
        y += tamanho * 1.18
    return y


def main() -> None:
    falas = json.loads((PASTA / "falas.json").read_text(encoding="utf-8"))
    fundo = fundo_degrade()
    random.seed(7)
    particulas = [(random.uniform(0, LARGURA), random.uniform(0, ALTURA),
                   random.uniform(30, 90), random.uniform(2, 6))
                  for _ in range(70)]

    # Pipe rawvideo -> ffmpeg. -an = sem áudio (entra na montagem, cap. 6).
    processo = subprocess.Popen(
        ["ffmpeg", "-y", "-v", "error",
         "-f", "rawvideo", "-pix_fmt", "rgb24",
         "-s", f"{LARGURA}x{ALTURA}", "-r", str(FPS), "-i", "-",
         "-an", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "19",
         "-preset", "medium", str(PASTA / "video_sem_audio.mp4")],
        stdin=subprocess.PIPE)

    total_quadros = int(FPS * DURACAO)
    for quadro in range(total_quadros):
        t = quadro / FPS
        img = fundo.copy()
        d = ImageDraw.Draw(img, "RGBA")

        # Brilho dourado pulsando atrás do personagem (fundo com vida!).
        pulso = 0.75 + 0.25 * math.sin(t * 2.2)
        raio_brilho = int(430 * pulso)
        d.ellipse([LARGURA/2 - raio_brilho, 780 - raio_brilho,
                   LARGURA/2 + raio_brilho, 780 + raio_brilho],
                  fill=(255, 140, 0, 36))

        # Partículas subindo (posição = função do tempo, com volta no topo).
        for x, y0, velocidade, tamanho in particulas:
            y = (y0 - velocidade * t) % ALTURA
            d.ellipse([x, y, x + tamanho, y + tamanho], fill=(255, 200, 90, 130))

        # Título entra deslizando com easing nos primeiros 0,8 s.
        entrada = ease_out_cubic(limitar(t / 0.8))
        y_titulo = -220 + entrada * 400
        texto_central(d, "PRAZO PERDIDO?", y_titulo, 118, cor=(255, 196, 64))

        # Personagem: círculo dourado quicando (seno absoluto) com sombra.
        quique = abs(math.sin(t * 3.4)) * 150
        cx = LARGURA / 2 + math.sin(t * 1.7) * 60
        cy = 860 - quique
        r = 190
        d.ellipse([cx - 150, 1080, cx + 150, 1130],
                  fill=(0, 0, 0, int(120 - quique * 0.5)))          # sombra
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(245, 166, 35),
                  outline=(120, 70, 0), width=8)                     # corpo
        for olho_x in (-70, 70):                                     # olhos
            d.ellipse([cx + olho_x - 26, cy - 60, cx + olho_x + 26, cy - 8],
                      fill=(30, 18, 8))
        d.arc([cx - 80, cy + 10, cx + 80, cy + 110], start=15, end=165,
              fill=(30, 18, 8), width=12)                            # sorriso

        # (A legenda entra na montagem como .ass profissional — 04_montar.py.
        #  Desenhar texto aqui E queimar .ass duplicaria a legenda.)

        # Barra de progresso no rodapé.
        d.rectangle([0, ALTURA - 18, LARGURA * t / DURACAO, ALTURA],
                    fill=(255, 140, 0))

        processo.stdin.write(img.tobytes())
        if quadro % 90 == 0:
            print(f"quadro {quadro}/{total_quadros}")

    processo.stdin.close()
    processo.wait()
    print("OK: video_sem_audio.mp4 (1080x1920, 30fps, 15s)")


if __name__ == "__main__":
    main()
