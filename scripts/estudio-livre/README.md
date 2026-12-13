# Estúdio Livre · roteiro, voz e 3D

[Abrir a prévia com a conversa do Infinitum](https://estudio-livre.w1-capital-sales.pages.dev/)

## Como criar com o chat comum

1. Clique em **Copiar prompt**, cole a instrução no chat e acrescente o tema e os fatos que o vídeo pode mostrar. O chat só precisa escrever texto.
2. Cole o JSON em **Colar roteiro → Abrir roteiro**. O editor também aceita um bloco Markdown marcado como JSON. Revise os nomes e as afirmações.
3. Em **Voice Studio**, ouça uma cena curta. Compare Dora, Alex e Santa com **Refazer voz da cena**. A voz da cena tem prioridade sobre o narrador. Edite a pronúncia quando a marca sair estranha. Por exemplo, mantenha “W1” na legenda e escreva “dáblio um” na leitura.
4. Clique em **Gerar narração**. Com falas faltando, apenas as pendentes são geradas. Com todas prontas, o editor pede confirmação antes de substituir inclusive gravações. Mudar o ritmo só afeta a próxima síntese.
5. Confira a pergunta inicial e o final da última frase com fones e com o alto-falante do celular. Escute sem música se a voz incomodar. Para uma interpretação humana, grave ou importe uma fala por cena. O microfone só abre após o clique. **Parar** finaliza a tomada.
6. Escolha a orientação e a resolução. **Exportar vídeo** monta os quadros em sequência. Aguarde o botão de download. **Salvar projeto** gera um arquivo .w1 com as vozes. Para recuperá-lo, use **Colar roteiro → Abrir arquivo**. Um JSON guarda somente o roteiro. A página não salva o trabalho automaticamente.

## Para o assistente que escreve o roteiro

Quando o pedido for um vídeo no /SITE a partir de uma conversa sem ferramentas, devolva o JSON pronto para colar. Siga [o contrato e o exemplo do editor](../../projetos/estudio-livre/projeto.mjs). Não exija instalação, assinatura de TTS, Python, chave de API nem acesso ao GitHub de quem está criando o roteiro. Só anuncie um MP4 se ele foi de fato renderizado.

Use uma situação reconhecível logo no primeiro quadro, uma ação que dê para visualizar e um desfecho que responda à abertura. Varie os planos. Faça o narrador conversar com alguém. Prefira falas curtas, com pausas onde a pessoa respiraria. Use números, alegações e funcionalidades verificáveis. Use exemplos fictícios nas fichas.

O campo `tipo` escolhe um dos oito planos. `fala` vai para voz e legenda. `leitura` opcional muda apenas o texto falado. `itens` preenche elementos do plano. `pausa` mede milissegundos de 80 a 1200. `voz` pode ser `pf_dora`, `pm_alex` ou `pm_santa`. Omita para seguir o narrador. São aceitas até 16 cenas e 120 segundos. Os dados do roteiro não escolhem servidores nem são executados como código.

## O que roda no aparelho

- **Voz**. Uma tarefa em segundo plano usa o [Kokoro 82M ONNX](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/tree/1939ad2a8e416c0acfeecc08a694d14ef25f2231) quantizado a 24 kHz com ONNX Runtime Web 1.22.0 e CPU. O espeak-phonemizer 0.2.0 só converte escrita para fonemas brasileiros. A onda sonora é gerada pelo Kokoro. Não há substituição silenciosa por uma voz robótica. A naturalidade varia com o texto e o perfil.
- **Rede**. O primeiro uso da síntese baixa cerca de 110 MB de arquivos públicos do jsDelivr e Hugging Face. Os pesos têm SHA-256 verificado. O cache depende do espaço e do navegador. O primeiro uso da exportação também carrega o empacotador. O arquivo HTML portátil não é um pacote totalmente offline. Não há cadastro, cobrança do estúdio ou envio das falas a um serviço remoto de voz.
- **VoiceStudio no PC**. Se já houver um serviço compatível com os endpoints de perfis e fala, o painel avançado usa o mesmo cliente do Reel Studio, restrito a loopback HTTP e sem credenciais. É preciso autorização do navegador e do servidor local. Não exponha a porta à internet. Alternativamente, importe o áudio pronto.
- **Som**. Corte de silêncio nas bordas, filtro de graves, ganho por fala ativa, limite suave para picos, efeitos e trilha sintetizada que baixa durante a fala. A gravação permanece na memória até baixar um arquivo ou fechar a aba. Guarde o .w1 com o mesmo cuidado do áudio original.
- **Sincronia**. Cada quadro equivale a 800 amostras. A boca responde à energia da fala, não há reconhecimento fonético de gravações. As cenas usam os limites reais da narração. A divisão da legenda dentro de cada fala é aproximada. O vídeo não precisa ser capturado em tempo real.
- **Exportação**. Use Chrome ou Edge atualizado, em contexto seguro com WebCodecs. MP4 com AVC e AAC quando disponíveis, Opus se faltar AAC, ou WebM com VP8 e Opus se faltar AVC. Alguns editores móveis aceitam somente AAC. Se faltar memória, use 540p ou 720p. O MP4 local depende dos codecs do navegador. Vídeos longos podem levar vários minutos.

## Manutenção

O site estático serve [a página](../../projetos/estudio-livre/index.html) e os módulos ao lado. Na raiz do repositório, `python -m http.server 8080 --bind 127.0.0.1` permite testar em [localhost](http://127.0.0.1:8080/projetos/estudio-livre/).

- `node --test projetos/estudio-livre.test.mjs` verifica roteiro, áudio, recuperação do projeto, palco, integração e versão portátil.
- `node scripts/estudio-livre/portatil.mjs .` cria o HTML e o prompt. Para incluir o áudio de demonstração, passe como segundo argumento uma pasta com um MP3 por cena numerado a partir de 0. Não empacote dados reais de atendimento.
- O mascote é uma malha 3D original com profundidade, reflexos, pelo, mãos e expressões. O WebAssembly já está no repositório. Só para modificar o renderizador, instale ziglang 0.13.0 no ambiente Python de desenvolvimento e execute `sh scripts/estudio-livre/compilar.sh`. O script gera o módulo de bytes a partir de mascote.cpp.
- O empacotamento usa mp4-muxer 5.2.2 ou webm-muxer 5.1.4. Os módulos e pesos externos conservam suas respectivas licenças. O mapeamento de símbolos em voz.mjs segue o tokenizer do modelo com licença Apache 2.0.


## Movimento generativo (opcional)
Abra [o painel ComfyUI](../../projetos/estudio-livre/comfy.html) na versão web do Estúdio Livre. Ele usa a API HTTP de um ComfyUI que você já instalou no seu computador, exclusivamente em loopback. O painel não instala modelos ou extensões, não fornece GPU e não é incluído no HTML portátil.

- [ComfyUI](https://github.com/Comfy-Org/ComfyUI): motor e API de geração. Execute localmente com `python main.py --listen 127.0.0.1 --offline --enable-cors-header ORIGEM_DO_SITE`. Use a origem exata da página; não abra CORS para todos nem exponha portas ou túneis.
- [Wan 2.2 Animate no Kaggle](https://github.com/kelvinweijun/wan-2.2-animate-comfyui-kaggle): referência externa de instalação e workflow API com entradas de imagem e vídeo-guia. O notebook recomenda duas GPUs T4 de 16 GB. Disponibilidade de GPU e modelos não é garantida.
- Baixe e revise um workflow API confiável (não o JSON visual). Carregue as referências autorizadas, selecione os nós de entrada e, se necessário, o nó de texto positivo. Confirme explicitamente a execução. Consulte a fila e abra o MP4 retornado. A montagem e a voz são etapas separadas.
- `--offline` desativa nós comerciais do núcleo, não garante que extensões sejam seguras. O navegador pode exigir permissão de rede local e CORS. Em caso de bloqueio, use o ComfyUI diretamente; não reduza proteções de rede.
- Testes do cliente: `node --test projetos/estudio-livre/comfy.test.mjs`. Testes com respostas simuladas não comprovam inferência Wan nem compatibilidade de todos os custom nodes.
