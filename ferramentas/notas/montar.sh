#!/bin/sh
# Junta tudo em joannes-notas.js (precisa de esbuild). Uso: sh ferramentas/notas/montar.sh
cd "$(dirname "$0")" && ${ESBUILD:-esbuild} notas.ts --bundle --minify --target=chrome100 --format=iife --loader:.css=text --charset=ascii --legal-comments=none --banner:js='/* Joannes - notas. Gerado de ferramentas/notas; nao edite aqui. Motor de notas do Ravenhall. */' --outfile=../../joannes-notas.js
