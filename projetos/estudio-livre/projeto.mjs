import {voices} from './voz.mjs';
export const kinds={mensagem:'Mensagem',caos:'Abas',mascote:'Apresentação',ficha:'Ficha',acao:'Ação',celular:'Celular',impacto:'Destaque',fim:'Assinatura'};
export const example={titulo:'Infinitum',marca:'W1 Capital',cenas:[
 {tipo:'mensagem',titulo:'Ana',fala:'Doutor, alguma novidade no meu processo?',voz:'pf_dora',pausa:350},
 {tipo:'caos',titulo:'Doze abas abertas.',fala:'Pra responder uma pergunta, você abriu doze abas.',itens:['E-mail','Processo','Planilha'],pausa:180},
 {tipo:'impacto',titulo:'E a Ana?',fala:'E a Ana? Continua esperando.',pausa:300},
 {tipo:'mascote',titulo:'Eu sou o Infinitum.',fala:'Eu sou o Infinitum, da W1 Capital.',pausa:200},
 {tipo:'ficha',titulo:'Ana Martins',fala:'Olha a ficha da Ana. Aqui estão o processo, o último andamento e a conversa com a equipe.',itens:['Processo vinculado','Último andamento','Histórico da conversa'],pausa:180},
 {tipo:'acao',titulo:'Próximo retorno',fala:'Respondeu? Já marca o próximo retorno.',itens:['Amanhã, às dez','Agendar retorno','Retorno agendado'],pausa:210},
 {tipo:'impacto',titulo:'Quem chamou primeiro?',fala:'Agora, olha quem mandou a primeira mensagem.',pausa:320},
 {tipo:'celular',titulo:'Ana',fala:'Oi, Ana! Passei pra te atualizar.',pausa:320},
 {tipo:'mascote',titulo:'Você chegou antes.',fala:'Dessa vez, a Ana nem precisou perguntar.',pausa:250},
 {tipo:'fim',titulo:'Infinitum',fala:'Conheça o Infinitum. Peça uma demonstração à W1 Capital.',itens:['Peça uma demonstração'],pausa:650}
]};
export const prompt=`Crie um vídeo curto em português brasileiro para o Estúdio Livre da W1 sobre o tema que eu enviar. Responda somente com um objeto JSON válido. O navegador já faz animação, voz, trilha e vídeo. Você só escreve o roteiro. Estrutura:
{"titulo":"Nome do produto","marca":"Minha marca","cenas":[{"tipo":"mensagem","titulo":"Ana","fala":"Você viu minha mensagem?","voz":"pf_dora","pausa":260},{"tipo":"mascote","titulo":"Cadê a conversa?","fala":"Quem nunca se perdeu em tantas abas?"},{"tipo":"acao","titulo":"Retorno","fala":"Marque uma data.","itens":["Amanhã","Agendar","Agendado"]},{"tipo":"fim","titulo":"Produto","fala":"Quer ver como funciona?","itens":["Peça uma demonstração"]}]}
Crie de 6 a 10 cenas com 55 a 85 palavras no total, uma ideia por fala. Use frases faladas com pausas naturais. Abra com uma situação concreta, mostre o problema, demonstre uma ação possível do produto, volte ao começo com uma surpresa e termine com um convite curto. Sem números inventados, promessas ou dados de clientes reais. Cada cena aceita tipo, titulo (até 40 caracteres), fala (até 155 caracteres), itens (até 3 textos de 26 caracteres), pausa opcional em milissegundos de 80 a 1200 e voz opcional pf_dora, pm_alex ou pm_santa. Omita voz para usar o narrador. Tipos válidos: mensagem (titulo é remetente, fala é a mensagem), caos (abas com itens), impacto (texto grande), mascote (fala para a câmera), ficha (titulo e 3 itens), acao (itens são valor, botão e confirmação), celular (titulo é destinatário, fala é o texto enviado), fim (produto e convite em itens[0]). Para mensagem e celular, até 75 caracteres de fala. Não inclua código, URLs ou campos adicionais.
Meu tema é `;
function clean(v,n,field){
 if(typeof v!=='string'||!v.trim()||v.trim().length>n||/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/.test(v))throw Error(field+' precisa de 1 a '+n+' caracteres em uma linha.');
 return v.trim();
}
export function parse(input){
 let p=input;
 if(typeof p==='string'){
  if(p.length>24000)throw Error('Roteiro muito grande.');
  try{p=JSON.parse(p.trim().replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,''))}
  catch{throw Error('Cole o JSON inteiro do chat, da primeira até a última chave.')}
 }
 if(!Array.isArray(p?.cenas)||p.cenas.length<1||p.cenas.length>16)throw Error('Use entre 1 e 16 cenas.');
 return {titulo:clean(p.titulo,40,'Título'),marca:clean(p.marca,32,'Marca'),cenas:p.cenas.map((s,i)=>{
  const label='Cena '+(i+1);
  if(typeof s?.tipo!=='string'||!Object.hasOwn(kinds,s.tipo))throw Error(label+' com tipo desconhecido.');
  const pausa=s.pausa??220,itens=s.itens??[];
  if(!Number.isInteger(pausa)||pausa<80||pausa>1200)throw Error(label+' precisa de uma pausa de 80 a 1200 ms.');
  if(s.voz!==undefined&&(typeof s.voz!=='string'||!Object.hasOwn(voices,s.voz)))throw Error(label+' com voz inválida.');
  if(!Array.isArray(itens)||itens.length>3)throw Error(label+' aceita até 3 itens.');
  const out={tipo:s.tipo,titulo:clean(s.titulo,40,label+' · título'),fala:clean(s.fala,['mensagem','celular'].includes(s.tipo)?75:155,label+' · fala'),
   pausa,itens:itens.map(x=>clean(x,26,label+' · item'))};
  if(s.voz)out.voz=s.voz;
  if(s.leitura)out.leitura=clean(s.leitura,175,label+' · pronúncia');
  return out;
 })};
}
export function pace(scene,speed){
 const delta={caos:.055,impacto:-.025,celular:-.03,fim:-.04};
 return Math.min(1.22,Math.max(.8,speed+(delta[scene.tipo]||0)));
}
