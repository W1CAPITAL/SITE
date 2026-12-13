#!/bin/sh
set -eu
cd "$(dirname "$0")"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
python -m ziglang c++ -target wasm32-wasi -O3 -ffast-math -fno-exceptions -fno-rtti -c mascote.cpp -o "$tmp/m.o"
python -m ziglang cc -target wasm32-wasi -mexec-model=reactor -O3 "$tmp/m.o" -Wl,-z,stack-size=2097152 -Wl,--export=frame -Wl,--export=init -Wl,--strip-all -o "$tmp/mascote.wasm"
node --input-type=module - "$tmp/mascote.wasm" <<'JS'
import {readFileSync,writeFileSync} from 'node:fs';
const wasm=readFileSync(process.argv[2]);
if(WebAssembly.Module.imports(new WebAssembly.Module(wasm)).length)throw Error('O módulo deve ser autônomo');
writeFileSync('../../projetos/estudio-livre/mascote.mjs','// Gerado por scripts/estudio-livre/compilar.sh\nexport const binary="'+wasm.toString('base64')+'";\n');
JS
