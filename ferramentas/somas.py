#!/usr/bin/env python3
"""Atualiza SOMAS no sw.js (rode antes de publicar): python3 ferramentas/somas.py"""
import re,os,hashlib,json
R=os.path.abspath(os.path.join(os.path.dirname(__file__),'..'));p=os.path.join(R,'sw.js');s=open(p,encoding='utf-8').read()
L=[x for x in re.findall(r"'([^']+)'",re.search(r'OPCIONAIS = \[(.*?)\]',s,re.S)[1]) if x!='./']
S={x:hashlib.sha256(open(os.path.join(R,x),'rb').read()).hexdigest()[:16] for x in L}
s=re.sub(r'const SOMAS = \{.*?\};',lambda m:'const SOMAS = '+json.dumps(S,separators=(',',':'))+';',s,flags=re.S);open(p,'w',encoding='utf-8').write(s);print(len(S),'arquivos')
