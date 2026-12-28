#!/usr/bin/env python3
"""Gera o versao.json publicado junto do APK. Uso: versao.py <versionCode> <apk> <saida.json>"""
import sys,os,re,json,hashlib
RAIZ=os.path.abspath(os.path.join(os.path.dirname(__file__),'..'))
cod,apk,out=sys.argv[1:4]
m=re.search(r"BUILD='([\d.]+) · ([^']+?) · [^·']+'",open(os.path.join(RAIZ,'index.html'),encoding='utf-8').read())
if not m:sys.exit('ERRO: BUILD não encontrado no index.html')
d=open(apk,'rb').read()
json.dump({'codigo':int(cod),'versao':m[1],'novidade':m[2],'tamanho':len(d),'sha256':hashlib.sha256(d).hexdigest()},open(out,'w',encoding='utf-8'),ensure_ascii=False)
