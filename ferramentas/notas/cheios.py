"""Converte os ícones de traço das telas de notas (tracos.json) em formas cheias e grava em joannes-notas-tela.js, entre as marcas ICONES.
Motivo: muitos traços (stroke) juntos fazem o WebView do Android repetir pedaços da tela. Uso: python3 ferramentas/notas/cheios.py (precisa de Playwright e OpenCV)."""
import json,os,re,cv2,numpy as np
from playwright.sync_api import sync_playwright
A=os.path.dirname(os.path.abspath(__file__));R=os.path.join(A,'..','..');T=json.load(open(os.path.join(A,'tracos.json'),encoding='utf-8'));K=100;O={}
def forma(png):
    g=cv2.imdecode(np.frombuffer(png,np.uint8),0);_,b=cv2.threshold(g,127,255,cv2.THRESH_BINARY_INV);cs,_=cv2.findContours(b,cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE);d=''
    for c in cs:
        if cv2.contourArea(c)<400:continue
        q=cv2.approxPolyDP(c,3,True)[:,0,:];f=lambda v:('%.2f'%(v/K)).rstrip('0').rstrip('.')
        d+='M'+'L'.join(f(x)+' '+f(y) for x,y in q)+'z'
    return d
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page(viewport={'width':24*K,'height':24*K})
    for k,v in T.items():
        for cheio in((0,1) if k in('coracao','alfinete') else (0,)):
            pg.set_content(f'<body style="margin:0;background:#fff"><svg viewBox="0 0 24 24" width="{24*K}" height="{24*K}" fill="{"#000" if cheio else "none"}" stroke="#000" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" style="display:block">{v}</svg>');O[k+('C' if cheio else '')]=forma(pg.screenshot())
    b.close()
P=os.path.join(R,'joannes-notas-tela.js');s=open(P,encoding='utf-8').read();s,n=re.subn(r'/\*ICONES\*/.*?/\*FIM\*/',lambda m:'/*ICONES*/'+json.dumps(O,separators=(',',':'))+'/*FIM*/',s,flags=re.S);assert n==1;open(P,'w',encoding='utf-8').write(s);print(len(O),'ícones,',sum(map(len,O.values())),'letras')
