#!/bin/sh
# Junta tudo em joannes-leitor.js (precisa de esbuild). Uso: sh ferramentas/leitor/montar.sh
cd "$(dirname "$0")" && ${ESBUILD:-esbuild} leitor.ts --bundle --minify --target=chrome100 --format=iife --loader:.css=text --charset=utf8 --legal-comments=none --banner:js='/* Joannes — leitor dos ebooks (v7.77). Gerado de ferramentas/leitor; não edite aqui. Motor de páginas do Ravenhall. */' --outfile=../../joannes-leitor.js
