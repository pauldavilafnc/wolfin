"""Converte os ícones de traço das telas em formas cheias e grava em index.html, entre as marcas CHEIOS.
Motivo: muitos traços (stroke) juntos fazem alguns WebViews do Android repetir pedaços da tela.
Uso: python3 ferramentas/icones.py (precisa de Playwright e OpenCV). Abre as telas com dados fictícios, anota os ícones que faltam e desenha cada um."""
import json,os,re,sys,cv2,numpy as np
A=os.path.dirname(os.path.abspath(__file__));R=os.path.join(A,'..');sys.path.insert(0,os.path.join(R,'tests','lib'))
from wstest import *
from playwright.sync_api import sync_playwright
K=100
def forma(png):
    g=cv2.imdecode(np.frombuffer(png,np.uint8),0);_,b=cv2.threshold(g,127,255,cv2.THRESH_BINARY_INV);cs,_=cv2.findContours(b,cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE);d=''
    for c in cs:
        if cv2.contourArea(c)<400:continue
        q=cv2.approxPolyDP(c,3.5,True)[:,0,:];f=lambda v:('%.2f'%(v/K)).rstrip('0').rstrip('.')
        d+='M'+'L'.join(f(x)+' '+f(y) for x,y in q)+'z'
    return d
P=os.path.join(R,'index.html');s=open(P,encoding='utf-8').read();s=re.sub(r'/\*CHEIOS\*/.*?/\*FIM CHEIOS\*/','/*CHEIOS*/const CHE={};/*FIM CHEIOS*/',s,flags=re.S);open(P,'w',encoding='utf-8').write(s)
FX=open(os.path.join(FIX,'dados_ficticios.js'),encoding='utf-8').read()
with sync_playwright() as p:
    b=p.chromium.launch();c=b.new_context(viewport={'width':400,'height':900},timezone_id='America/Sao_Paulo');c.add_init_script("window.__WS_NOCSP=1;window.__WS_NOTOUR=1;window.__CHE=new Set()")
    pg=c.new_page();pg.goto(HTTP_URL);pg.wait_for_selector('#lock [data-lk=enter]');OB_NOSEC(pg,'Paul');pg.wait_for_function("document.getElementById('lock').hidden")
    T=set(pg.evaluate("""fx=>{const roda=()=>{for(const v in VIEWS)if(!['nota','nt','lix'].includes(v)){view=v;if(v==='cfg')for(const k of CFGC){CFGCAT=k[0];view='cfg';render()}else if(v==='rpt')for(const g of RGRP)for(const x of g[1]){RPT=x[0];render()}else render()}};
     S.pref.ini={o:[],x:[]};document.querySelector('#nav').dataset.k='';roda();S=eval('('+fx+')');S.org=S.org||{notes:[],rems:[],lists:[]};migrate(S);S.pref.ini={o:[],x:[]};roda();return[...__CHE]}""",FX))
    O={};pg=b.new_page(viewport={'width':24*K,'height':24*K});chave=lambda t:0
    for t in sorted(T):
        w,v=t.split('|',1)
        if re.search(r'(fill|stroke)=',v):print('pulado (cor própria):',v[:70]);continue
        pg.set_content(f'<body style="margin:0;background:#fff"><svg viewBox="0 0 24 24" width="{24*K}" height="{24*K}" fill="none" stroke="#000" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round" style="display:block">{v}</svg>')
        h=2166136261
        for ch in t:h=((h^ord(ch))*16777619)&0xffffffff
        n='';x=h
        while x:n='0123456789abcdefghijklmnopqrstuvwxyz'[x%36]+n;x//=36
        assert n not in O;O[n]=forma(pg.screenshot())
    b.close()
s=s.replace('/*CHEIOS*/const CHE={};/*FIM CHEIOS*/','/*CHEIOS*/const CHE='+json.dumps(O,separators=(',',':'))+';/*FIM CHEIOS*/');open(P,'w',encoding='utf-8').write(s);print(len(O),'ícones,',sum(map(len,O.values())),'letras')
