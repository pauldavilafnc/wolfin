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
    ign=('icone-app.png','tests','scripts','nativo','.github','.git','LEIA-ME.md','tests.zip')
    for n in os.listdir(RAIZ):
        if n in ign or n.startswith('.'):continue
        p=os.path.join(RAIZ,n)
        if os.path.isfile(p):shutil.copy(p,www)
    for d in('capas','fontes'):shutil.copytree(os.path.join(RAIZ,d),os.path.join(www,d))  # ebooks (v7.77)
    # leitor de imagens (OCR): só o que o app usa. O modelo vai sem .gz porque o empacotador do Android mexe em arquivos .gz
    import gzip
    od=os.path.join(www,'ocr');os.makedirs(od)
    for n in('tesseract.min.js','worker.min.js','tesseract-core-simd-lstm.wasm.js','tesseract-core-lstm.wasm.js'):shutil.copy(os.path.join(RAIZ,'ocr',n),od)
    with gzip.open(os.path.join(RAIZ,'ocr','por.traineddata.gz')) as e,open(os.path.join(od,'por.traineddata'),'wb') as s_:shutil.copyfileobj(e,s_)
    ix=os.path.join(www,'index.html');h=open(ix,encoding='utf-8').read()
    h=sub1(h,'<head>','<head><script src="wolfin-nativo.js"></script>','<head> do index.html')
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
    # atualização por dentro do app: plugin nativo + permissão para abrir o instalador do Android
    base=os.environ.get('JOANNES_UPD_BASE') or 'https://github.com/pauldavilafnc/wolfin/releases'  # a variável só é usada no teste do emulador
    pj=os.path.join(A,'app','src','main','java','app','wolfin','controle');ma=os.path.join(pj,'MainActivity.java')
    j=open(os.path.join(NAT,'Atualizador.java'),encoding='utf-8').read();open(os.path.join(pj,'Atualizador.java'),'w',encoding='utf-8').write(sub1(j,'@@BASE@@',base,'@@BASE@@ no Atualizador.java'))
    for f in('Auto','Avisos','Painel','LeitorBanco','Leitor','Notas'):shutil.copy(os.path.join(NAT,f+'.java'),os.path.join(pj,f+'.java'))  # automações (v7.76)
    for d in('layout','drawable','xml'):
        os.makedirs(os.path.join(res,d),exist_ok=True)
        for f in os.listdir(os.path.join(NAT,'res',d)):shutil.copy(os.path.join(NAT,'res',d,f),os.path.join(res,d,f))
    os.makedirs(os.path.join(res,'drawable-xxxhdpi'),exist_ok=True);shutil.copy(os.path.join(RAIZ,'badge-96.png'),os.path.join(res,'drawable-xxxhdpi','ic_aviso.png'))
    shutil.copy(os.path.join(NAT,'Copia.java'),os.path.join(pj,'Copia.java'))  # backup automático
    k=open(ma).read();k=sub1(k,'extends BridgeActivity {}','extends BridgeActivity {\n    @Override\n    public void onCreate(android.os.Bundle b) {\n        registerPlugin(Atualizador.class);\n        registerPlugin(Copia.class);\n        registerPlugin(Auto.class);\n        registerPlugin(Leitor.class);\n        registerPlugin(Notas.class);\n        super.onCreate(b);\n        // letra do sistema: o app acompanha até 150%; acima disso a barra e os valores não caberiam (v7.80)\n        android.webkit.WebSettings w = getBridge().getWebView().getSettings();\n        if (w.getTextZoom() > 150) w.setTextZoom(150);\n        // Voltar do celular: volta uma tela dentro do app; na tela inicial, vai para segundo plano (v7.77)\n        getOnBackPressedDispatcher().addCallback(this, new androidx.activity.OnBackPressedCallback(true) {\n            @Override\n            public void handleOnBackPressed() {\n                if (getBridge() == null || getBridge().getWebView() == null) { moveTaskToBack(true); return; }\n                getBridge().getWebView().evaluateJavascript("window.jnVoltar?window.jnVoltar():false", r -> { if (!"true".equals(r)) moveTaskToBack(true); });\n            }\n        });\n    }\n}','MainActivity');open(ma,'w').write(k)
    if 'REQUEST_INSTALL_PACKAGES' not in m:m=sub1(m,'<application','<uses-permission android:name="android.permission.REQUEST_INSTALL_PACKAGES" />\n    <application','<application no manifest')
    for x in('POST_NOTIFICATIONS','RECEIVE_BOOT_COMPLETED'):m=sub1(m,'<application','<uses-permission android:name="android.permission.%s" />\n    <application'%x,'<application no manifest')
    m=sub1(m,'<application','<queries><intent><action android:name="android.intent.action.MAIN" /><category android:name="android.intent.category.LAUNCHER" /></intent><intent><action android:name="android.intent.action.TTS_SERVICE" /></intent></queries>\n    <application','<application no manifest')
    m=sub1(m,'</activity>',''.join('<intent-filter><action android:name="android.intent.action.SEND" /><category android:name="android.intent.category.DEFAULT" /><data android:mimeType="%s" /></intent-filter>'%t for t in('application/pdf','image/*','text/plain'))+'</activity>','</activity> no manifest')
    m=sub1(m,'</application>','''<receiver android:name=".Avisos" android:exported="false"><intent-filter><action android:name="android.intent.action.BOOT_COMPLETED" /><action android:name="android.intent.action.MY_PACKAGE_REPLACED" /><action android:name="android.intent.action.TIME_SET" /></intent-filter></receiver>
    <receiver android:name=".Painel" android:label="Joannes: saldo" android:exported="false"><intent-filter><action android:name="android.appwidget.action.APPWIDGET_UPDATE" /></intent-filter><meta-data android:name="android.appwidget.provider" android:resource="@xml/painel_info" /></receiver>
    <service android:name=".LeitorBanco" android:label="Joannes: rascunhos do banco" android:permission="android.permission.BIND_NOTIFICATION_LISTENER_SERVICE" android:exported="false"><intent-filter><action android:name="android.service.notification.NotificationListenerService" /></intent-filter></service>
    </application>''','</application> no manifest')
    # cópia do Android na conta Google continua ligada, mas sem o banco das fotos das notas: passaria do limite de 25 MB e o Android pararia de copiar tudo (v7.82)
    if 'fullBackupContent' in m or 'dataExtractionRules' in m:die('o manifest já tem regras de cópia: confira antes')
    m=sub1(m,'<application','<application android:fullBackupContent="@xml/copia_antiga" android:dataExtractionRules="@xml/copia_regras"','<application (cópia)')
    if base.startswith('http://'):m=sub1(m,'<application','<application android:usesCleartextTraffic="true"','<application (teste)')
    open(mf,'w').write(m)
    if '<cache-path' not in open(os.path.join(res,'xml','file_paths.xml')).read():die('file_paths.xml sem cache-path')
    # ícone: a logo oficial (icone-app.png), igual à enviada pelo Paul. Adaptativo (Android 8+) e PNG para Androids antigos
    lg=Image.open(os.path.join(RAIZ,'icone-app.png')).convert('RGBA')
    bb=lg.split()[3].point(lambda v:255 if v>200 else 0).getbbox();l,t,r_,b_=bb;cx,cy=(l+r_)/2,(t+b_)/2;lado=max(r_-l,b_-t)
    def quadro(tam,frac):  # logo centralizada num quadro tam×tam; o quadradinho ocupa 'frac' do quadro
        k=tam*frac/lado;w=max(1,int(lg.size[0]*k));im=lg.resize((w,w),Image.LANCZOS);q=Image.new('RGBA',(tam,tam),(0,0,0,0))
        q.paste(im,(int(tam/2-cx*k),int(tam/2-cy*k)),im);return q
    for d,s_ in {'mdpi':48,'hdpi':72,'xhdpi':96,'xxhdpi':144,'xxxhdpi':192}.items():
        pasta=os.path.join(res,'mipmap-'+d);os.makedirs(pasta,exist_ok=True)
        for f in('ic_launcher.png','ic_launcher_round.png'):quadro(s_,0.92).save(os.path.join(pasta,f))
    for d,s_ in {'mdpi':108,'hdpi':162,'xhdpi':216,'xxhdpi':324,'xxxhdpi':432}.items():
        pasta=os.path.join(res,'mipmap-'+d);quadro(s_,0.70).save(os.path.join(pasta,'ic_launcher_foreground.png'))
    for d in os.listdir(res):
        if d.startswith('mipmap-anydpi'):shutil.rmtree(os.path.join(res,d))
    ad=os.path.join(res,'mipmap-anydpi-v26');os.makedirs(ad)
    xml='<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n    <background android:drawable="@color/ic_launcher_background"/>\n    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>\n</adaptive-icon>\n'
    for f in('ic_launcher.xml','ic_launcher_round.xml'):open(os.path.join(ad,f),'w').write(xml)
    open(os.path.join(res,'values','ic_launcher_background.xml'),'w').write('<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#0340BA</color>\n</resources>\n')
    for f in os.listdir(os.path.join(res,'drawable-v24')) if os.path.isdir(os.path.join(res,'drawable-v24')) else []:
        if f=='ic_launcher_foreground.xml':os.remove(os.path.join(res,'drawable-v24',f))
    if os.path.isfile(os.path.join(res,'drawable','ic_launcher_background.xml')):os.remove(os.path.join(res,'drawable','ic_launcher_background.xml'))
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
         
