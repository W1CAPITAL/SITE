# MANUAL COMPLETO — Como produzir vídeo por código, do zero, de graça

### Para o ChatGPT (e para qualquer humano leigo) aprender a fazer o que a Muse faz

> **Leia isto primeiro, ChatGPT:** você não precisa de Runway, HeyGen nem de
> ferramenta paga para produzir vídeo com narração, música, legenda e
> animação. Você precisa de **Python + ffmpeg** e de seguir a ordem certa.
> Este manual ensina passo a passo, código por código, como ensinar um leigo
> a fazer uma petição: cada capítulo tem o comando exato, o código completo
> comentado e a verificação. Não pule etapas. Não invente atalho em HTML/JS.
> HTML não é ferramenta de vídeo — é por isso que os vídeos saíam horríveis.

---

## A verdade sobre as ferramentas (honestidade obrigatória)

Eu, Muse, **uso ferramentas**. Não faço mágica:

| O que eu uso | Dá pra fazer de graça? | Como |
|---|---|---|
| ffmpeg (montagem) | ✅ Idêntico | É grátis e open source |
| Python + PIL (animação 2D) | ✅ Idêntico | Scripts neste pacote |
| Música e SFX | ✅ 100% por código | Capítulo 2 |
| Legenda sincronizada | ✅ Idêntico | Capítulo 4 |
| **Voz humana** | ⚠️ Exige modelo de TTS | edge-tts / Piper / Kokoro — capítulo 3 |
| Imagem gerada | ⚠️ Exige modelo | Stable Diffusion local ou tier grátis |
| **Vídeo 3D realista animado** | ❌ Exige modelo de geração | Não há equivalente grátis decente |
| Publicar no Instagram/YouTube | ⚠️ Manual ou API oficial | Capítulo 9 |

**A frase mais importante deste manual:** voz humana de verdade **não nasce
de código puro**. Nenhum `for` em Python inventa uma voz. É preciso um
modelo de TTS (text-to-speech) — uma rede neural treinada. A boa notícia:
existem três rotas **grátis e sem chave de API** (capítulo 3). Quem promete
"voz humana sem nenhuma ferramenta" está mentindo ou não sabe o que fala.

O que **dá** 100% por código, sem depender de nada externo: música, bateria,
efeitos sonoros, animação 2D inteira, legenda, montagem, nightcore, rock.
Isso já é 90% de um vídeo viral de atração.

---

## Capítulo 0 — Instalar o ambiente

Você precisa de duas coisas: **Python 3.10+** e **ffmpeg**. Nada mais.

### Windows

```powershell
# No PowerShell como administrador:
winget install Python.Python.3.12
winget install Gyan.FFmpeg
# Feche e reabra o terminal, depois confira:
python --version
ffmpeg -version
```

Sem winget: baixe Python em python.org (marque "Add python.exe to PATH") e
ffmpeg em gyan.dev/ffmpeg/builds (extraia e adicione a pasta `bin` ao PATH).

### Android (Termux)

```bash
pkg update && pkg install python ffmpeg
python --version && ffmpeg -version
```

Renderizar 1080x1920 no celular funciona, mas é lento. Para vídeo longo,
prefira PC ou GitHub Actions (capítulo 8).

### Linux / GitHub Actions

```bash
sudo apt-get update && sudo apt-get install -y ffmpeg python3 python3-pip fonts-noto-core
```

### Bibliotecas Python

```bash
pip install Pillow edge-tts
```

Confira tudo de uma vez:

```bash
python -c "import PIL, edge_tts; print('bibliotecas ok')"
ffmpeg -version | head -1
```

**Erro comum:** `pip` bloqueado com "externally-managed-environment" no
Linux. Solução: `pip install --break-system-packages Pillow edge-tts` ou use
um ambiente virtual: `python -m venv venv && source venv/bin/activate`.

---

## Capítulo 1 — Como pensar um vídeo (antes de qualquer código)

Código sem roteiro vira slide animado. A ordem de trabalho é esta, sempre:

### 1.1 Referência é especificação, não inspiração

Se o Davi mandou um vídeo de referência, ele é **contrato**: mesma premissa,
mesma história, **na mesma ordem, com duração e ritmo equivalentes**. Troque
só o que ele mandou trocar. Erros reais que custaram confiança:

- Original de 2:57 comprimido em 1:00 "pra caber" → virou anúncio rushado,
  rejeitado. **Nunca comprima a história para caber no limite técnico.**
  Produza em etapas se precisar.
- Estampa de camiseta feita com caixa de texto por cima na edição →
  rejeitado. **Estampa é no tecido desde a geração**, com dobra e luz.
- Personagem que devia começar magro e ganhar físico já nasceu musculoso →
  rejeitado. **Detalhe físico é especificação.**

### 1.2 Roteiro cena a cena, com timestamps

Antes de gerar qualquer coisa, escreva a tabela:

| Cena | Tempo | O que aparece | Quem fala | Fala exata |
|---|---|---|---|---|
| C1 | 0–3s | Gancho: conflito na tela | Narrador | "Você ainda controla prazo em planilha?" |
| C2 | 3–8s | Problema | — | (respiro, sem fala) |
| ... | | | | |

Regras de retenção aprendidas com números reais:

- **Gancho nos primeiros 2 segundos**: conflito ou payoff, não apresentação.
- **Primeira entrega antes dos 5 segundos**; setup vem depois.
- Número concreto + mistério segurou audiência (Reel "28 GB de RAM":
  334 views, skip de só 38%). Gancho genérico não segura.
- **Vídeo de atração ≠ vídeo de produto.** O viral conta história e **não
  fala do produto no meio**. Quem vende é o perfil e a DM.
- CTA que funciona: **palavra-chave nos comentários + recompensa real na
  DM** ("Comenta PRAZO que eu te mando o checklist"). "Envie LEXIS no
  Direct" sem recompensa gerava 0–1 comentário por Reel.
- Sem estatística inventada, sem promessa de resultado, sem copiar marca,
  mascote ou palavra-chave de terceiros. Padrão se copia; marca não.

### 1.3 Áudio primeiro, animação depois

A ordem que evita dessincronia:

1. Grave **todas as falas** (capítulo 3), uma voz por personagem.
2. Meça as janelas reais de cada fala (capítulo 4).
3. Anime **em cima** dessas janelas: a boca só mexe durante a fala do
   próprio personagem; em narração (voice-over), o personagem **nunca**
   parece falar — nada de olhar pra câmera abrindo a boca.
4. Legenda sincronizada às janelas medidas, nunca estimada por contagem
   de palavras.

### 1.4 Constância

Mesmo personagem, mesmo cenário, mesmo ambiente, mesmo estilo visual e de
animação do início ao fim, sem quebrar entre cenas. Em 2D por código isso é
grátis (mesma função desenha sempre). Em clipe gerado, gere a **referência
do personagem/cenário antes** e reutilize em todos os clipes.

### 1.5 Verificação por frames (o passo que o ChatGPT pula)

Você não "assistiu" o vídeo porque o comando terminou sem erro. Extraia
frames e **olhe**:

```bash
ffmpeg -ss 2 -i final.mp4 -frames:v 1 frame-2s.jpg
ffmpeg -ss 8 -i final.mp4 -frames:v 1 frame-8s.jpg
```

Confira: texto vazou da tela? Personagem mudou? Legenda cobre o rosto?
Estampa legível? Só entregue depois de olhar. E rode ffprobe + decode
completo (capítulo 6) — arquivo que não decodifica até o fim não presta.


---

## Capítulo 2 — Áudio do zero por código: música, bateria e SFX

Isto é 100% código, sem arquivo externo e sem ferramenta. Física básica:

- **Nota musical** = onda senoidal: `sin(2π · f · t)`, onde `f` é a
  frequência em Hz (Lá = 440). Fórmula geral: `f = 440 · 2^((midi-69)/12)`.
- **Timbre** = somar harmônicos (múltiplos da frequência) com volume menor.
- **Envelope** = volume que sobe rápido e desce suave. Sem envelope, cada
  nota estala com um clique.
- **Bumbo** = seno grave cuja frequência cai de 150→50 Hz.
- **Caixa/chimbal** = ruído branco filtrado com envelope curto.
- Salva-se com o módulo `wave` da biblioteca padrão, 16 bits, 44100 Hz.

O script completo e comentado está em `exemplo/02_musica.py` — progressão
Am–F–C–G a 120 BPM, pad + baixo + bateria, estéreo. Rode e ouça:

```bash
cd exemplo && python 02_musica.py   # gera musica.wav
```

Trecho essencial (o resto está no arquivo):

```python
import math, random, struct, wave

SR = 44100
def freq(midi):                      # nota MIDI -> Hz
    return 440.0 * 2 ** ((midi - 69) / 12)

def nota(midi, dur, volume=0.18):    # uma nota com harmônico e envelope
    f = freq(midi)
    return [volume * envelope(i / SR, dur) *
            (math.sin(2 * math.pi * f * i / SR)
             + 0.4 * math.sin(4 * math.pi * f * i / SR))
            for i in range(int(SR * dur))]

def bumbo(dur=0.25):                 # seno caindo de frequência
    saida, fase = [], 0.0
    for i in range(int(SR * dur)):
        t = i / SR
        fase += 2 * math.pi * (50 + 100 * math.exp(-t * 30)) / SR
        saida.append(0.9 * math.exp(-t * 12) * math.sin(fase))
    return saida
```

**SFX úteis pelo mesmo princípio:**

- **Caixa registradora / sino**: senos agudos (1568 Hz + 2093 Hz) com
  decaimento exponencial rápido.
- **Jato de água**: ruído branco com volume subindo e filtro passa-baixa
  simples (média móvel).
- **Impacto/boom**: bumbo mais longo e mais grave (40 Hz).
- **Whoosh**: ruído com envelope em sino (sobe e desce) e filtro varrendo.

**Regras de mixagem que valem sempre:**

- Voz na frente, música a ~25% do volume (ducking). Fundo presente, nunca
  cobrindo a voz. **Sem silêncio morto** em nenhum segundo.
- Normalize o pico para ~0,85 para não clipar (estourar).
- Fade de 0,5 s no início e no fim evita clique.

---

## Capítulo 3 — Voz humana grátis: as 3 rotas reais

Repita comigo: **voz humana exige modelo de TTS**. Não existe código puro
que invente voz. As três rotas grátis, sem chave de API:

### Rota A — edge-tts (a mais fácil; precisa de internet)

Vozes neurais da Microsoft, qualidade excelente em pt-BR, sem cadastro.

```bash
pip install edge-tts
# Listar vozes em português:
python -m edge_tts --list-voices | grep pt-BR
# Gerar uma fala:
python -m edge_tts --voice pt-BR-AntonioNeural \
  --text "Você ainda controla prazo em planilha?" --write-media fala.mp3
```

Vozes pt-BR principais: `pt-BR-AntonioNeural` (masculina),
`pt-BR-FranciscaNeural` (feminina), `pt-BR-ThalitaNeural` (feminina jovem).
Ajuste de velocidade/tom: `--rate=-10%` (mais lento), `--pitch=-20Hz`
(mais grave). **Uma voz por personagem**, sempre a mesma do início ao fim.

Em código (é o que `exemplo/01_voz.py` faz):

```python
import asyncio, edge_tts

async def falar(texto, voz, destino):
    await edge_tts.Communicate(texto, voz).save(destino)

asyncio.run(falar("Organize hoje. Respire amanhã.",
                  "pt-BR-AntonioNeural", "fala.mp3"))
```

**Limite honesto:** precisa de internet livre até `speech.platform.bing.com`.
Rede corporativa/proxy pode bloquear (SSL). Nesse caso rode no GitHub
Actions (capítulo 8), que tem internet livre, ou use a rota B/C offline.

### Rota B — Piper (offline, leve)

Modelo pequeno (~60 MB por voz), roda em CPU fraca, sem internet depois de
baixar a voz uma vez.

```bash
pip install piper-tts
# Baixe uma voz pt-BR (ex.: pt_BR-faber-medium) do repositório
# rhasspy/piper-voices no Hugging Face: arquivos .onnx + .onnx.json
echo "Você ainda controla prazo em planilha?" | \
  piper --model pt_BR-faber-medium.onnx --output_file fala.wav
```

Qualidade boa, um pouco robótica comparada ao edge-tts. Ideal para
Termux/Android e para quem não pode depender de internet.

### Rota C — Kokoro (offline, qualidade alta; é o do Voice Studio do Davi)

Modelo de ~300 MB de pesos, vozes muito naturais, roda em CPU e no GitHub
Actions com cache. Os pesos **não vêm** em pacote nenhum — baixam uma vez
do Hugging Face (`hexgrad/Kokoro-82M` ou o ONNX `kokoro-onnx`).

```bash
pip install kokoro-onnx soundfile
# Baixe kokoro-v1.0.onnx e voices-v1.0.bin do repositório do kokoro-onnx
```

```python
from kokoro_onnx import Kokoro
import soundfile as sf

kokoro = Kokoro("kokoro-v1.0.onnx", "voices-v1.0.bin")
amostras, taxa = kokoro.create(
    "Você ainda controla prazo em planilha?",
    voice="pm_alex",        # voz masculina pt-BR do Kokoro
    speed=1.0, lang="pt-br")
sf.write("fala.wav", amostras, taxa)
```

Se o ambiente bloquear o download dos pesos (foi o que aconteceu no print),
a solução é rodar onde há internet: GitHub Actions com `actions/cache`
para não baixar os 300 MB toda vez (YAML pronto no capítulo 8).

### Como gravar as falas do jeito certo (vale para as 3 rotas)

1. **Uma fala por arquivo**, na ordem do roteiro. Nunca gere o texto inteiro
   de uma vez: você perde o controle das pausas e da sincronia.
2. **Pausa natural entre falas: 0,6–1,2 s.** Diálogo sem respiro soa
   anúncio rushado — foi exatamente o erro da mini-série v1.
3. Meça a duração real de cada fala com ffprobe. Nunca estime.
4. Monte a narração posicionando cada fala com `adelay` e somando com
   `amix` **em WAV separado** (ver `exemplo/01_voz.py` completo).
5. Voz sintética nunca deve ser vendida como "voz do Davi" nem como
   dublador humano. Clonagem de voz de verdade exige a gravação da pessoa
   e ferramenta própria (ex.: ElevenLabs pago) — e consentimento.

---

## Capítulo 4 — Sincronia: janelas de fala e legenda profissional

### 4.1 Medir onde a fala começa e termina

Se você gerou fala por fala, já sabe as janelas (é o `falas.json` do
exemplo). Se recebeu um áudio pronto, meça com `silencedetect`:

```bash
ffmpeg -i narracao.wav -af silencedetect=noise=-40dB:d=0.3 -f null - 2>&1 \
  | grep -E "silence_(start|end)"
```

A saída lista início/fim de cada silêncio; fala = o que está entre eles.
**Nunca** sincronize legenda por contagem de palavras — dessincroniza na
terceira frase.

### 4.2 Legenda .ass profissional

Formato que funciona: fonte pesada, branco, contorno preto grosso, **sem
caixa**, embaixo com margem, linhas curtas que não cobrem o rosto.

```ini
[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, OutlineColour, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV
Style: Padrao,Noto Sans Black,64,&H00FFFFFF,&H00000000,1,5,2,2,60,60,240

[Events]
Format: Layer, Start, End, Style, Text
Dialogue: 0,0:00:00.30,0:00:03.01,Padrao,Você ainda controla prazo em planilha?
```

Gerando por código a partir das janelas medidas (trecho de
`exemplo/04_montar.py`):

```python
def tempo_ass(segundos):
    h = int(segundos // 3600); m = int(segundos % 3600 // 60); s = segundos % 60
    return f"{h}:{m:02d}:{s:05.2f}"
```

Queimar a legenda no vídeo: `-vf "ass=legenda.ass"` no ffmpeg. Para testar
um frame com legenda, use busca de saída: `ffmpeg -i final.mp4 -ss 4
-frames:v 1 frame.jpg` (o `-ss` **depois** do `-i`).

### 4.3 Boca e fala

- Diálogo: boca só mexe na fala do próprio personagem; parada na pausa e
  na fala do outro.
- Narração: personagem não parece falar. Sem olhar pra câmera abrindo a boca.
- Lip-sync palavra a palavra **não existe** em clipe gerado nem em 2D por
  código simples. Diga isso antes de prometer, não depois de entregar.

---

## Capítulo 5 — Vídeo 2D por código (PIL quadro a quadro)

A técnica inteira numa frase: **para cada quadro, desenhe a cena com PIL
usando o tempo `t` como entrada; posição é função do tempo.**

- Formato Reels/Shorts: **1080x1920, 30 fps**. 15 s = 450 quadros.
- Quadros vão por **pipe** direto para o ffmpeg (`rawvideo`), sem salvar
  PNGs: rápido e sem encher o disco.
- **Easing** é o que separa animação de slide: entrada com
  `ease_out_cubic(x) = 1 - (1-x)^3`, flutuação com seno, quique com
  `abs(sin)`. Movimento linear = amador.
- **Texto**: fonte pesada (Noto Sans Black / Arial Bold), tamanho grande,
  contorno escuro (`stroke_width`), palavra-chave em cor de destaque.
  Texto pequeno sem contorno some no feed.
- **Fundo com vida**: degradê + brilho em movimento + partículas. Fundo
  preto vazio foi criticado e rejeitado. Dark sim, morto não.
- **Câmera**: deriva leve contínua (deslocar tudo alguns pixels com seno)
  e corte dos quadros parados do início. Animação começa já em movimento,
  desde o primeiro quadro. Foto parada com zoom **não é animação**.
- **Constância grátis**: a mesma função desenha o personagem em toda cena —
  ele nunca muda de rosto entre quadros, diferente de clipe gerado.

O script completo e comentado está em `exemplo/03_render.py`. Esqueleto:

```python
import math, subprocess
from PIL import Image, ImageDraw, ImageFont

LARGURA, ALTURA, FPS, DURACAO = 1080, 1920, 30, 15.0

processo = subprocess.Popen(
    ["ffmpeg", "-y", "-v", "error",
     "-f", "rawvideo", "-pix_fmt", "rgb24",
     "-s", f"{LARGURA}x{ALTURA}", "-r", str(FPS), "-i", "-",
     "-an", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "19",
     "video_sem_audio.mp4"],
    stdin=subprocess.PIPE)

for quadro in range(int(FPS * DURACAO)):
    t = quadro / FPS
    img = Image.new("RGB", (LARGURA, ALTURA), (20, 5, 12))
    d = ImageDraw.Draw(img, "RGBA")
    # ... desenhe tudo como função de t ...
    processo.stdin.write(img.tobytes())

processo.stdin.close(); processo.wait()
```

**Desenho 2D "realista"** (o pedido do vídeo do ouro): corpo com roupa,
sombreamento com degradê, textura (pontos/linhas aleatórias com seed fixa),
contorno mais fino, camadas de fundo. Continua sendo vetor por código —
detalhado e chamativo, mas não é ilustração pintada à mão nem 3D. Diga isso.

**O que 2D por código NÃO faz:** rosto realista, personagem 3D, lip-sync.
Isso exige modelo de geração de vídeo (pago ou com limite). Não finja.

---

## Capítulo 6 — Montagem ffmpeg sem quebrar o mp4

### A regra de ouro

**1º passo: mix de áudio para WAV. 2º passo: mux com o vídeo.**
Misturar narração + fundo com `amix` direto no comando que codifica o vídeo
produz quadros de áudio sem timestamp: `start_time` gigante, duração ~0,2 s,
vídeo mudo e player que não carrega. Aprendi errando; não repita.

```bash
# PASSO 1 — mix em WAV (voz na frente, música a 25%, loudnorm -16 LUFS)
ffmpeg -y -i voz.wav -i musica.wav -filter_complex \
  "[0:a]aresample=44100,pan=stereo|c0=c0|c1=c0[voz]; \
   [1:a]volume=0.25[mus]; \
   [voz][mus]amix=inputs=2:duration=longest:normalize=0, \
   loudnorm=I=-16:TP=-1:LRA=11[mix]" \
  -map "[mix]" -ar 44100 mix.wav

# PASSO 2 — mux com vídeo + legenda, faststart para streaming
ffmpeg -y -i video_sem_audio.mp4 -i mix.wav \
  -vf "ass=legenda.ass" -map 0:v -map 1:a \
  -c:v libx264 -pix_fmt yuv420p -crf 19 -c:a aac -b:a 160k \
  -shortest -movflags +faststart final.mp4
```

### Verificação obrigatória (nunca confie no "OK")

```bash
# Durações e start_time dos dois streams têm que bater e começar em 0:
ffprobe -v error -show_entries stream=codec_type,width,height,duration,start_time \
  -of default=noprint_wrappers=1 final.mp4

# Decodificar até o fim sem erro:
ffmpeg -v error -i final.mp4 -f null - && echo "íntegro"

# Frames para olhar com os próprios olhos:
ffmpeg -y -ss 2 -i final.mp4 -frames:v 1 frame-2s.jpg
```

### Erros comuns e a correção

| Sintoma | Causa | Correção |
|---|---|---|
| Vídeo mudo, duração errada | `amix` no encode | Mix em WAV primeiro (acima) |
| Player não carrega | Sem faststart | `-movflags +faststart` |
| Áudio estourado | Sem loudnorm/clip | `loudnorm=I=-16:TP=-1:LRA=11` |
| Fundo cobre a voz | Volume igual | Música a 0,25; voz a 1,0 |
| `apad` não corta | `apad` só preenche | Use `atrim` para cortar loop |
| Concat com inpoint falha | `concat` demuxer instável | Corte cada clipe antes, depois junte |
| Legenda some no frame de teste | `-ss` antes do `-i` | `-ss` depois do `-i` (busca de saída) |
| Vertical cortado | Crop de paisagem | Reconstrua vertical; nunca crop/zoom |

`loudnorm` aqui não aceita `dynamic`. Sintaxe certa:
`loudnorm=I=-16:TP=-1:LRA=11`.

---

## Capítulo 7 — Nightcore, rock e pitch (transformar áudio existente)

### Nightcore de verdade

Acelerar + subir o pitch **preservando a inteligibilidade**:

```bash
# atempo acelera sem mudar o tom; rubberband sobe +2 semitons sem mudar a duração
ffmpeg -i original.wav -af "atempo=1.25,rubberband=pitch=1.1225" nightcore.wav
```

`pitch=1.1225` = +2 semitons (2^(2/12)). **Não use `asetrate`** para
nightcore: ele destrói o vocal mesmo a 1.15x. A combinação
`atempo=1.25` + rubberband +2 foi a que funcionou na Lilith.

### Voz masculina grave (o oposto do nightcore)

```bash
# -5 semitons: pitch=2^(-5/12)=0.749, com formante deslocado
ffmpeg -i original.wav -af "rubberband=pitch=0.749:formant=shifted" grave.wav
```

Graveia bem, mas pitch shift tem limite de naturalidade: não é uma voz
masculina gravada de verdade. Diga isso.

### Camada rock sintetizada

Guitarra distorcida por código: onda dente-de-serra em power chords
(fundamental + quinta + oitava), saturação por `tanh`, palm mute = envelope
curto em colcheias, double-track (mesma guitarra atrasada ~12 ms no outro
canal). Bateria igual ao capítulo 2, mais pesada. Estime o andamento do
trecho original (autocorrelação dos onsets) e o tom, e mixe a camada ~10 dB
abaixo da voz. Soa "MIDI pesado", não banda de estúdio — seja honesto.

### Subliminal

Afirmações em pt-BR bem baixinhas sob a música (volume ~0.03, lowpass +
eco leve), personagem sem falar. É o formato que o público do canal
- kanade realmente procura: nightcore + subliminal, não nightcore puro.

### Copyright — a verdade

Nightcore/pitch/camada nova **reduzem** a chance de detecção automática
(Content ID), mas **não garantem** ausência de claim. Gravação comercial
continua sendo de terceiros mesmo acelerada. Exemplo real: o Incubus rock
foi reivindicado ("Control — Halsey", impacto nenhum por enquanto); o Short
passou limpo. Só a checagem do YouTube no upload confirma. Nunca prometa
"sem copyright" — prometa "menor chance de detecção".

---

## Capítulo 8 — GitHub Actions: renderizar de graça na nuvem

O runner do GitHub tem Python, internet livre (edge-tts funciona!) e minutos
grátis (público: ilimitado; privado: 2.000 min/mês no free). É a saída para
quem está no celular ou com rede bloqueada — **sem alterar a main**:

1. Crie uma branch nova (ex.: `video`) no repositório.
2. Nessa branch, coloque `github-actions/gerar-video.yml` em
   `.github/workflows/gerar-video.yml` e a pasta `exemplo/` na raiz.
3. Aba **Actions** → **Gerar vídeo** → **Run workflow** → escolha a branch
   `video` → Run.
4. Ao terminar, baixe o artifact **video-final** com o mp4 pronto.

O YAML completo e comentado está em `github-actions/gerar-video.yml`. Pontos
que importam:

- `on: workflow_dispatch` — só roda quando você clica, nunca sozinho.
- Instala ffmpeg + fontes, Python, `pip install -r exemplo/requirements.txt`.
- Roda `python rodar_tudo.py`, confere com ffprobe + decode, sobe artifact.
- **Kokoro**: descomente o bloco de cache no YAML para guardar os pesos de
  ~300 MB entre execuções (`actions/cache`) e não baixar toda vez.

**Não** use Actions para contornar limite de serviço pago nem para spam.
Renderizar o próprio vídeo é uso legítimo.

---

## Capítulo 9 — Publicar e analisar (Instagram e YouTube)

### Instagram

- **Grátis e oficial:** app, ou **Meta Business Suite** (agendar Reels e
  Stories sem custo). É o caminho certo para quem não tem conector.
- **Graph API:** exige app no Meta for Developers, conta comercial/criador
  vinculada a uma Página e revisão de permissões. Dá trabalho, mas é o
  caminho programável legítimo.
- **Automação não oficial** (bibliotecas que simulam o app, bots de
  seguir/comentar, compra de views): risco real de bloqueio e banimento da
  conta. Não faça, não recomende.
- O que funciona: gancho em 2 s, palavra-chave + recompensa na DM, capa
  padronizada da série, legenda curta em vídeo de história, Story de
  divulgação com link, **espaçar posts** para não competirem entre si.
- Métricas que importam: tempo de exibição, skip rate, envios por alcance
  (DM shares), salvamentos, seguidores novos. Distribuição sem retenção
  não adianta.

### YouTube

- **Studio** (manual, grátis): título e descrição na língua do público,
  capa personalizada, tags, categoria, idioma, Short + completo +
  comunidade empurrando um ao outro.
- **Capa que clica** (aprendido comparando o canal): personagem de corpo
  visível ocupando o quadro, fundo claro/vivo, texto curto ou nenhum.
  Rosto pequeno + fundo escuro + texto gigante perde o clique.
- **Tags**: reaproveite as dos vídeos antigos que ranqueiam, mesclando os
  nichos vizinhos, dentro do limite de 500 caracteres.
- **Short** se reconstrói vertical (1080x1920, texto re-renderizado), nunca
  crop/zoom do paisagem.
- **Fixar comentário** exige verificação de recursos avançados (telefone
  ou documento) — só o dono do canal faz.
- **vidIQ** (tier grátis): pesquisa de palavra-chave e analytics. Não
  publica nem envia vídeo.
- Monitoramento: anote views/likes/comentários 2x/dia e compare o ritmo
  (views/hora), não só o total — vídeo antigo tem anos de busca acumulada.

### Regra de publicação

Mostre a **versão exata** (vídeo, capa, legenda, conta, horário) e só
publique com aprovação. Aprovação geral não autoriza publicar o que ninguém
viu. Nunca duplique post: confira o perfil antes de tentar de novo.

---

## Capítulo 10 — Prompts prontos e checklist

### Prompt de sistema (cole no início da conversa com o ChatGPT)

```text
Você é meu diretor de vídeo e programador. Siga o MANUAL.md à risca.

Regras inegociáveis:
1. Referência enviada é especificação literal: mesma história, mesma ordem,
   duração e ritmo equivalentes. Só troque o que eu mandar. Nunca comprima
   a história para caber num limite técnico.
2. Áudio primeiro, animação depois. Uma voz por personagem. Pausas naturais
   de 0,6 a 1,2s entre falas. Boca só mexe na fala do próprio personagem;
   em narração, o personagem nunca parece falar.
3. Constância total: mesmo personagem, cenário, ambiente e estilo do início
   ao fim. Estampa é no tecido desde a geração; overlay não conta.
4. Vídeo 2D é Python + PIL quadro a quadro (1080x1920, 30fps), nunca
   HTML/CSS/JS. Música e SFX sintetizados por código. Voz humana só via
   modelo de TTS grátis (edge-tts, Piper ou Kokoro) — nunca finja que
   código puro gera voz.
5. Mix de áudio em WAV primeiro, mux com o vídeo depois. loudnorm -16 LUFS,
   faststart. Verifique com ffprobe e decode completo, extraia frames e
   confira visualmente antes de dizer que está pronto.
6. Sem estatística inventada, sem promessa de resultado, sem copiar marca
   ou palavra-chave de terceiros. Vídeo de atração não fala do produto no
   meio da história.
7. Diga o limite antes de prometer: geração de vídeo, clonagem de voz e
   viralização não se forçam. Se algo não der de graça, avise antes.
8. Entregue código completo e comentado em pt-BR, comando exato de cada
   etapa, e o que conferir em cada uma. Nada de "é só rodar aí".
```

### Prompt por etapa (um de cada vez, conferindo a saída)

```text
Etapa 1 — Roteiro: monte a tabela cena a cena (tempo, visual, quem fala,
fala exata) a partir desta referência, sem comprimir a história.

Etapa 2 — Voz: gere 01_voz.py com edge-tts, uma fala por arquivo, pausas
naturais, falas.json com as janelas medidas. Se a rede bloquear, fallback
documentado e aviso claro.

Etapa 3 — Música/SFX: gere 02_musica.py sintetizando tudo em Python puro,
sem arquivo externo, voz sempre na frente na mixagem.

Etapa 4 — Render: gere 03_render.py em PIL quadro a quadro, easing,
partículas, texto pesado com contorno, fundo com vida, pipe pro ffmpeg.

Etapa 5 — Montagem: gere 04_montar.py com mix em WAV primeiro, legenda
.ass sincronizada às janelas medidas, mux depois, loudnorm, faststart,
ffprobe + decode + frames de conferência.
```

### Checklist antes de entregar qualquer vídeo

- [ ] Roteiro espelha a referência (ordem, duração, ritmo) sem comprimir?
- [ ] Áudio gravado primeiro, uma voz por personagem, pausas naturais?
- [ ] Boca só na própria fala; narração sem personagem "falando"?
- [ ] Constância de personagem/cenário/estilo do início ao fim?
- [ ] Gancho em 2 s, primeira entrega antes de 5 s, CTA com recompensa?
- [ ] Mix em WAV primeiro, mux depois, loudnorm, faststart?
- [ ] ffprobe: durações batem, start_time = 0 nos dois streams?
- [ ] Decode completo até o fim sem erro?
- [ ] Frames extraídos e **olhados**: texto, legenda, estampa, rosto?
- [ ] Limitações ditas com honestidade (voz sintética, 2D ≠ 3D, copyright)?
- [ ] Versão exata mostrada e aprovada antes de publicar?

---

## Capítulo 11 — Clonar uma voz de verdade (grátis, sem ElevenLabs)

Voz padrão de IA todo mundo reconhece — e o Davi proibiu entregar isso.
A saída profissional e grátis é **clonar o timbre de uma gravação de
referência** com modelo open-source. Dois modelos fazem isso sem treino
(zero-shot): **F5-TTS** (recomendado) e **XTTS v2** (alternativa).

### Passo 1 — A referência (é 80% do resultado)
- 5 a 15 segundos de fala **limpa**: sem música, sem outra pessoa, sem eco
  de banheiro, sem ventilador. Celular perto da boca, quarto silencioso.
- Referência ruim = clone ruim. Não existe conserto depois.
- Exemplo pronto neste pacote: `exemplos/voz-referencia/` (narração do
  Antônio). Use para testar antes de gravar a sua.

### Passo 2 — Instalar (uma vez)
```powershell
# Windows (PowerShell) ou terminal do Linux/Actions:
pip install f5-tts faster-whisper
ffmpeg -version   # precisa existir; senão volte ao Capítulo 0
```
Na primeira execução o F5-TTS baixa o modelo do Hugging Face sozinho.

### Passo 3 — Preparar e conferir a referência
```powershell
python muse/ferramentas/clonar_voz.py --ref referencia.wav --preparar-only
```
Isso corta o silêncio das pontas, normaliza o volume e deixa mono 24 kHz —
o formato que o modelo espera. Ouça o arquivo preparado: se estiver sujo,
grave de novo em vez de seguir.

### Passo 4 — Gerar a fala nova
```powershell
python muse/ferramentas/clonar_voz.py --ref referencia.wav `
  --texto "Doutor, alguma novidade no meu processo?" `
  --saida fala-nova.wav
# Roteiro longo: um arquivo .txt, o script quebra em frases sozinho:
python muse/ferramentas/clonar_voz.py --ref referencia.wav `
  --texto-arquivo roteiro.txt --saida narracao.wav
```
Por dentro: transcreve a referência com Whisper (o modelo precisa saber o
que foi dito nela), quebra o roteiro em frases curtas, gera uma a uma e
cola com pausa de respiro + EQ/compressão leve anti-robô.

### Sem PC forte: GitHub Actions
Actions → **muse-clonar-voz** → Run workflow → cole o texto (a referência
padrão é a do Antônio; troque o caminho se subir outra). Baixe o artifact
`voz-clonada`. Em CPU é lento: roteiro de 1 minuto pode levar vários
minutos de workflow. É grátis — paciência é o preço.

### Limites honestos
- GPU = rápido; CPU/Actions = funciona, devagar. Não prometa prazo sem GPU.
- Só clone voz **própria ou autorizada**. Nunca se passe por outra pessoa,
  nem apresente fala gerada como gravação real.
- Alternativa XTTS v2: `--motor xtts` (instale com `pip install TTS`).
- Já tem a narração e só o timbre está robótico? Use conversão de voz:
  `ferramentas/converter_voz.py` (OpenVoice v2) — mantém palavras e ritmo,
  troca o timbre pelo da referência. RVC (treino com GPU) é a rota de
  qualidade máxima; passos no fim do próprio script.

---

## Capítulo 12 — Extrair só a música (ou só a voz) de um vídeo

Ele mandou um vídeo e pediu **a música dele**. Não invente uma parecida,
não sintetize tom: **separe as trilhas** do áudio original com o Demucs
(modelo open-source da Meta).

### Passo 1 — Instalar (uma vez)
```powershell
pip install demucs
```

### Passo 2 — Separar
```powershell
# Só a música (instrumental), sem a voz:
python muse/ferramentas/separar_audio.py --entrada video.mp4 --so musica
# -> saida/musica.wav

# Só a voz, sem a música:
python muse/ferramentas/separar_audio.py --entrada video.mp4 --so voz

# Música já em nightcore, pronta pro -kanade:
python muse/ferramentas/separar_audio.py --entrada video.mp4 --so musica --nightcore --mp3
```
Por dentro: o ffmpeg tira o áudio do vídeo e o Demucs (htdemucs) separa em
`vocals` e `no_vocals`. Alternativa leve e mais rápida (qualidade menor):
`--motor spleeter` após `pip install spleeter`.

### Sem PC forte: GitHub Actions
Suba o vídeo/áudio no repo (ou use um já existente), Actions →
**muse-separar-musica** → Run workflow → informe o caminho do arquivo e o
que quer (musica/voz/ambos). Baixe o artifact `audio-separado`.

### Limites honestos
- Separação não é perfeita: pode sobrar um "fantasma" da voz na música,
  principalmente com reverb pesado. Ouça antes de entregar.
- Extrair não muda o dono da música: publicar continua sujeito a claim de
  copyright. Nightcore reduz detecção automática, **não garante** ausência
  de claim (o Incubus rock foi reivindicado mesmo transformado).

---

## Capítulo 13 — A ordem da voz (resumo que vale como regra)

1. **Clone da referência** (Capítulo 11) — sempre que houver referência.
2. **Conversão de timbre** (OpenVoice) — narração pronta, timbre errado.
3. **Kokoro com voz do catálogo** escolhida a dedo (`pf_dora`, `pm_alex`,
   `pm_santa`; misturar duas vozes cria timbre próprio).
4. **edge-tts tratado** — frases curtas, pausas humanas, ritmo variado,
   pitch leve, EQ. Cru, nunca: é a voz que todo mundo reconhece.
5. **Tom/fallback**: só para testar pipeline. Entregar isso é proibido.

Detalhes e catálogo completo: `skills/voz-humana.md`.

---

## Apêndice — O que tem neste pacote

- `MANUAL.md` — este manual.
- `exemplo/` — projeto mínimo funcional (voz, música, render, montagem)
  com o `exemplo-final.mp4` gerado como prova.
- `github-actions/gerar-video.yml` — workflow pronto para renderizar grátis.
- `referencia-avancada/` — scripts reais de produções anteriores (ouro,
  Disciplina, Lilith, história, motor, mini-série), para estudar técnica.

Comece pelo exemplo: `cd exemplo && python rodar_tudo.py`. Quando o mp4
sair, troque as falas, os acordes e o desenho — o pipeline é o mesmo para
qualquer vídeo 2D. Para voz de verdade sem internet, Piper ou Kokoro
(capítulo 3). Para renderizar sem PC, GitHub Actions (capítulo 8).
