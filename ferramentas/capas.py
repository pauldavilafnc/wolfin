#!/usr/bin/env python3
"""Desenha as capas da Coleção Joannes (capas/<id>.webp, 600x900). Precisa de playwright e Pillow. Arte própria: lobo do app + cenas em SVG.
Assinatura da coleção: a listra dupla do agasalho do Joannes, a máscara do lobo no alto e o título em bloco."""
import os,sys,math,random,io,base64
from playwright.sync_api import sync_playwright
from PIL import Image
R=os.path.abspath(os.path.join(os.path.dirname(__file__),'..'));out=os.path.join(R,'capas');os.makedirs(out,exist_ok=True)
uri=lambda f:'data:image/%s;base64,'%('png' if f.endswith('png') else 'webp')+base64.b64encode(open(os.path.join(R,f),'rb').read()).decode()
P=lambda *a:' '.join(str(round(x,1)) if isinstance(x,(int,float)) else x for x in a)
def coin(x,y,r,c='#ffc83d',e='#c98a00',t='$',rot=0):return f'<g transform="translate({x} {y}) rotate({rot})"><ellipse rx="{r}" ry="{r}" fill="{e}" cy="{r*.13}"/><circle r="{r}" fill="{c}"/><circle r="{r*.76}" fill="none" stroke="{e}" stroke-width="{r*.09}"/><text text-anchor="middle" y="{r*.38}" font-family="Archivo Black" font-size="{r*1.05}" fill="{e}">{t}</text></g>'
random.seed(7)
def poco():
    s='<rect width="800" height="1200" fill="#1a0a05"/>';cx,cy=430,360
    for i in range(9):
        r=250+i*95;c=['#ffb067','#e8762c','#c4551a','#9a3d12','#752c0d','#54200a','#391607','#260e05','#1a0a05'][i]
        if i==0:continue
        s=f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{c}"/>'+s if False else s
    for i in range(8,0,-1):
        r=250+i*95;c=['','#e8762c','#c4551a','#9a3d12','#752c0d','#54200a','#391607','#260e05','#1a0a05'][i];s+=f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{c}"/>'
        n=14+i*2
        for k in range(n):
            a=(k+(i%2)/2)/n*math.tau;s+=f'<path d="M{P(cx+(r-95)*math.cos(a),cy+(r-95)*math.sin(a))}L{P(cx+r*math.cos(a),cy+r*math.sin(a))}" stroke="#1a0a05" stroke-opacity=".45" stroke-width="{4+i}"/>'
        s+=f'<circle cx="{cx}" cy="{cy}" r="{r-95}" fill="none" stroke="#1a0a05" stroke-opacity=".5" stroke-width="{5+i}"/>'
    s+=f'<circle cx="{cx}" cy="{cy}" r="250" fill="#ffe3b8"/><circle cx="{cx+95}" cy="{cy-110}" r="70" fill="#fff6e2"/><path d="M{cx-250} {cy+60}q60-40 120 0t120 0 120 0 130-20v210h-490z" fill="#ffd08f" clip-path="url(#b)"/><clipPath id="b"><circle cx="{cx}" cy="{cy}" r="250"/></clipPath>'
    return s
def poco2():
    s=''
    for x in(120,238):s+=f'<path d="M{x} 1200L{x+ (300-x)*.52+20} 560" stroke="#ffcf8a" stroke-width="20" stroke-linecap="round"/>'
    for i in range(8):
        t=i/8;y=1170-t*590;a=120+(300-120)*.52*t+20*t;b=238+(300-238)*.52*t+20*t;s+=f'<path d="M{P(a,y)}L{P(b,y)}" stroke="#ffcf8a" stroke-width="{17-t*7}" stroke-linecap="round"/>'
    return s
def mes():
    s='<rect width="800" height="1200" fill="#1746d1"/><rect width="800" height="1200" fill="url(#g)"/>'
    s+='<g transform="rotate(-7 400 400)"><rect x="70" y="120" width="720" height="640" rx="34" fill="#0b1f66" opacity=".5"/><rect x="50" y="96" width="720" height="640" rx="34" fill="#f4f7ff"/><path d="M50 130a34 34 0 0134-34h652a34 34 0 0134 34v76H50z" fill="#ff4d3d"/>'
    for x in(170,410,650):s+=f'<rect x="{x-11}" y="66" width="22" height="72" rx="11" fill="#0b1f66"/>'
    for i in range(28):
        x=84+(i%7)*95;y=228+(i//7)*120;d=i+1;ok=d<=9
        s+=f'<rect x="{x}" y="{y}" width="82" height="106" rx="14" fill="{"#dbe5ff" if ok else "#eceff7"}"/>'
        s+=(coin(x+41,y+53,30) if ok else f'<text x="{x+41}" y="{y+71}" text-anchor="middle" font-family="Archivo Black" font-size="46" fill="#c3cbe0">{d}</text>'+(f'<path d="M{x+16} {y+22}l50 62M{x+66} {y+22}l-50 62" stroke="#ff4d3d" stroke-width="10" stroke-linecap="round"/>' if d<24 else ''))
    return s+'</g>'
def onda():
    s='<rect width="800" height="1200" fill="#ffd166"/><circle cx="600" cy="270" r="170" fill="#ff8a3d"/>'
    for i in range(7):s+=f'<rect x="400" y="{205+i*32}" width="400" height="{4+i*2.6}" fill="#ffd166"/>'
    s+='<path d="M-20 520C120 380 210 330 330 430S520 640 640 560 780 440 840 460V1200H-20z" fill="#0b8f7a"/>'
    return s
def onda2():
    return '<path d="M-20 700C80 590 180 560 300 650S520 800 640 720 780 620 840 640V1200H-20z" fill="#076b5e"/><path d="M-20 700C80 590 180 560 300 650S520 800 640 720 780 620 840 640" fill="none" stroke="#c9fff2" stroke-width="16"/><path d="M-20 790C100 700 200 690 320 760S560 880 840 740V1200H-20z" fill="#04433d"/>'+coin(690,640,44,rot=14)+coin(110,612,34,rot=-18)
def pote():
    s='<rect width="800" height="1200" fill="#6d28d9"/>'
    for i in range(12):
        a=i/12*math.tau;s+=f'<path d="M430 420L{P(430+1100*math.cos(a),420+1100*math.sin(a))}L{P(430+1100*math.cos(a+.26),420+1100*math.sin(a+.26))}z" fill="#7c3aed"/>'
    return s
def pote2():
    s='<g transform="translate(70 470)"><rect x="34" y="-6" width="232" height="46" rx="16" fill="#ffcf4a"/><path d="M20 40h260c26 30 40 60 40 100v190a60 60 0 01-60 60H40a60 60 0 01-60-60V140c0-40 14-70 40-100z" fill="#cdbcff" fill-opacity=".34" stroke="#f3edff" stroke-width="9"/><clipPath id="p"><path d="M20 40h260c26 30 40 60 40 100v190a60 60 0 01-60 60H40a60 60 0 01-60-60V140c0-40 14-70 40-100z"/></clipPath><g clip-path="url(#p)">'
    for k,y in enumerate(range(360,170,-42)):
        for x in range(0,320,58):s+=coin(x+(29 if k%2 else 0),y,33,rot=random.randint(-30,30))
    s+='</g><path d="M8 130c2-26 10-44 22-58" stroke="#fff" stroke-width="12" stroke-linecap="round" fill="none" opacity=".8"/></g>'
    return s+coin(250,390,38,rot=20)+coin(150,300,30,rot=-14)
def tag(x,y,t,r,c,w=190,f='#fff'):return f'<g transform="translate({x} {y}) rotate({r})"><path d="M0-46h{w-40}l46 46-46 46H0a16 16 0 01-16-16v-60a16 16 0 0116-16z" fill="{c}"/><circle cx="{w-26}" r="10" fill="#4a0527"/><text x="{(w-46)/2}" y="17" text-anchor="middle" font-family="Archivo Black" font-size="46" fill="{f}">{t}</text></g>'
def compra():
    s='<rect width="800" height="1200" fill="#f0247a"/>'
    for i in range(16):s+=f'<circle cx="420" cy="400" r="{60+i*58}" fill="none" stroke="#c40f5c" stroke-width="22" opacity="{.9-i*.03}"/>'
    s+=tag(70,232,'SÓ HOJE',-14,'#ffe14d',270,'#4a0527')+tag(560,170,'-70%',12,'#4a0527')+tag(26,470,'QUERO',9,'#fff',230,'#c40f5c')+tag(590,470,'12x',-10,'#ffe14d',170,'#4a0527')
    s+='<g transform="translate(648 300) rotate(8)"><path d="M0 34C-46-6-24-44 0-18 24-44 46-6 0 34z" transform="scale(1.5)" fill="#fff"/></g>'
    return s
def habito():
    s='<rect width="800" height="1200" fill="#0a4f52"/>';cx,cy=420,400
    for i in range(30):
        a=-math.pi/2+i/30*math.tau;x,y=cx+330*math.cos(a),cy+330*math.sin(a);on=i<22
        s+=f'<circle cx="{P(x)}" cy="{P(y)}" r="29" fill="{"#2ee6c5" if on else "none"}" stroke="{"#2ee6c5" if on else "#2b8583"}" stroke-width="6"/>'+(f'<path d="M{P(x-13,y+1)}l9 10 17-20" stroke="#063b3d" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' if on else '')
    return s+f'<circle cx="{cx}" cy="{cy}" r="262" fill="#0f6e6d"/><circle cx="{cx}" cy="{cy}" r="262" fill="none" stroke="#2ee6c5" stroke-width="5" stroke-dasharray="3 17" stroke-linecap="round"/>'
def eco():
    s='<rect width="800" height="1200" fill="#ffd60a"/>'
    for (t,x,y,z) in (('SELIC',40,250,118),('CDI',470,215,96),('INFLAÇÃO',-30,398,128),('DÓLAR',430,540,110),('PIB',30,540,120)):s+=f'<text x="{x}" y="{y}" font-family="Anton" font-size="{z}" fill="#f0b800">{t}</text>'
    d='M-20 150C90 60 220 250 300 150S180 30 250 200 470 40 430 190 280 260 380 90 560 210 480 60 330 130 470 230 620 90 540 160'
    return s+f'<path d="{d}" fill="none" stroke="#17181c" stroke-width="17" stroke-linecap="round" stroke-linejoin="round"/><path d="M540 160C600 215 640 150 700 150H840" fill="none" stroke="#17181c" stroke-width="17"/>'
def broto():
    s='<rect width="800" height="1200" fill="#c6ee5a"/><circle cx="430" cy="380" r="310" fill="#eafcae"/>'
    for i in range(24):
        a=i/24*math.tau;s+=f'<path d="M{P(430+335*math.cos(a),380+335*math.sin(a))}L{P(430+ (395 if i%2 else 368)*math.cos(a),380+(395 if i%2 else 368)*math.sin(a))}" stroke="#7fb51c" stroke-width="13" stroke-linecap="round"/>'
    return s
def broto2():
    return '<g transform="translate(152 640)"><path d="M0 60C-4-40 4-120 0-230" stroke="#1d6b22" stroke-width="20" fill="none" stroke-linecap="round"/><path d="M0-110C-20-190-90-210-140-200-134-130-80-92 0-96z" fill="#2f9e36"/><path d="M0-180C10-270 80-310 150-300 150-220 90-164 0-164z" fill="#43c04a"/><path d="M0-110C-40-140-80-170-120-186M0-180C40-220 90-262 130-284" stroke="#1d6b22" stroke-width="6" fill="none"/></g>'+coin(152,700,96)
def predios():
    s='<rect width="800" height="1200" fill="#0d1330"/><circle cx="600" cy="210" r="96" fill="#ff5a4f"/>'
    H=[250,330,210,390,300,470,380,560]
    for i,h in enumerate(H):
        x=i*104-14;up=i==0 or h>=H[i-1];c='#23e08a' if up else '#ff5a4f';s+=f'<path d="M{x+46} {780-h-70}V{800}" stroke="{c}" stroke-width="7"/><rect x="{x}" y="{780-h}" width="92" height="{h+60}" rx="6" fill="{c}"/>'
        for r in range(int(h//52)):
            for q in range(3):s+=f'<rect x="{x+13+q*25}" y="{800-h+r*52}" width="15" height="25" rx="2" fill="#0d1330" opacity="{.62 if (r*3+q+i)%4 else .12}"/>'
    return s
def ilusao():
    s='<rect width="800" height="1200" fill="#15110a"/>';cx,cy=420,390
    for k in range(10):
        a0=k/10*math.tau;p=[];q=[]
        for j in range(60):
            r=j*17;a=a0+j*.085;p.append(P(cx+r*math.cos(a),cy+r*math.sin(a)));q.append(P(cx+r*math.cos(a+math.tau/20),cy+r*math.sin(a+math.tau/20)))
        s+=f'<path d="M{"L".join(p)}L{"L".join(reversed(q))}z" fill="#f7a80d"/>'
    return s
def ilusao2():
    g='<g transform="translate(640 610) rotate(12)">'+coin(0,0,104,'#ffe08a','#8a5200','₿')+'<path d="M-8-108l24 58-34 34 40 40-26 82" stroke="#15110a" stroke-width="13" fill="none" stroke-linejoin="round"/></g>'
    return g
#      id        título (linhas)                         lobo          x    y    alt  espelha cena       frente   faixa      tinta     listra
C=[('fundo',['SAINDO DO','FUNDO DO POÇO'],'apontando',250,110,700,0,poco,poco2,'#1a0a05','#fff1dc','#ff8a3d'),
('aperto',['O SALÁRIO ACABA','ANTES DO MÊS'],'preocupado',90,300,560,0,mes,None,'#0b1f66','#ffffff','#5fb4ff'),
('bico',['RENDA QUE','MUDA TODO MÊS'],'empolgado',110,170,560,0,onda,onda2,'#04433d','#fff4cf','#ffd166'),
('sobrou',['SOBROU UM','DINHEIRINHO.','E AGORA?'],'feliz',330,130,680,0,pote,pote2,'#2e1065','#ffffff','#ffcf4a'),
('cerebro',['POR QUE','A GENTE GASTA'],'pensativo',190,200,640,0,compra,None,'#4a0527','#ffffff','#ffe14d'),
('habito',['HÁBITOS','QUE FICAM'],'lembrete',110,210,600,0,habito,None,'#042f31','#e9fffa','#2ee6c5'),
('eco',['ECONOMIA','SEM ENROLAÇÃO'],'duvida',110,250,580,0,eco,None,'#17181c','#ffffff','#ffd60a'),
('inv1',['MEU PRIMEIRO','INVESTIMENTO'],'orgulhoso',180,240,590,0,broto,broto2,'#12401a','#f5ffd9','#c6ee5a'),
('acoes',['AÇÕES E FUNDOS','SEM MISTÉRIO'],'neutro',90,330,560,0,predios,None,'#070a1c','#ffffff','#23e08a'),
('cripto',['CRIPTOMOEDAS','SEM ILUSÃO'],'serio',40,240,590,0,ilusao,ilusao2,'#15110a','#fff3d6','#f7a80d')]
def html(i,c):
    id,tl,lobo,x,y,h,esp,cena,frente,faixa,tinta,li=c
    y0=748
    return f'''<!doctype html><meta charset=utf-8><style>*{{margin:0;box-sizing:border-box}}body{{width:800px;height:1200px;position:relative;overflow:hidden;background:{faixa}}}svg.c{{position:absolute;inset:0;width:800px;height:1200px}}
img.l{{position:absolute;left:{x}px;top:{y}px;height:{h}px;filter:drop-shadow(0 18px 26px rgb(0 0 0/.42))}}
.b{{position:absolute;left:0;right:0;top:{y0}px;bottom:0;background:{faixa};clip-path:polygon(0 54px,100% 0,100% 100%,0 100%)}}
.s{{position:absolute;left:-20px;right:-20px;height:15px;transform-origin:0 0;transform:rotate(-3.862deg)}}
h1{{position:absolute;left:56px;right:52px;bottom:92px;font:400 100px/1.17 Anton;color:{tinta};letter-spacing:.004em;white-space:nowrap}}h1 span{{display:block;width:max-content;transform-origin:0 100%}}
.t{{position:absolute;left:48px;top:44px;display:flex;align-items:center;gap:15px;padding:13px 24px 13px 15px;border-radius:99px;background:{faixa};color:{tinta};font:400 25px 'Archivo Black';letter-spacing:.13em}}.t i{{width:44px;height:44px;background:{tinta};-webkit-mask:url({uri('logo-mark.png')}) center/contain no-repeat}}
.n{{position:absolute;right:52px;bottom:44px;font:400 30px 'Archivo Black';color:{li}}}.a{{position:absolute;left:58px;bottom:46px;font:700 23px 'DM Sans';letter-spacing:.2em;color:{tinta};opacity:.86}}
.g{{position:absolute;inset:0;mix-blend-mode:soft-light;opacity:.5}}</style>
<svg class=c viewBox="0 0 800 1200"><defs><linearGradient id=g x2=0 y2=1><stop offset=0 stop-color="#3b82f6"/><stop offset=1 stop-color="#1746d1" stop-opacity=0 /></linearGradient></defs>{cena()}</svg><img class=l src="{uri('wolfin-home-'+lobo+'.webp')}">{f'<svg class=c viewBox="0 0 800 1200">{frente()}</svg>' if frente else ''}
<div class=b></div><div class=s style="top:{y0+34}px;background:{li}"></div><div class=s style="top:{y0+60}px;height:6px;background:{li}"></div>
<div class=t><i></i>JOANNES</div><h1>{''.join(f'<span>{x}</span>' for x in tl)}</h1><div class=a>COLEÇÃO APRENDER</div><div class=n>{i+1:02d}</div>
<svg class="c g"><filter id=n><feTurbulence type=fractalNoise baseFrequency=.8 numOctaves=2 /><feColorMatrix type=saturate values=0 /></filter><rect width=800 height=1200 filter="url(#n)"/></svg>
'''
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page(viewport={'width':800,'height':1200})
    for i,c in enumerate(C):
        if len(sys.argv)>1 and c[0] not in sys.argv[1:]:continue
        pg.set_content(html(i,c));pg.evaluate('document.fonts.ready');pg.wait_for_timeout(250);pg.evaluate("""()=>{const L=[...document.querySelectorAll('h1 span')];let z=266/L.length/1.15;L.forEach(e=>z=Math.min(z,100*692/e.offsetWidth));document.querySelector('h1').style.fontSize=z+'px'}""");im=Image.open(io.BytesIO(pg.screenshot())).convert('RGB').resize((600,900),Image.LANCZOS);im.save(os.path.join(out,c[0]+'.webp'),quality=82,method=6)
    b.close()
