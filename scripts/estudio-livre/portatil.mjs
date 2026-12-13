// Empacota só o editor, com opção de uma tomada MP3 por cena do exemplo.
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {example,prompt} from '../../projetos/estudio-livre/projeto.mjs';
const [out,samples]=process.argv.slice(2);
if(!out)throw Error('Informe uma pasta de saída já criada.');
const read=name=>readFile(new URL('../../projetos/estudio-livre/'+name,import.meta.url),'utf8');
const files=['mascote','voz','projeto','som','arquivo','palco','exportar','bridge','app'];
let code=(await Promise.all(files.map(name=>read(name+'.mjs')))).join('\n').replace(/^import .*?;$/gm,'').replace(/^export /gm,'');
if(samples){
 const tracks=await Promise.all(example.cenas.map((_,i)=>readFile(resolve(samples,i+'.mp3'),'base64')));
 code=code.replace('const sampleAudio=null;',()=> 'const sampleAudio='+JSON.stringify(tracks)+';');
}
const css=await read('estudio.css');
const html=(await read('index.html')).replace(/<!-- COMFY_PANEL_START -->[\s\S]*?<!-- COMFY_PANEL_END -->/,'').replace('<link rel="stylesheet" href="./estudio.css">',()=>'<style>'+css+'</style>')
 .replace('<script type="module" src="./app.mjs"></script>',()=>'<script type="module">\n'+code+'\n</script>');
await writeFile(resolve(out,'Estudio-Livre-W1.html'),html);
await writeFile(resolve(out,'Prompt-W1.txt'),prompt);
