#!/usr/bin/env python3
"""Monta a pasta nativo/www (cópia do site + ponte nativa) e ajusta o projeto Android gerado pelo Capacitor.
Uso: python3 nativo/preparar.py www      (antes do 'cap add android')
     python3 nativo/preparar.py android  <versionCode> <versionName>   (depois do 'cap add android')
Qualquer padrão não encontrado ABORTA o build (melhor falhar alto do que gerar um app quebrado em silêncio)."""
import os,re,shutil,sys
RAIZ=os.path.abspath(os.path.join(os.path.dirname(__file__),'..'));NAT=os.path.join(RAIZ,'nativo')
def die(m):print('ERRO:',m);sys.exit(1)
def sub1(txt,old,new,qual):
    if old not in txt:die('não achei: '+qual)
    return txt.replace(old,new,1)
def fazer_www():
    www=os.path.join(NAT,'www');shutil.rmtree(www,ignore_errors=True);os.makedirs(www)
    ign=('tests','scripts','nativo','.github','.git','LEIA-ME.md','tests.zip')
    for n in os.listdir(RAIZ):
        if n in ign or n.startswith('.'):continue
        p=os.path.join(RAIZ,n)
        if os.path.isfile(p):shutil.copy(p,www)
    ix=os.path.join(www,'index.html');h=open(ix,encoding='utf-8').read()
    h=sub1(h,'<head>','<head><script src="wolfin-nativo.js"></script>','<head> do index.html')
    # notícias: no app instalado o arquivo embutido ficaria velho; busca a versão atual publicada
    h=sub1(h,"const NEWS_URL='noticias.json'","const NEWS_URL='https://pauldavilafnc.github.io/wolfin/noticias.json'",'NEWS_URL')
    h=sub1(h,"connect-src 'self' https://pauldavilafnc.github.io/wolfin-blog/;","connect-src 'self' https://pauldavilafnc.github.io/wolfin-blog/ https://pauldavilafnc.github.io/wolfin/noticias.json;",'CSP connect-src')
    open(ix,'w',encoding='utf-8').write(h);print('www pronto:',len(os.listdir(www)),'arquivos')
def android(vc,vn):
    from PIL import Image
    A=os.path.join(NAT,'android');res=os.path.join(A,'app','src','main','res')
    g=os.path.join(A,'app','build.gradle');t=open(g).read()
    t,n1=re.subn(r'versionCode \d+','versionCode '+vc,t,1);t,n2=re.subn(r'versionName "[^"]*"','versionName "'+vn+'"',t,1)
    if not(n1 and n2):die('versionCode/versionName no build.gradle')
    open(g,'w').write(t)
    mf=os.path.join(A,'app','src','main','AndroidManifest.xml');m=open(mf).read()
    if 'screenOrientation' not in m:m=sub1(m,'<activity','<activity android:screenOrientation="portrait"','<activity no manifest')
    open(mf,'w').write(m)
    # ícone: remove o ícone adaptativo padrão e usa o do Wolfin (PNG em cada densidade)
    for d in os.listdir(res):
        if d.startswith('mipmap-anydpi'):shutil.rmtree(os.path.join(res,d))
    ic=Image.open(os.path.join(RAIZ,'icon-maskable-512.png')).convert('RGBA')
    for d,s in {'mdpi':48,'hdpi':72,'xhdpi':96,'xxhdpi':144,'xxxhdpi':192}.items():
        pasta=os.path.join(res,'mipmap-'+d);os.makedirs(pasta,exist_ok=True)
        for f in('ic_launcher.png','ic_launcher_round.png','ic_launcher_foreground.png'):ic.resize((s,s),Image.LANCZOS).save(os.path.join(pasta,f))
    # tela de abertura: fundo azul-marinho do Wolfin com o ícone ao centro
    ic2=Image.open(os.path.join(RAIZ,'icon-512.png')).convert('RGBA').resize((220,220),Image.LANCZOS)
    for raiz,_,fs in os.walk(res):
        for f in fs:
            if f=='splash.png':
                im=Image.open(os.path.join(raiz,f));bg=Image.new('RGBA',im.size,(3,11,34,255))
                k=max(1,min(im.size)//4);ic3=ic2.resize((k,k),Image.LANCZOS);bg.paste(ic3,((im.size[0]-k)//2,(im.size[1]-k)//2),ic3);bg.convert('RGB').save(os.path.join(raiz,f))
    st=os.path.join(res,'values','styles.xml');s=open(st).read()
    s=sub1(s,'<style name="AppTheme.NoActionBar" parent="Theme.AppCompat.DayNight.NoActionBar">','<style name="AppTheme.NoActionBar" parent="Theme.AppCompat.DayNight.NoActionBar">\n        <item name="android:statusBarColor">#030B22</item>\n        <item name="android:navigationBarColor">#030B22</item>','tema AppTheme.NoActionBar')
    open(st,'w').write(s);print('projeto Android ajustado: v',vn,'(',vc,')')
if __name__=='__main__':
    a=sys.argv[1:] or ['']
    if a[0]=='www':fazer_www()
    elif a[0]=='android' and len(a)==3:android(a[1],a[2])
    else:die('uso: preparar.py www | android <versionCode> <versionName>')
  
