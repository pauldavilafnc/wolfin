/* Joannes — leitor de comprovantes em PDF (v7.49).
   Carregado só quando o usuário toca em "Ler comprovante". Roda 100% no aparelho: nada é enviado para a internet
   e o arquivo não é guardado. Sem bibliotecas: usa o DecompressionStream do próprio navegador.
   Lê PDFs com texto (comprovantes de Pix e dos apps de banco). PDFs que são só imagem escaneada não têm texto para ler. */
(function(){
'use strict';
const L1=new TextDecoder('latin1');
async function inflate(u8){try{const ds=new DecompressionStream('deflate'),w=ds.writable.getWriter();w.write(u8).catch(()=>{});w.close().catch(()=>{});return new Uint8Array(await new Response(ds.readable).arrayBuffer())}catch(e){return null}}
const toStr=u8=>L1.decode(u8);

/* ---------- 1. estrutura do PDF ---------- */
async function parsePdf(buf){
  const u8=new Uint8Array(buf),T=toStr(u8),objs=new Map();
  const re=/(\d+)\s+(\d+)\s+obj\b/g;let m;const starts=[];
  while((m=re.exec(T)))starts.push([+m[1],m.index+m[0].length]);
  for(let k=0;k<starts.length;k++){
    const [num,a]=starts[k],end=T.indexOf('endobj',a),b=end<0?(k+1<starts.length?starts[k+1][1]:T.length):end;
    const body=T.slice(a,b),si=body.indexOf('stream');
    let dict=body,data=null;
    if(si>=0){dict=body.slice(0,si);let ds=a+si+6;if(u8[ds]===13)ds++;if(u8[ds]===10)ds++;let de=T.indexOf('endstream',ds);if(de<0)de=b;let e2=de;if(u8[e2-1]===10)e2--;if(u8[e2-1]===13)e2--;data=u8.subarray(ds,e2)}
    objs.set(num,{dict,raw:data,dec:undefined});
  }
  const dec=async o=>{if(o.dec!==undefined)return o.dec;if(!o.raw){o.dec=null;return null}
    const fm=/\/Filter\s*(\[[^\]]*\]|\/[A-Za-z0-9]+)/.exec(o.dict);let d=o.raw;
    if(fm){for(const f of fm[1].match(/\/[A-Za-z0-9]+/g)||[]){if(!d)break;
      if(f==='/FlateDecode'||f==='/Fl')d=await inflate(d);else if(f==='/ASCII85Decode'||f==='/A85')d=a85(d);else if(f==='/ASCIIHexDecode'||f==='/AHx')d=ahx(d);else d=null}}
    o.dec=d;return d};
  /* objetos comprimidos dentro de ObjStm */
  for(const [num,o] of [...objs]){
    if(!/\/Type\s*\/ObjStm/.test(o.dict))continue;
    const d=await dec(o);if(!d)continue;const s=toStr(d),n=+(/\/N\s+(\d+)/.exec(o.dict)||[])[1],first=+(/\/First\s+(\d+)/.exec(o.dict)||[])[1];
    if(!n||!first)continue;const nums=s.slice(0,first).trim().split(/\s+/).map(Number);
    for(let i=0;i<n;i++){const on=nums[i*2],off=nums[i*2+1],nx=i+1<n?nums[i*2+3]:s.length-first;if(!objs.has(on))objs.set(on,{dict:s.slice(first+off,first+nx),raw:null,dec:null})}
  }
  return {objs,dec};
}
function a85(u8){let s=toStr(u8);const e=s.indexOf('~>');if(e>=0)s=s.slice(0,e);s=s.replace(/^\s*<~/,'').replace(/\s+/g,'');const out=[];let g=[];
  for(const ch of s){if(ch==='z'&&!g.length){out.push(0,0,0,0);continue}const c=ch.charCodeAt(0)-33;if(c<0||c>84)continue;g.push(c);if(g.length===5){let v=0;for(const x of g)v=v*85+x;out.push((v>>>24)&255,(v>>>16)&255,(v>>>8)&255,v&255);g=[]}}
  if(g.length>1){const n=g.length;while(g.length<5)g.push(84);let v=0;for(const x of g)v=v*85+x;const b=[(v>>>24)&255,(v>>>16)&255,(v>>>8)&255,v&255];out.push(...b.slice(0,n-1))}
  return new Uint8Array(out)}
function ahx(u8){const s=toStr(u8).replace(/>.*$/s,'').replace(/[^0-9a-fA-F]/g,'');const o=[];for(let i=0;i<s.length;i+=2)o.push(parseInt(s.slice(i,i+2).padEnd(2,'0'),16));return new Uint8Array(o)}
const refs=s=>[...String(s||'').matchAll(/(\d+)\s+\d+\s+R\b/g)].map(x=>+x[1]);

/* ---------- 2. fontes (ToUnicode) ---------- */
const hx=h=>{let s='';for(let i=0;i+3<=h.length+1&&i<h.length;i+=4){s+=String.fromCharCode(parseInt(h.slice(i,i+4),16))}return s};
const nums=t=>[...String(t).matchAll(/-?\d+\.?\d*/g)].map(x=>+x[0]);
function arrAfter(P,dict,key){
  const i=dict.indexOf(key);if(i<0)return null;let rest=dict.slice(i+key.length);
  const m=/^\s*(\d+)\s+\d+\s+R/.exec(rest);if(m){const o=P.objs.get(+m[1]);if(!o)return null;rest=o.dict}
  const j=rest.indexOf('[');if(j<0)return null;let d=0,k=j;for(;k<rest.length;k++){if(rest[k]==='[')d++;else if(rest[k]===']'){d--;if(!d)break}}
  return rest.slice(j+1,k);
}
function widthsOf(P,f){
  const out={};
  const d=/\/DescendantFonts\s*(\[[^\]]*\]|\d+\s+\d+\s+R)/.exec(f.dict);
  if(d){const id=refs(d[1])[0];const df=id!=null?P.objs.get(id):null;const dd=df?df.dict:f.dict;
    const dw=/\/DW\s+(-?\d+\.?\d*)/.exec(dd);out.dw=dw?+dw[1]:1000;out.cid=true;out.wm=new Map();
    const wa=arrAfter(P,dd,'/W');
    if(wa){const t=wa.match(/\[[^\]]*\]|-?\d+\.?\d*/g)||[];for(let i=0;i<t.length;){const c=+t[i];if(t[i+1]&&t[i+1][0]==='['){nums(t[i+1]).forEach((w,k)=>out.wm.set(c+k,w));i+=2}else{const c2=+t[i+1],w=+t[i+2];for(let x=c;x<=c2&&x-c<70000;x++)out.wm.set(x,w);i+=3}}}
  }else{
    const fc=/\/FirstChar\s+(\d+)/.exec(f.dict);out.first=fc?+fc[1]:0;const wa=arrAfter(P,f.dict,'/Widths');out.arr=wa?nums(wa):null;out.mw=500;
  }
  return out;
}
async function cmapOf(P,fontObj){
  const f=P.objs.get(fontObj);if(!f)return null;const W=widthsOf(P,f);
  const tu=/\/ToUnicode\s+(\d+)\s+\d+\s+R/.exec(f.dict);if(!tu)return {simple:true,W};
  const o=P.objs.get(+tu[1]);const d=o&&await P.dec(o);if(!d)return {simple:true,W};const s=toStr(d);
  const map=new Map();let w=1;
  const cs=/begincodespacerange\s*<([0-9a-fA-F]+)>/.exec(s);if(cs)w=Math.max(1,cs[1].length/2);
  for(const b of s.matchAll(/beginbfchar([\s\S]*?)endbfchar/g))for(const p of b[1].matchAll(/<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]*)>/g)){map.set(parseInt(p[1],16),hx(p[2]));w=Math.max(w,p[1].length/2)}
  for(const b of s.matchAll(/beginbfrange([\s\S]*?)endbfrange/g)){
    for(const p of b[1].matchAll(/<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>\s*(<[0-9a-fA-F]*>|\[[^\]]*\])/g)){
      const lo=parseInt(p[1],16),hi=parseInt(p[2],16);w=Math.max(w,p[1].length/2);
      if(p[3][0]==='<'){const base=hx(p[3].slice(1,-1));for(let c=lo;c<=hi&&c-lo<65536;c++){const ch=base.slice(0,-1)+String.fromCharCode(base.charCodeAt(base.length-1)+(c-lo));map.set(c,ch)}}
      else{const arr=[...p[3].matchAll(/<([0-9a-fA-F]*)>/g)];for(let c=lo;c<=hi&&c-lo<arr.length;c++)map.set(c,hx(arr[c-lo][1]))}}}
  return {map,w,W};
}
const dictFonts=s=>{const out={};for(const m of String(s).matchAll(/\/([^\s\/<>\[\]()]+)\s+(\d+)\s+\d+\s+R/g))out[m[1]]=+m[2];return out};
function resourcesOf(P,pg){
  let d=pg.dict,hop=0;
  while(d&&hop++<6){
    const r=/\/Resources\s*(\d+)\s+\d+\s+R/.exec(d);if(r){const ro=P.objs.get(+r[1]);return ro?ro.dict:''}
    const i=d.indexOf('/Resources');if(i>=0)return d.slice(i);
    const par=/\/Parent\s+(\d+)\s+\d+\s+R/.exec(d);d=par&&P.objs.get(+par[1])?P.objs.get(+par[1]).dict:null}
  return '';
}
function fontsOfPage(P,pg){
  const res=resourcesOf(P,pg);let fd='';
  const r=/\/Font\s*(\d+)\s+\d+\s+R/.exec(res);
  if(r){const o=P.objs.get(+r[1]);fd=o?o.dict:''}else{const i=res.indexOf('/Font');if(i>=0){const j=res.indexOf('<<',i);if(j>=0){let depth=0,k=j;for(;k<res.length;k++){if(res.startsWith('<<',k)){depth++;k++}else if(res.startsWith('>>',k)){depth--;k++;if(!depth){k++;break}}}fd=res.slice(j,k)}}}
  return dictFonts(fd);
}

/* ---------- 3. conteúdo da página -> texto ---------- */
function tokens(s){
  const out=[];let i=0;const n=s.length;
  while(i<n){
    const c=s[i];
    if(c==='%'){while(i<n&&s[i]!=='\n'&&s[i]!=='\r')i++;continue}
    if(c<=' '){i++;continue}
    if(c==='('){let d=1,j=i+1,r='';while(j<n&&d>0){const x=s[j];
        if(x==='\\'){const y=s[j+1];if(y==='n')r+='\n';else if(y==='r')r+='\r';else if(y==='t')r+='\t';else if(y==='b')r+='\b';else if(y==='f')r+='\f';else if(y>='0'&&y<='7'){let o=y;if(s[j+2]>='0'&&s[j+2]<='7'){o+=s[j+2];j++;if(s[j+2]>='0'&&s[j+2]<='7'){o+=s[j+2];j++}}r+=String.fromCharCode(parseInt(o,8)&255)}else if(y==='\n'||y==='\r'){}else r+=y;j+=2;continue}
        if(x==='(')d++;else if(x===')'){d--;if(!d){j++;break}}r+=x;j++}
      out.push({t:'s',v:r});i=j;continue}
    if(c==='<'&&s[i+1]!=='<'){const j=s.indexOf('>',i);const h=s.slice(i+1,j<0?n:j).replace(/\s+/g,'');out.push({t:'h',v:h});i=j<0?n:j+1;continue}
    if(c==='<'||c==='>'){i+=2;continue}
    if(c==='['){out.push({t:'['});i++;continue}
    if(c===']'){out.push({t:']'});i++;continue}
    if(c==='/'){let j=i+1;while(j<n&&!/[\s\/<>\[\]()%]/.test(s[j]))j++;out.push({t:'n',v:s.slice(i+1,j)});i=j;continue}
    let j=i;while(j<n&&!/[\s\/<>\[\]()%]/.test(s[j]))j++;if(j===i){i++;continue}
    const w=s.slice(i,j);out.push(/^[+-]?(\d+\.?\d*|\.\d+)$/.test(w)?{t:'d',v:parseFloat(w)}:{t:'o',v:w});i=j}
  return out;
}
function decodeStr(tok,font){
  const hexOf=tok.t==='h'?tok.v:[...tok.v].map(ch=>(ch.charCodeAt(0)&255).toString(16).padStart(2,'0')).join('');
  const cid=!!(font&&font.map),w=cid?(font.w||1):1,codes=[];let text='';
  for(let i=0;i<hexOf.length;i+=w*2){const code=parseInt(hexOf.slice(i,i+w*2).padEnd(w*2,'0'),16);codes.push(code);
    if(cid){const ch=font.map.get(code);if(ch!==undefined)text+=ch}else text+=String.fromCharCode(code)}
  return {text,codes};
}
function glyphW(font,code){
  const W=font&&font.W;if(!W)return 500;
  if(W.cid){const v=W.wm.get(code);return v!==undefined?v:(W.dw||1000)}
  if(W.arr){const v=W.arr[code-(W.first||0)];if(v!==undefined&&v>0)return v}
  return W.mw||500;
}
function pageText(content,fonts){
  const tk=tokens(content);let stack=[],arr=null,font=null,size=10,sx=1,lmx=0,lmy=0,curx=0,lastEnd=null,lastY=null,lead=0,out='';
  const show=tok=>{
    const d=decodeStr(tok,font);if(!d.codes.length)return;
    const ef=Math.max(0.1,size*Math.abs(sx)),thr=Math.max(1.5,0.4*ef);
    if(lastY!==null&&Math.abs(lmy-lastY)>thr)out+='\n';
    else if(lastEnd!==null&&out&&curx-lastEnd>0.18*ef&&!/\s$/.test(out)&&!/^\s/.test(d.text))out+=' ';
    out+=d.text;let adv=0;for(const c of d.codes)adv+=glyphW(font,c);
    curx+=adv/1000*ef;lastEnd=curx;lastY=lmy;
  };
  for(const t of tk){
    if(t.t==='[')arr=[];
    else if(t.t===']'){stack.push({t:'a',v:arr||[]});arr=null}
    else if(arr&&t.t!=='o')arr.push(t);
    else if(t.t==='o'){
      const op=t.v,v=stack,dn=v.filter(x=>x.t==='d').map(x=>x.v);
      if(op==='BT'){sx=1;lmx=0;lmy=0;curx=0;lastEnd=null}
      else if(op==='Tf'){const nm=v.find(x=>x.t==='n');font=nm?fonts[nm.v]:null;if(dn.length)size=dn[dn.length-1]||size}
      else if(op==='Tm'&&dn.length>=6){const [a,b,,,e,f]=[dn[dn.length-6],dn[dn.length-5],dn[dn.length-4],dn[dn.length-3],dn[dn.length-2],dn[dn.length-1]];sx=Math.hypot(a,b)||1;lmx=e;lmy=f;curx=e}
      else if((op==='Td'||op==='TD')&&dn.length>=2){const tx=dn[dn.length-2],ty=dn[dn.length-1];lmx+=tx*sx;lmy+=ty*sx;curx=lmx;if(op==='TD')lead=-ty}
      else if(op==='TL'&&dn.length)lead=dn[dn.length-1];
      else if(op==='T*'){lmy-=(lead||size)*sx;curx=lmx}
      else if(op==='Tj'){const s=v[v.length-1];if(s&&(s.t==='s'||s.t==='h'))show(s)}
      else if(op==="'"||op==='"'){lmy-=(lead||size)*sx;curx=lmx;const s=v[v.length-1];if(s&&(s.t==='s'||s.t==='h'))show(s)}
      else if(op==='TJ'){const a=v[v.length-1];if(a&&a.t==='a')for(const e of a.v){if(e.t==='d')curx-=e.v/1000*size*Math.abs(sx);else if(e.t==='s'||e.t==='h')show(e)}}
      stack=[];
    }else stack.push(t);
  }
  return out;
}
async function extractText(buf){
  const P=await parsePdf(buf);let text='';
  const pages=[...P.objs.entries()].filter(([,o])=>/\/Type\s*\/Page\b(?!s)/.test(o.dict));
  const fcache=new Map();
  for(const [,pg] of pages.slice(0,6)){
    const fonts={},fm=fontsOfPage(P,pg);
    for(const k of Object.keys(fm)){const id=fm[k];if(!fcache.has(id))fcache.set(id,await cmapOf(P,id));fonts[k]=fcache.get(id)}
    const cm=/\/Contents\s*(\[[^\]]*\]|\d+\s+\d+\s+R)/.exec(pg.dict);let cs=[];
    if(cm)cs=refs(cm[1]);
    let pt='';
    for(const id of cs){const o=P.objs.get(id);if(!o)continue;const d=await P.dec(o);if(d)pt+=pageText(toStr(d),fonts)+'\n'}
    text+=pt+'\n';
  }
  return text.replace(/[ \t]+/g,' ').replace(/ ?\n ?/g,'\n').replace(/\n{3,}/g,'\n\n').trim();
}

/* ---------- 4. texto -> campos da despesa ---------- */
const MES={janeiro:1,jan:1,fevereiro:2,fev:2,'março':3,marco:3,mar:3,abril:4,abr:4,maio:5,mai:5,junho:6,jun:6,julho:7,jul:7,agosto:8,ago:8,setembro:9,set:9,outubro:10,out:10,novembro:11,nov:11,dezembro:12,dez:12};
const p2=n=>String(n).padStart(2,'0');
const dValid=(y,m,d)=>{if(y<100)y+=2000;if(y<2000||y>2100||m<1||m>12||d<1||d>31)return null;const t=new Date(Date.UTC(y,m-1,d));return t.getUTCMonth()===m-1&&t.getUTCDate()===d?y+'-'+p2(m)+'-'+p2(d):null};
function datesIn(line){
  const r=[];let m;
  const a=/(?<!\d)(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4}|\d{2})(?!\d)/g;while((m=a.exec(line))){const v=dValid(+m[3],+m[2],+m[1]);if(v)r.push(v)}
  const b=/(?<!\d)(\d{4})-(\d{2})-(\d{2})(?!\d)/g;while((m=b.exec(line))){const v=dValid(+m[1],+m[2],+m[3]);if(v)r.push(v)}
  const c=/(?<!\d)(\d{1,2})\s*(?:de\s+)?([A-Za-zçÇ]{3,9})\.?\s*(?:de\s+)?(\d{4})/g;while((m=c.exec(line))){const mo=MES[m[2].toLowerCase()];if(mo){const v=dValid(+m[3],mo,+m[1]);if(v)r.push(v)}}
  return r;
}
const brl=s=>Math.round(parseFloat(s.replace(/\./g,'').replace(',','.'))*100);
function titulo(s){s=s.trim();if(s&&s===s.toUpperCase()&&/[A-ZÀ-Ü]{3}/.test(s))s=s.toLowerCase().replace(/(^|[\s\-\/])([a-zà-ü])/g,(x,p,c)=>p+c.toUpperCase()).replace(/\b(Da|De|Do|Das|Dos|E)\b/g,w=>w.toLowerCase());return s}
const limpa=s=>s.replace(/\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g,'').replace(/\b\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2}\b/g,'').replace(/[*•]{2,}[\d.\-*•]*/g,'').replace(/\s+/g,' ').replace(/^[\s:\-–|]+|[\s:\-–|]+$/g,'').trim();
function campos(text){
  const lines=text.split('\n').map(x=>x.trim()).filter(Boolean),res={},falta=[];
  /* valor */
  const neg=/saldo|limite|tarifa|taxa|desconto|juros|multa|iof/i,lab=/(valor( pago| total| da transfer[eê]ncia| do pagamento| da compra| a pagar| final)?|total( pago| a pagar)?|quantia|pagamento de)/i;
  const AM=/(?:R\$\s*)?(\d{1,3}(?:\.\d{3})*,\d{2}|\d+,\d{2})(?!\d)/;
  let best=null;const pago=/valor (pago|total|da transfer[eê]ncia|do pagamento|da compra|final)|total pago|pago:?\s*R?\$?/i;
  for(const rx of [pago,lab]){for(let i=0;i<lines.length&&!best;i++){const ln=lines[i];if(neg.test(ln)||!rx.test(ln))continue;
    let m=/R\$\s*(\d{1,3}(?:\.\d{3})*,\d{2}|\d+,\d{2})/.exec(ln)||(lab.test(ln)&&AM.exec(ln.slice(ln.search(lab))));
    if(!m&&lines[i+1]&&!neg.test(lines[i+1]))m=AM.exec(lines[i+1]);
    if(m){const c=brl(m[1]);if(c>0)best=c}}if(best)break}
  if(!best){for(const ln of lines){if(neg.test(ln))continue;const m=/R\$\s*(\d{1,3}(?:\.\d{3})*,\d{2}|\d+,\d{2})/.exec(ln);if(m){const c=brl(m[1]);if(c>0){best=c;break}}}}
  if(best)res.c=best;else falta.push('valor');
  /* data */
  const dl=/(data|realizad|efetivad|pago em|paga em|pagamento|transa[cç][aã]o|hor[aá]rio)/i,dv=/vencimento|vence/i;let dt=null;
  for(let i=0;i<lines.length&&!dt;i++){if(dv.test(lines[i])||!dl.test(lines[i]))continue;const d=datesIn(lines[i]);if(d.length)dt=d[0];else if(lines[i+1]){const e=datesIn(lines[i+1]);if(e.length)dt=e[0]}}
  if(!dt)for(const ln of lines){if(dv.test(ln))continue;const d=datesIn(ln);if(d.length){dt=d[0];break}}
  if(!dt)for(const ln of lines){const d=datesIn(ln);if(d.length){dt=d[0];break}}
  if(dt)res.dt=dt;else falta.push('data');
  /* descrição */
  const dlab=/^(?:nome (?:do )?(?:favorecido|recebedor|destinat[aá]rio|benefici[aá]rio)|favorecido|destinat[aá]rio|recebedor|benefici[aá]rio|estabelecimento|raz[aã]o social|nome fantasia|pago a|pagar a|para|loja|comerciante)\s*:?\s*(.*)$/i;
  let ds='';
  {const k=lines.findIndex(l=>/^(destino|favorecido|para quem)\s*:?$/i.test(l));if(k>=0)for(let j=k+1;j<Math.min(lines.length,k+5)&&!ds;j++){const m=/^nome(?: (?:do )?(?:favorecido|recebedor|destinat[aá]rio))?\s*:?\s*(.*)$/i.exec(lines[j]);if(m){let v=limpa(m[1]);if(!v&&lines[j+1])v=limpa(lines[j+1]);if(v&&/[A-Za-zÀ-ÿ]{2}/.test(v))ds=v}}}
  for(let i=0;i<lines.length&&!ds;i++){const m=dlab.exec(lines[i]);if(!m)continue;if(/^(loja|comerciante|para|pago a|pagar a)\s+\S/i.test(lines[i])&&!/:/.test(lines[i]))continue;let v=limpa(m[1]);const nx=lines[i+1]||'',nxLab=dlab.test(nx)&&(/:/.test(nx)||!/^(loja|comerciante|para|pago a|pagar a)\s+\S/i.test(nx));if(!v&&nx&&!nxLab)v=limpa(nx);if(v&&/[A-Za-zÀ-ÿ]{2}/.test(v)&&!/^(nome|cpf|cnpj|institui|ag[eê]ncia|conta|chave)/i.test(v))ds=v}
  if(!ds){const skip=/^(destino|origem|favorecido|detalhes|dados)\b|comprovante|banco|pix|transfer|pagamento|valor|data|hor[aá]rio|protocolo|autentica|id da|conta|ag[eê]ncia|cpf|cnpj|institui|r\$|\d{4,}/i;ds=(lines.find(l=>l.length>=4&&/[A-Za-zÀ-ÿ]{4}/.test(l)&&!skip.test(l))||'');ds=limpa(ds)}
  ds=titulo(ds).slice(0,60);if(ds)res.d=ds;else falta.push('descrição');
  /* forma de pagamento e categoria (palpites; o usuário confere) */
  const T=text.toLowerCase();
  if(/\bpix\b/.test(T))res.pay='Pix';else if(/cart[aã]o de cr[eé]dito|\bcr[eé]dito\b/.test(T))res.pay='Cartão de crédito';else if(/cart[aã]o de d[eé]bito|\bd[eé]bito\b/.test(T))res.pay='Cartão de débito';else if(/dinheiro|esp[eé]cie/.test(T))res.pay='Dinheiro/Espécie';
  const K=[['Alimentação',/mercado|supermercado|padaria|restaurante|lanchonete|pizzaria|ifood|a[cç]ougue|hortifruti|bar |caf[eé]/],['Transporte',/uber|99 ?pop|posto|combust[ií]vel|estacionamento|ped[aá]gio|metr[oô]|[oô]nibus/],['Saúde',/farm[aá]cia|drogaria|cl[ií]nica|hospital|laborat[oó]rio|consulta|dentista/],['Educação',/escola|faculdade|curso|universidade|col[eé]gio|livraria/],['Casa',/energia|[aá]gua|luz|g[aá]s|aluguel|condom[ií]nio|internet|telefone|m[oó]veis/],['Tecnologia',/eletr[oô]nic|inform[aá]tica|software|assinatura|app store|google play/],['Roupas',/roupa|moda|cal[cç]ados|vestu[aá]rio|sapato/],['Lazer',/cinema|teatro|ingresso|show|streaming|netflix|spotify|viagem|hotel/],['Cuidados pessoais',/sal[aã]o|barbearia|est[eé]tica|cosm[eé]tic|perfumaria/]];
  const base=(res.d||'')+' '+T;for(const [c,r] of K)if(r.test(base.toLowerCase())){res.cat=c;break}
  /* pagamento concluído? só marca quando o texto confirma; agendado/pendente/boleto sem confirmação ficam para o usuário decidir */
  const conf=/comprovante de (pagamento|transfer|pix)|pagamento (realizado|efetuado|conclu|confirmado|aprovado|feito)|transfer[eê]ncia (realizada|efetuada|conclu|enviada)|pix (enviado|realizado|efetuado)|compra aprovada|pago com sucesso|realizad[oa] com sucesso|efetivad[oa] com sucesso/i,
    nao=/agendad|agendamento|ser[aá] (realizad|efetivad|debitad|processad)|programad|pendente|em processamento|processando|aguardando|em an[aá]lise|n[aã]o (foi |ser[aá] )?(realizad|efetivad|conclu|processad)|negad|recusad|falh|cancelad|estornad/i;
  res.pago=conf.test(T)&&!nao.test(T);
  return {campos:res,falta};
}
async function lerPdf(file){
  try{
    if(!file)return {ok:false,erro:'sem-arquivo'};
    const buf=await file.arrayBuffer();const h=new Uint8Array(buf.slice(0,5));
    if(String.fromCharCode(...h)!=='%PDF-')return {ok:false,erro:'nao-pdf'};
    if(buf.byteLength>8*1024*1024)return {ok:false,erro:'grande'};
    const text=await Promise.race([extractText(buf),new Promise(r=>setTimeout(()=>r(null),15000))]);
    if(text===null)return {ok:false,erro:'tempo'};
    if(text.replace(/\s/g,'').length<12)return {ok:false,erro:'sem-texto'};
    const r=campos(text);return {ok:true,text,campos:r.campos,falta:r.falta};
  }catch(e){return {ok:false,erro:'falha'}}
}
/* v7.51 — imagens (PNG/JPG/WEBP) por OCR sob demanda. O motor (pasta ocr/, tesseract.js + dados em português) só é baixado aqui,
   roda num Web Worker (a tela não trava) e depois fica guardado pelo cache do app. Nada é enviado para fora. */
const OCR_DIR='ocr/';let _ocrJs=null;
function ocrLoad(){if(window.Tesseract)return Promise.resolve();if(_ocrJs)return _ocrJs;
  _ocrJs=new Promise((ok,no)=>{const sc=document.createElement('script');sc.src=OCR_DIR+'tesseract.min.js';sc.async=true;sc.onload=()=>window.Tesseract?ok():no(new Error('x'));sc.onerror=()=>{_ocrJs=null;no(new Error('x'))};document.head.appendChild(sc)});return _ocrJs}
/* reduz a imagem (lado maior 1800px), tons de cinza e contraste simples: menos memória e leitura mais rápida no celular */
async function prepImg(file){
  let bmp;try{bmp=await createImageBitmap(file)}catch(e){return null}
  const m=1800,k=Math.min(1,m/Math.max(bmp.width,bmp.height)),w=Math.max(1,Math.round(bmp.width*k)),h=Math.max(1,Math.round(bmp.height*k));
  const cv=document.createElement('canvas');cv.width=w;cv.height=h;const cx=cv.getContext('2d',{willReadFrequently:true});cx.fillStyle='#fff';cx.fillRect(0,0,w,h);cx.drawImage(bmp,0,0,w,h);try{bmp.close()}catch(e){}
  try{const id=cx.getImageData(0,0,w,h),d=id.data;let lo=255,hi=0;for(let i=0;i<d.length;i+=4){const g=(d[i]*299+d[i+1]*587+d[i+2]*114)/1000;d[i]=d[i+1]=d[i+2]=g;if(g<lo)lo=g;if(g>hi)hi=g}
    const sp=Math.max(1,hi-lo);for(let i=0;i<d.length;i+=4){const v=Math.max(0,Math.min(255,(d[i]-lo)*255/sp));d[i]=d[i+1]=d[i+2]=v}cx.putImageData(id,0,0)}catch(e){}
  return cv}
async function lerImagem(file,opt){
  const prog=opt&&opt.onProgress;
  if(file.size>15*1024*1024)return {ok:false,erro:'grande-img'};
  try{await ocrLoad()}catch(e){return {ok:false,erro:'sem-ocr'}}
  const cv=await prepImg(file);if(!cv)return {ok:false,erro:'img-invalida'};
  let wk=null;
  const job=(async()=>{
    wk=await window.Tesseract.createWorker('por',1,{workerPath:OCR_DIR+'worker.min.js',corePath:OCR_DIR,langPath:OCR_DIR,gzip:!window.__OCR_RAW,workerBlobURL:false,cacheMethod:'none',logger:m=>{if(prog&&m&&typeof m.progress==='number'&&m.status==='recognizing text')prog(Math.round(m.progress*100))}});
    const r=await wk.recognize(cv);return r&&r.data&&r.data.text||''})();
  try{
    const text=await Promise.race([job,new Promise(r=>setTimeout(()=>r(null),90000))]);
    if(text===null)return {ok:false,erro:'tempo'};
    if(text.replace(/\s/g,'').length<12)return {ok:false,erro:'sem-texto-img'};
    const r=campos(text);return {ok:true,text,campos:r.campos,falta:r.falta,ocr:true};
  }catch(e){return {ok:false,erro:'falha'}}
  finally{job.then(()=>{},()=>{}).then(()=>{if(wk)wk.terminate().catch(()=>{})});cv.width=cv.height=0}
}
async function ler(file,opt){
  try{
    if(!file)return {ok:false,erro:'sem-arquivo'};
    if(/^image\/(png|jpe?g|webp)$/i.test(file.type||'')||/\.(png|jpe?g|webp)$/i.test(file.name||''))return await lerImagem(file,opt);
    return await lerPdf(file);
  }catch(e){return {ok:false,erro:'falha'}}
}
window.WolfinComprovante={ler,_campos:campos,_texto:extractText};
})();
