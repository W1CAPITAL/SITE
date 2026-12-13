# Muse no repo da W1 — como usar (Davi)

Camada que transforma o ChatGPT/Codex no seu agente de produção, usando este repo.
Nada do site foi alterado: tudo novo vive em `muse/` + 5 workflows `muse-*.yml`.

## O que colar no ChatGPT
Cole no início da conversa (ou salve como instrução do projeto/GPT):
> Leia `muse/AGENTS.md` e a skill da tarefa em `muse/skills/` neste repo e trabalhe como meu agente de produção. Regras: referência é especificação literal; constância total; áudio primeiro; atração sem pitch; mostre a versão exata antes de publicar; diga o limite antes de prometer; verifique frames e ffprobe antes de entregar. Para gerar arquivo, rode os scripts de `muse/ferramentas/` ou dispare os workflows `muse-*` no GitHub Actions e me entregue o artifact.

## Gerar sem PC (GitHub Actions, grátis)
1. Repo → aba **Actions** → escolha `muse-gerar-video`, `muse-gerar-voz` ou `muse-render-2d` → **Run workflow**.
2. Quando terminar, abra a execução e baixe o **artifact** (mp4/mp3) no fim da página.
3. Secrets: nenhum obrigatório. Opcionais futuros (Settings → Secrets → Actions): `ELEVENLABS_API_KEY` (clonagem de voz), `YOUTUBE_API_KEY` (analytics), tokens de publicação — nunca cole chave em código/chat.

## Gerar no PC
```sh
pip install pillow edge-tts
cd muse/exemplo && python rodar_tudo.py   # gera exemplo-final.mp4
python ../ferramentas/conferir.py exemplo-final.mp4
```

## Estrutura
- `muse/AGENTS.md` — cérebro: regras + fluxo por tarefa + checklist
- `muse/skills/` — 10 playbooks (reel viral, referência, voz, nightcore/rock, capa, publicar IG/YT, métricas, mini-série, -kanade)
- `muse/ferramentas/` — voz, música/SFX, render 2D, legendas, montar, audio_fx, capa, conferir
- `muse/exemplo/` — pipeline mínima funcional testada
- `muse/MANUAL-COMPLETO.md` — manual passo a passo código por código

## Limites honestos
- Voz humana exige modelo TTS (edge-tts/Piper/Kokoro grátis; clonagem exige gravação + ferramenta própria).
- Vídeo 3D realista/animado exige modelo de geração (limite e custo próprios); 2D por código é 100% grátis.
- Publicar exige sua conta: app/Business Suite/Studio ou API oficial com app próprio. Automação não oficial arrisca ban.
- ChatGPT no modo normal, sem Codex/Actions/PC, não executa código — ele escreve o código e você roda, ou dispara o workflow.
- Nightcore/pitch reduz detecção de copyright, não garante ausência de claim.

## Nota de integração da v2
Os arquivos-fonte foram preservados, com ajustes para impedir fallback de tom e interpolação de entrada no shell. A clonagem exige referência explícita e autorizada. Áudios e vídeos já gerados não foram incluídos: são saídas de exemplo e a referência Antônio foi rejeitada. Os workflows são manuais; o de vídeo usa o roteiro de exemplo. Modelos de voz e execução completa ainda precisam de validação de qualidade e licenças; os resultados de Edge TTS são amostras para revisão, não narrações aprovadas.

Teste de regressão: `python -m unittest discover -s muse/tests -v`.
