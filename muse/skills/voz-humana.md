# Voz humana — sem cara de IA

## A regra que o Davi ditou (2026-12-13)
Voz padrão de IA — aquela que todo mundo reconhece na hora — é **proibida
como entrega final**. Tom sintetizado/fallback silencioso também: serve só
para testar pipeline, nunca para entregar. Se a única voz disponível for a
padrão reconhecível, pare e diga o limite antes de entregar.

## Ordem de preferência (sempre nesta ordem)
1. **Clone da referência** — `ferramentas/clonar_voz.py` (F5-TTS; XTTS v2
   como alternativa). 5–15 s de gravação limpa viram qualquer fala nova com
   aquele timbre. É a rota quando existe referência (ex.: a narração do
   Antônio em `exemplos/voz-referencia/`).
2. **Conversão de timbre** — `ferramentas/converter_voz.py` (OpenVoice v2):
   gere a narração com qualquer TTS e converta o timbre para a referência.
   Bom quando o ritmo já está certo e só a voz está errada.
3. **Kokoro com voz escolhida do catálogo** (offline, pesos ~300 MB, cache
   no Actions) — voz selecionada a dedo, nunca a primeira da lista.
4. **edge-tts neural tratado** — último recurso, e só com o tratamento
   anti-robô abaixo. Sem tratamento, não entrega.

## Catálogo de vozes que prestam
### Kokoro (kokoro-onnx / Voice Studio)
- pt-BR: `pf_dora` (feminina), `pm_alex` (masculina), `pm_santa` (masculina
  grave, boa p/ narração séria/subliminal).
- en (quando o vídeo é em inglês ou p/ timbre específico): `am_michael` e
  `am_puck` (masculinas naturais), `af_heart` e `af_bella` (femininas),
  `bm_george` (britânica grave).
- Misturar duas vozes do mesmo gênero (ex.: `pm_alex` 70% + `pm_santa` 30%)
  cria um timbre que não é "a voz padrão" de ninguém — truque legítimo e
  recomendado quando não há referência para clonar.

### edge-tts (só tratado)
- Menos robóticas em pt-BR: `pt-BR-AntonioNeural` (masculina),
  `pt-BR-FranciscaNeural` (feminina), `pt-BR-ThalitaNeural` (feminina jovem).
- **Nunca** entregar crua: é a voz que todo mundo já ouviu em mil vídeos.

## Tratamento anti-robô (obrigatório fora do clone)
1. **Frases curtas** (máx. ~180 caracteres por geração) — frase longa
   achata a entonação e entrega o robô.
2. **Pausas humanas**: 0,35–0,7 s entre frases, 0,8–1,2 s entre blocos.
   Meça com silencedetect; nunca estime por contagem de palavras.
3. **Respiro**: deixe o silêncio natural das pontas de cada frase (não
   corte tudo) e, se houver, um respiro baixinho antes de frase importante.
4. **Ritmo variado**: alterne `--rate` entre -4% e +3% por frase; ritmo
   metronômico é assinatura de TTS.
5. **Pitch leve**: ±1 semitom via rubberband tira a voz do "tom padrão"
   sem virar monstro (masculina grave: -2 a -5; feminina leve: +1).
6. **EQ/compressão**: highpass 70 Hz, presença suave em 3 kHz, compressor
   discreto, loudnorm -16 LUFS (Reel) / -14 (YouTube). Já vem nos scripts.
7. **Uma voz por personagem**, sempre a mesma do início ao fim. Boca só
   mexe durante a própria fala; narração em off nunca parece sair da boca
   do personagem em cena.

## Música de vídeo se extrai, não se inventa
Pediu "a música desse vídeo" → `ferramentas/separar_audio.py` (Demucs):
sai só a música (`no_vocals`) ou só a voz (`vocals`). Substituir por música
sintetizada fraca ou tom é proibido quando ele pediu a do vídeo. Separação
não é perfeita (fantasma de voz pode sobrar) e não muda o dono da música:
claim de copyright continua possível.

## Limites honestos (diga antes de prometer)
- Clone/conversão precisam de modelo: F5-TTS/XTTS/OpenVoice rodam grátis,
  mas em CPU são lentos — roteiro longo pede GPU ou o workflow do Actions.
- Qualidade do clone = qualidade da referência. Eco/ruído/música atrás
  contaminam tudo.
- Só clone/converta voz própria ou autorizada. Nunca se passe por terceiro
  nem apresente fala gerada como gravação real da pessoa.
- Voz sintética nunca é "a voz do Davi" sem clone a partir de gravação dele.
