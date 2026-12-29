/* Wolfin · ponte nativa (Android/Capacitor). Só faz algo DENTRO do app instalado; no site/PWA não tem efeito algum.
   Resolve o que o WebView do Android não faz sozinho: baixar arquivos (backup, imagem do resumo, lembrete .ics),
   compartilhar arquivos e abrir links externos. Se algo falhar, o app continua funcionando como antes. */
(function(){'use strict';
/* 0) o WebView mostra um ícone "play" cinza enquanto o vídeo da intro carrega: troca por um quadro azul-marinho do mesmo tom do app */
try{var POSTER='data:image/gif;base64,R0lGODlhAQABAIAAAAMLIgAAACH5BAAAAAAALAAAAAABAAEAAAICRAEAOw==';
 var pst=function(v){if(v&&v.tagName==='VIDEO'&&!v.getAttribute('poster'))v.setAttribute('poster',POSTER)};
 new MutationObserver(function(ms){ms.forEach(function(m){m.addedNodes.forEach(function(n){if(n.nodeType===1){pst(n);if(n.querySelectorAll)n.querySelectorAll('video').forEach(pst)}})})}).observe(document,{childList:true,subtree:true});
 var cv=document.createElement.bind(document);document.createElement=function(t){var e=cv.apply(document,arguments);if(String(t).toLowerCase()==='video')pst(e);return e}}catch(e){}
function nativo(C){window.__OCR_RAW=1; /* v7.76: no APK o modelo do leitor de imagens vai sem .gz */
var FS,SH,BR;function pl(n){return (C.Plugins&&C.Plugins[n])||(C.registerPlugin&&C.registerPlugin(n))} /* v7.73: no app real só existe Plugins; registerPlugin é do pacote JS, que não usamos */
FS=pl('Filesystem');SH=pl('Share');BR=pl('Browser');if(!FS||!SH||!BR)return;
function nome(n){return String(n||'wolfin').replace(/[^\w.\- ]+/g,'_').slice(0,80)||'wolfin'}
function b64(blob){return new Promise(function(ok,no){var r=new FileReader();r.onload=function(){var s=String(r.result);ok(s.slice(s.indexOf(',')+1))};r.onerror=function(){no(r.error)};r.readAsDataURL(blob)})}
async function gravar(blob,fn){var d=await b64(blob);var r=await FS.writeFile({path:'wolfin/'+nome(fn),data:d,directory:'CACHE',recursive:true});return r.uri}
async function compartilhar(blob,fn,titulo){var uri=await gravar(blob,fn);await SH.share({title:titulo||nome(fn),files:[uri],dialogTitle:titulo||'Salvar ou enviar'})}
function toast(m){try{if(typeof window.toast==='function')window.toast(m)}catch(e){}}
/* 0b) botão Voltar do celular (MainActivity chama): mesma trilha da seta do app. false = já está no Início, o Android guarda o app */
window.jnVoltar=function(){try{var l=document.getElementById('lock'),s=history.state;if(l&&!l.hidden)return false;if(s&&s.jn&&(s.ov||s.d>0)){history.back();return true}}catch(e){}return false};
/* 1) "baixar" (link com download + blob:) → abre a folha de compartilhar do Android (Salvar em arquivos, Drive, WhatsApp...) */
/* a política de segurança (CSP) não deixa a página ler blob: com fetch; por isso guardamos o próprio arquivo quando o endereço é criado */
var BL={},mk0=URL.createObjectURL,rv0=URL.revokeObjectURL;
URL.createObjectURL=function(o){var u=mk0.call(URL,o);if(o instanceof Blob)BL[u]=o;return u};
URL.revokeObjectURL=function(u){delete BL[u];return rv0.call(URL,u)};
var click0=HTMLAnchorElement.prototype.click;
HTMLAnchorElement.prototype.click=function(){var a=this;
 if(a.hasAttribute('download')&&/^blob:/.test(a.href||'')){
  var bl=BL[a.href];(bl?Promise.resolve(bl):fetch(a.href).then(function(r){return r.blob()})).then(function(b){return compartilhar(b,a.getAttribute('download'))}).catch(function(e){if(!(e&&/cancel/i.test(String(e.message||e))))toast('Não foi possível salvar o arquivo.')});return}
 return click0.apply(this,arguments)};
/* 2) navegator.share com arquivos (o WebView não tem) */
try{navigator.canShare=function(d){return !!d&&(!!d.files||!!d.text||!!d.url||!!d.title)};
 navigator.share=async function(d){d=d||{};
  if(d.files&&d.files.length){var f=d.files[0];try{await compartilhar(f,f.name,d.title)}catch(e){if(e&&/cancel/i.test(String(e.message||e))){var x=new Error('cancelado');x.name='AbortError';throw x}throw e}return}
  await SH.share({title:d.title,text:d.text,url:d.url})}}catch(e){}
/* 3) window.open de links externos → navegador do sistema */
var open0=window.open;
window.open=function(u){try{if(/^https?:\/\//i.test(String(u||''))){BR.open({url:String(u)});return null}}catch(e){}return open0.apply(window,arguments)};
}
/* o Capacitor injeta a ponte dele no início da página; se ainda não chegou, espera um pouco (máx. ~4 s) */
var tent=0;(function tenta(){var C=window.Capacitor;if(C&&C.isNativePlatform&&C.isNativePlatform()){nativo(C);return}if(!C&&++tent<80)setTimeout(tenta,50)})();
})();
