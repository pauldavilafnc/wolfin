/* Joannes — modo offline.
   Estratégia: rede primeiro, sempre revalidando (nunca aparece arquivo velho quando há internet);
   se a rede falhar ou demorar demais, usa a última cópia guardada.
   Identificação dos caches: wallstreet::<escopo>::v<versão>  (ex.: wallstreet::/wallstreet/::v3).
   Este arquivo só cria, lê e apaga caches com essa identificação (e o nome antigo wallstreet-vN usado
   por versões anteriores deste app). Caches de outros projetos do mesmo domínio nunca são tocados.
   Não guarda dados financeiros (eles ficam no localStorage). */
const VERSAO = '48';
const ESCOPO = new URL(self.registration.scope).pathname;            // ex.: /wallstreet/
const PREFIXO = 'wallstreet::' + ESCOPO + '::';
const CACHE = PREFIXO + 'v' + VERSAO;
const LEGADO = /^wallstreet-v\d+$/;                                    // nome das versões antigas deste app
const meuCache = k => k.startsWith(PREFIXO) || LEGADO.test(k);
const ESSENCIAIS = ['index.html'];                                     // sem isso a instalação falha (e a versão atual continua valendo)
const OPCIONAIS = ['./', 'manifest.webmanifest', 'icon-192.png', 'logo-mark.png','app-ravenhall.webp', 'joannes-ebooks.js', 'joannes-leitor.js', 'joannes-notas.js', 'joannes-notas-tela.js', 'capas/fundo.webp', 'capas/aperto.webp', 'capas/bico.webp', 'capas/sobrou.webp', 'capas/cerebro.webp', 'capas/habito.webp', 'capas/eco.webp', 'capas/inv1.webp', 'capas/acoes.webp', 'capas/cripto.webp', 'fontes/lora.woff2', 'fontes/gelasio.woff2', 'fontes/crimson.woff2', 'fontes/crimson-negrito.woff2', 'fontes/bitter.woff2', 'fontes/dmsans.woff2', 'fontes/source.woff2', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png', 'favicon-32.png', 'favicon-48.png', 'badge-96.png', 'wolfin-boasvindas.js', 'wolfin-comprovante.js', 'wolfin-niveis.js', 'joannes-intro.mp4', 'wolfin-home-neutro.webp', 'wolfin-home-duvida.webp', 'wolfin-home-serio.webp', 'wolfin-home-preocupado.webp', 'wolfin-home-feliz.webp', 'wolfin-home-orgulhoso.webp', 'wolfin-home-apontando.webp', 'wolfin-home-lembrete.webp', 'wolfin-home-pensativo.webp', 'wolfin-home-empolgado.webp'];   // o MP4 (≈0,4 MB) já fica guardado: a intro em vídeo toca offline desde a 1ª abertura
/* v7.79: conteúdo esperado de cada arquivo (SHA-256 curto). Gerado por ferramentas/somas.py; não edite à mão. */
const SOMAS = {"manifest.webmanifest":"0030024e105e024b","icon-192.png":"ad14ebb5abb45e17","logo-mark.png":"ae60ad0a167acc70","app-ravenhall.webp":"ce36a339afc6d8e0","joannes-ebooks.js":"c4b1b3a39d77ae7b","joannes-leitor.js":"084df270e27b2195","joannes-notas.js":"121bf35674fcb9e6","joannes-notas-tela.js":"20808da564771b5e","capas/fundo.webp":"4437580fdba39a4b","capas/aperto.webp":"011f674792e2e3ae","capas/bico.webp":"3b3283570e497619","capas/sobrou.webp":"a81a0b494ce62f39","capas/cerebro.webp":"ef67959939b91e24","capas/habito.webp":"849c5e2fb45b7ac7","capas/eco.webp":"b37677c1ba71374b","capas/inv1.webp":"da8cf6a000c56d06","capas/acoes.webp":"a3880a37451b258d","capas/cripto.webp":"19cf1ff2f0e1f7ac","fontes/lora.woff2":"bc402f6360ce1d4a","fontes/gelasio.woff2":"0f295da5f61b8057","fontes/crimson.woff2":"79fb7cc6d88a62cb","fontes/crimson-negrito.woff2":"1d389a8dceacd4ab","fontes/bitter.woff2":"49a937019ccfbb80","fontes/dmsans.woff2":"a4f9b6341fdb974a","fontes/source.woff2":"58bc2b8d629e545a","icon-512.png":"0f558524b49bbdc3","icon-maskable-512.png":"cb6cee76af989883","apple-touch-icon.png":"60a1e7ad5e1501b5","favicon-32.png":"66f52e3e5ad138aa","favicon-48.png":"eac27158fd382a5e","badge-96.png":"0b026694437960ab","wolfin-boasvindas.js":"abc2f1a964125800","wolfin-comprovante.js":"cf943c3bae0bfa47","wolfin-niveis.js":"1f710bc3c579360a","joannes-intro.mp4":"144c4abf515ca3d7","wolfin-home-neutro.webp":"96eb16a4c6db5f45","wolfin-home-duvida.webp":"e8ec047a42c832ba","wolfin-home-serio.webp":"4e2191a41df766b1","wolfin-home-preocupado.webp":"46a05065ef4362e3","wolfin-home-feliz.webp":"df88292065abfc19","wolfin-home-orgulhoso.webp":"04cbee70b1c6e444","wolfin-home-apontando.webp":"a2da9647682a75bf","wolfin-home-lembrete.webp":"19f1ea748dd6772e","wolfin-home-pensativo.webp":"3e427c3abff2a433","wolfin-home-empolgado.webp":"6b69512603ec535b"};
const FIXO = /\.(webp|png|woff2)$/i;                                   // imagens e fontes: se conferem com SOMAS, abrem do aparelho sem esperar a rede
const ESPERA_REDE = 6000;                                              // rede lenta: depois disso usa a cópia guardada (e atualiza em segundo plano)
const meu = u => u.origin === location.origin && u.pathname.startsWith(ESCOPO);   // só arquivos deste app

const CONFERIDOS = '__conferidos';
async function soma(res) {
  try { return [...new Uint8Array(await crypto.subtle.digest('SHA-256', await res.arrayBuffer()))].slice(0, 8).map(x => x.toString(16).padStart(2, '0')).join(''); } catch (_) { return ''; }
}
let certosP = null;
async function fixa(r) {
  const u = new URL(r.url), nome = u.pathname.slice(ESCOPO.length);
  if (!FIXO.test(nome) || !SOMAS[nome]) return undefined;
  try {
    const c = await caches.open(CACHE);
    certosP = certosP || c.match(CONFERIDOS).then(x => x ? x.json() : []);
    return (await certosP).includes(nome) ? await c.match(nome, { ignoreSearch: true }) : undefined;
  } catch (_) { certosP = null; return undefined; }
}

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    try {
      const c = await caches.open(CACHE);
      for (const u of ESSENCIAIS) await c.add(new Request(u, { cache: 'reload' }));
      await c.put('./', (await c.match('index.html')).clone());          // mesma página: não baixa duas vezes
      const velhos = [];
      for (const k of await caches.keys()) if (k !== CACHE && meuCache(k)) velhos.push(await caches.open(k));
      const certos = [];
      await Promise.all(OPCIONAIS.filter(u => u !== './').map(async u => {
        try {
          for (const v of velhos) {                                    // não mudou desde a versão anterior: copia em vez de baixar
            const x = await v.match(u);
            if (x && await soma(x.clone()) === SOMAS[u]) { await c.put(u, x); certos.push(u); return; }
          }
          const res = await fetch(new Request(u, { cache: 'reload' }));
          if (!res.ok) return;
          const confere = await soma(res.clone()) === SOMAS[u];
          await c.put(u, res); if (confere) certos.push(u);
        } catch (_) { /* opcional: a rede entrega depois */ }
      }));
      await c.put(CONFERIDOS, new Response(JSON.stringify(certos)));
    } catch (erro) {
      await caches.delete(CACHE).catch(() => {});                      // não deixa cache pela metade; a versão anterior segue funcionando
      throw erro;
    }
    await self.skipWaiting();
  })());
});

/* Remove as versões antigas DESTE app (e o nome antigo wallstreet-vN). Roda ao ativar e de novo na primeira requisição:
   assim, mesmo que o worker antigo ainda termine uma gravação em segundo plano e recrie um cache velho, ele é limpo. */
let limpou = false;
async function limparAntigos() {
  try {
    const c = await caches.open(CACHE);
    if (!(await c.match('index.html'))) return;                        // só limpa as versões antigas se a nova está íntegra
    for (const k of await caches.keys()) if (k !== CACHE && meuCache(k)) await caches.delete(k);
  } catch (_) { /* limpar é opcional: nunca impede o app de funcionar */ }
}

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    await limparAntigos();
    await self.clients.claim();
  })());
});

async function guardada(r) {
  try {
    const c = await caches.open(CACHE);                                // só o cache DESTE app
    return (await c.match(r, { ignoreSearch: true })) || (r.mode === 'navigate' ? await c.match('index.html') : undefined);
  } catch (_) { return undefined; }
}

async function responder(e, r) {
  const pronta = r.mode !== 'navigate' && r.cache !== 'reload' && await fixa(r);
  if (pronta) return pronta;
  const rede = fetch(r, { cache: 'no-cache' }).then(res => {
    if (res.ok && res.type === 'basic') {
      const copia = res.clone();
      e.waitUntil(caches.open(CACHE).then(c => c.put(r, copia)).catch(() => {}));
    }
    return res;
  });
  e.waitUntil(rede.catch(() => {}));
  try {
    return await Promise.race([rede, new Promise(ok => setTimeout(async () => { const x = await guardada(r); if (x) ok(x); }, ESPERA_REDE))]);
  } catch (_) {
    return (await guardada(r)) || new Response('Sem conexão e sem cópia guardada deste arquivo.', { status: 503, statusText: 'Offline', headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }
}

/* Vídeo da intro (mp4/webm): o navegador pede trechos (Range). Baixa o arquivo inteiro uma vez, guarda no cache deste app e
   responde os trechos (206) a partir da cópia — assim a intro em vídeo também toca offline. Se não houver cópia nem rede, falha
   (a página então segue sem a intro). (A intro foi removida na v7.29; o tratamento fica pronto para a nova introdução.) */
const ehVideo = u => /\.(mp4|webm)$/i.test(u.pathname);
async function video(e, r) {
  const url = new URL(r.url).href;
  let c, cop;
  try { c = await caches.open(CACHE); cop = await c.match(url); } catch (_) { /* segue sem cache */ }
  if (!cop) {
    try {
      const res = await fetch(url, { cache: 'no-cache' });
      if (!res.ok || res.type !== 'basic') return res;
      cop = res;
      if (c) e.waitUntil(c.put(url, res.clone()).catch(() => {}));
    } catch (_) { return new Response('', { status: 503, statusText: 'Offline' }); }
  }
  const faixa = r.headers.get('range'), m = faixa && /^bytes=(\d*)-(\d*)$/.exec(faixa);
  if (!m) return cop;
  const buf = await cop.arrayBuffer(), total = buf.byteLength;
  let ini = m[1] === '' ? Math.max(0, total - Number(m[2])) : Number(m[1]);
  let fim = (m[1] === '' || m[2] === '') ? total - 1 : Math.min(Number(m[2]), total - 1);
  if (!(ini <= fim) || ini >= total) return new Response('', { status: 416, headers: { 'Content-Range': 'bytes */' + total } });
  return new Response(buf.slice(ini, fim + 1), { status: 206, headers: { 'Content-Type': cop.headers.get('Content-Type') || (/\.mp4$/i.test(url) ? 'video/mp4' : 'video/webm'), 'Content-Range': 'bytes ' + ini + '-' + fim + '/' + total, 'Content-Length': String(fim - ini + 1), 'Accept-Ranges': 'bytes' } });
}

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || !meu(new URL(r.url))) return;
  if (!limpou) { limpou = true; e.waitUntil(limparAntigos()); }
  e.respondWith(ehVideo(new URL(r.url)) ? video(e, r) : responder(e, r));
});
