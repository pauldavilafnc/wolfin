/** Leitor dos ebooks do Joannes. O motor de páginas (motor.ts, frases.ts, tipos.ts, voz.ts) veio do Ravenhall; barra, painéis e ligação com o app são daqui.
 *  Carregado só ao abrir um livro. O app entrega o livro e guarda tudo em S.el: { p: preferências, l: { livro: [seção, letra] }, m: marcas }. */
import css from './leitor.css';
import { epub, type Ebook, type Fontes } from './epub';
import { idiomaDe } from './frases';
import { Motor, temRealce, type Situacao } from './motor';
import { android } from './nativo';
import { arrumarPrefs, CORES_DESTAQUE, FONTES, lugarDaPagina, paginaDe, PAPEIS, PREFS_PADRAO, totalDeLetras, type CorDestaque, type Indice, type LivroAberto, type Lugar, type Marca, type Papel, type PrefsLeitor } from './tipos';
import { Narrador, temVoz } from './voz';

interface Guardado { p?: Partial<PrefsLeitor>; l?: Record<string, [number, number]>; m?: Marca[]; d?: number }
interface Casa {
  livro: Ebook; fontes: Fontes; html(t: string): string; lugar: Lugar;
  /** Sempre o objeto vivo do app. */ dados(): Guardado; salvar(): void;
  capitulo(k: number): void; terminar(): void; sair(): void; folha(titulo: string, html: string): void; fecharFolha(): void; aviso(t: string, ms?: number): void; ia: ((trecho: string) => void) | null;
}
const E = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const I = (d: string, cheio = false) => `<svg viewBox="0 0 24 24" fill="${cheio ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const IC = { voltar: '<path d="M15 5l-7 7 7 7"/>', busca: '<circle cx="11" cy="11" r="6.500"/><path d="M16 16l4 4"/>', marca: '<path d="M7 4h10v16l-5-4-5 4z"/>', lista: '<path d="M9 6h11M9 12h11M9 18h11M4.500 6h.01M4.500 12h.01M4.500 18h.01"/>', lapis: '<path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3"/>', som: '<path d="M4 10v4h3l5 4V6L7 10zM16 9a4 4 0 010 6M18.500 6.500a8 8 0 010 11"/>', visual: '<path d="M4 18L9 6l5 12M5.700 14h6.600M15 18l3-7 3 7M16 16h4"/>', cheia: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', play: '<path d="M8 5l11 7-11 7z"/>', pausa: '<path d="M8 5v14M16 5v14"/>', ant: '<path d="M17 6l-8 6 8 6zM6 6v12"/>', prox: '<path d="M7 6l8 6-8 6zM18 6v12"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', lixo: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>' };
const escura = (h: string) => { const n = parseInt(h.slice(1), 16); return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 < 110; };
const limpo = (t: string) => Array.from(t, (c) => { const d = c.normalize('NFD')[0].toLowerCase(); return d.length === c.length ? d : c; }).join('');

/** Fibras do papel, desenhadas uma vez (do Ravenhall). */
function fibras(t = 256) {
  const c = document.createElement('canvas'); c.width = c.height = t; const g = c.getContext('2d')!; let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 900; i++) { const x = r() * t, y = r() * t, a = r() * 7, l = 6 + r() * 26; g.strokeStyle = `rgb(110 80 40 / ${.03 + r() * .08})`; g.lineWidth = .6 + r(); for (const dx of [0, -t]) for (const dy of [0, -t]) { g.beginPath(); g.moveTo(x + dx, y + dy); g.quadraticCurveTo(x + dx + Math.cos(a) * l * .5 + r() * 5, y + dy + Math.sin(a) * l * .5, x + dx + Math.cos(a) * l, y + dy + Math.sin(a) * l); g.stroke(); } }
  return c.toDataURL('image/png');
}
let papel = '';
function preparar() { if (papel) return; const e = document.createElement('style'); e.textContent = css; document.head.append(e); papel = fibras(); }

function montar(o: Casa): LivroAberto {
  const b = o.livro, partes = [`<div class="lcapa"><img src="capas/${b.id}.webp" alt="Capa: ${E(b.t)}" width="600" height="900"></div>`,
    ...b.c.map(([t, c], i) => `<p class="lcap">Capítulo ${i + 1}</p><h1>${E(t)}</h1><div class="lfx"></div>${o.html(c)}`),
    `<p class="lcap">Fim do livro</p><h1>De onde vieram as informações</h1><div class="lfx"></div><ul>${b.f.filter((k) => o.fontes[k]).map((k) => `<li><span data-fora="${E(o.fontes[k][1])}" role="link">${E(o.fontes[k][0])}</span></li>`).join('')}</ul><p>Conferido em dezembro de 2026. Taxas e regras mudam.</p><p>Conteúdo educativo, não é recomendação de investimento.</p>`];
  const textos = partes.map((h) => { const d = document.createElement('div'); d.innerHTML = h; return d.textContent ?? ''; });
  const secoes = textos.map((t, i) => ({ h: String(i), parte: 0, n: t.length }));
  const indice: Indice = { secoes, total: totalDeLetras(secoes), sumario: [...b.c.map(([t], i) => ({ t, nivel: 0, s: i + 1, c: 0 })), { t: 'De onde vieram as informações', nivel: 0, s: partes.length - 1, c: 0 }] };
  return { formato: 'epub', indice, async pintar(el, s) { el.className = 'conteudo'; el.innerHTML = partes[s]; const im = el.querySelector('img'); if (im) await im.decode().catch(() => 0); }, limpar(el) { el.replaceChildren(); }, texto: async (s) => textos[s], corrido: async (s) => textos[s], ancora: async () => null, fechar() { /* nada preso */ } };
}

export function abrir(o: Casa) {
  preparar(); const b = o.livro, livro = montar(o), { indice } = livro, n = indice.secoes.length;
  const G = () => o.dados(); let prefs = arrumarPrefs({ ...PREFS_PADRAO, ...G().p }), lugar = o.lugar, pagina = 1, menu = false, relogio = 0, sel: ReturnType<Motor['selecao']> = null, fim = false, morto = false, volta: Lugar | null = null, cheia = false, aberta = '', trava: { release(): Promise<void> } | null = null;
  const R = document.createElement('div'); R.id = 'jl'; R.setAttribute('role', 'dialog'); R.setAttribute('aria-label', `Lendo ${b.t}`);
  const temCheia = !!android || !!document.documentElement.requestFullscreen;
  const bt = (a: string, ic: string, t: string) => `<button type="button" data-jl="${a}">${I(ic)}<span>${t}</span></button>`;
  R.innerHTML = `<div class="jl-papel" aria-hidden="true"></div><div class="jl-palco" lang="pt-BR" role="document" aria-label="Texto de ${E(b.t)}"></div>
<div class="jl-rodape"><span></span><span></span><i></i></div><div class="jl-escuro" aria-hidden="true"></div>
<div class="jl-topo"><button type="button" class="r" data-jl="sair" aria-label="Sair do livro">${I(IC.voltar)}</button><div><b>${E(b.t)}</b><small>Coleção Joannes</small></div><button type="button" class="r" data-jl="busca" aria-label="Buscar no livro">${I(IC.busca)}</button><button type="button" class="r" data-jl="marcar" aria-pressed="false" aria-label="Marcar esta página">${I(IC.marca)}</button></div>
<div class="jl-baixo"><label class="jl-regua"><span></span><input type="range" min="1" max="${indice.total}" aria-label="Ir para a página"><span></span></label><div class="jl-botoes">${bt('indice', IC.lista, 'Índice')}${bt('marcas', IC.lapis, 'Marcas')}${temVoz() ? bt('ouvir', IC.som, 'Ouvir') : ''}${bt('visual', IC.visual, 'Visual')}${temCheia ? bt('cheia', IC.cheia, 'Tela cheia') : ''}</div></div>
<div class="jl-voz" role="group" aria-label="Leitura em voz alta" hidden><button type="button" data-jl="vozaj" aria-label="Ajustar a voz"></button><button type="button" data-jl="vozant" aria-label="Frase anterior">${I(IC.ant)}</button><button type="button" class="p" data-jl="vozpl"></button><button type="button" data-jl="vozprox" aria-label="Próxima frase">${I(IC.prox)}</button><button type="button" data-jl="vozfim" aria-label="Parar de ouvir">${I(IC.x)}</button></div>
<button type="button" class="jl-ficha" hidden></button><div class="jl-sel" role="toolbar" aria-label="Trecho selecionado" hidden></div>`;
  const q = <T extends HTMLElement>(s: string) => R.querySelector<T>(s)!, palco = q('.jl-palco'), ficha = q<HTMLButtonElement>('.jl-ficha'), regua = q<HTMLInputElement>('.jl-regua input'), barraVoz = q('.jl-voz'), barraSel = q('.jl-sel');
  document.body.append(R); document.body.classList.add('lendo');

  /* aparência */
  const vestir = () => {
    const p = PAPEIS[(prefs.papel in PAPEIS ? prefs.papel : 'papel') as Exclude<Papel, 'proprio'>], noite = escura(p.fundo);
    // só liga e desliga o que é da aparência: 'pronto' (que mostra o texto), 'com-menu' e 'com-voz' pertencem a outras partes
    for (const [k, v] of [['noite', noite], ['textura', prefs.textura && prefs.papel !== 'noite'], ['sombra', prefs.sombra]] as const) R.classList.toggle(k, v); R.dataset.virada = prefs.virada;
    for (const [k, v] of Object.entries({ '--l-fundo': p.fundo, '--l-tinta': p.tinta, '--l-fonte': FONTES.find((f) => f.id === prefs.fonte)!.css, '--l-tam': `${prefs.tamanho}px`, '--l-linhas': String(prefs.linhas), '--l-par': `${prefs.paragrafos}em`, '--l-alinhar': prefs.alinhar === 'justificado' ? 'justify' : 'left', '--l-hifen': prefs.hifen ? 'auto' : 'manual', '--lc': b.cor[1], '--textura': `url("${papel}")` })) R.style.setProperty(k, v);
    q('.jl-escuro').style.opacity = String((100 - prefs.brilho) / 110); q('.jl-escuro').style.display = prefs.brilho < 100 ? '' : 'none';
  };
  const guardar = () => { clearTimeout(relogio); relogio = 0; const g = G(); (g.l ??= {})[b.id] = [lugar.s, lugar.c]; o.salvar(); };
  const depois = () => { clearTimeout(relogio); relogio = window.setTimeout(guardar, 1200); };
  const mudar = (p: Partial<PrefsLeitor>) => { prefs = arrumarPrefs({ ...prefs, ...p }); const g = G(), pp: Record<string, unknown> = {}; for (const k of ['fonte', 'tamanho', 'linhas', 'alinhar', 'papel', 'brilho', 'virada', 'textura', 'hifen', 'vozRitmo', 'voz'] as const) pp[k] = prefs[k]; g.p = pp as Partial<PrefsLeitor>; motor.congelar(); vestir(); void motor.aplicar(prefs); voz?.ajustar(prefs.vozRitmo, prefs.voz); pintarFolha(); depois(); };
  const abreMenu = (v: boolean) => { menu = v; R.classList.toggle('com-menu', v); for (const e of ['.jl-topo', '.jl-baixo']) q(e).inert = !v; ficha.hidden = ficha.dataset.k === 'dica' ? true : ficha.hidden; };

  /* marcas */
  const marcas = () => (G().m ??= []).filter((m) => m.livroId === b.id).sort((x, y) => x.s - y.s || x.c - y.c);
  const daPagina = () => marcas().find((m) => m.tipo === 'marcador' && m.pagina === pagina);
  const trocarMarcas = (f: (l: Marca[]) => Marca[]) => { const g = G(); g.m = f(g.m ?? []).slice(-400); motor.marcar(marcas()); o.salvar(); rodape(); };
  const nova = (p: Partial<Marca>): Marca => ({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), livroId: b.id, tipo: 'marcador', s: lugar.s, c: lugar.c, f: lugar.c, texto: '', nota: '', cor: 'amarelo', favorito: false, pagina, criadoEm: Date.now(), ...p });
  const marcar = async () => { const m = daPagina(); if (m) trocarMarcas((l) => l.filter((x) => x.id !== m.id)); else { const t = (await livro.texto(lugar.s)).slice(lugar.c, lugar.c + 120).replace(/\s+/g, ' ').trim(); trocarMarcas((l) => [...l, nova({ texto: t || 'Capa' })]); o.aviso('Página marcada'); } };
  const destacar = (cor: CorDestaque) => { if (!sel) return; const s = sel; trocarMarcas((l) => [...l.filter((m) => !(m.livroId === b.id && m.tipo === 'destaque' && m.s === s.s && m.c < s.f && m.f > s.c)), nova({ tipo: 'destaque', s: s.s, c: s.c, f: s.f, texto: s.texto.replace(/\s+/g, ' ').slice(0, 400), cor, pagina: paginaDe(indice, 'epub', { s: s.s, c: s.c }) })]); soltarSel(); };

  /* rodapé e régua */
  const capDe = (l: Lugar) => { let t = ''; for (const i of indice.sumario) if (i.s <= l.s) t = i.t; return l.s ? t : b.t; };
  const rodape = () => {
    const [a, d] = Array.from(R.querySelectorAll<HTMLElement>('.jl-rodape span')); a.textContent = capDe(lugar); d.textContent = `${pagina} de ${indice.total}`; q('.jl-rodape i').style.transform = `scaleX(${pagina / indice.total})`;
    regua.value = String(pagina); reguaTxt(pagina); const m = q('[data-jl=marcar]'), on = !!daPagina(); m.setAttribute('aria-pressed', String(on)); m.innerHTML = I(IC.marca, on);
  };
  const reguaTxt = (p: number) => { const s = R.querySelectorAll('.jl-regua span'); s[0].textContent = `${Math.round((p / indice.total) * 100)}%`; s[1].textContent = `pág. ${p}`; regua.setAttribute('aria-valuetext', `Página ${p} de ${indice.total}`); };
  const fichar = (k: string, t = '') => { ficha.hidden = !k || !!sel; ficha.dataset.k = k; ficha.textContent = t; };
  const rever = () => { if (volta) fichar('volta', `Voltar à página ${paginaDe(indice, 'epub', volta)}`); else if (fim && !voz?.ligado) fichar('fim', 'Terminei de ler'); else if (ficha.dataset.k !== 'dica') fichar(''); };
  let tv = 0; const pular = (x: Lugar) => { volta = lugar; clearTimeout(tv); tv = window.setTimeout(() => { volta = null; if (!morto) rever(); }, 12000); void motor.ir(x); };

  let primeira = true;
  const mover = (s: Situacao) => {
    const mudou = s.lugar.s !== lugar.s || s.lugar.c !== lugar.c; lugar = s.lugar; fim = s.fim || lugar.s === n - 1; pagina = s.fim ? indice.total : paginaDe(indice, 'epub', lugar); if (!s.salto && mudou) volta = null;
    if (ficha.dataset.k === 'dica' && mudou) fichar(''); rodape(); rever(); if (primeira) { primeira = false; return; }
    if (lugar.s > 1) o.capitulo(Math.min(lugar.s - 1, b.c.length - 1)); if (mudou) { depois(); if (voz?.ligado && !s.voz && prefs.virada !== 'rolagem') { if (voz.tocando) void voz.comecar(lugar.s, lugar.c); else vozDe = lugar; } }
  };
  // virar a página segue a escolha feita no próprio leitor ("Sem efeito" desliga). Antes, o "movimento reduzido" do Android desligava em silêncio.
  document.documentElement.dataset.movimento = 'sim';
  vestir(); const motor = new Motor(palco, livro, prefs, {
    virou() { /* sem som */ }, mover, tocarCentro: () => abreMenu(!menu), pinca: (k) => { if (k === null) { fichar(''); rever(); } else fichar('letra', `Letra ${Math.min(40, Math.max(13, prefs.tamanho + k))}`); }, tocarMarca: (id) => { aberta = id; folha('marca'); }, link() { /* sem links internos */ },
    fora: (u) => { window.open(u, '_blank', 'noopener,noreferrer'); }, tamanho: (k) => mudar({ tamanho: Math.min(40, Math.max(13, prefs.tamanho + k)) }),
  });

  /* voz */
  let voz: Narrador | null = null, vozDe: Lugar | null = null;
  const pintarVoz = () => { const v = voz, on = !!v?.ligado; barraVoz.hidden = !on; R.classList.toggle('com-voz', on); const e = R.querySelector('[data-jl=ouvir] span'); if (e) e.textContent = on ? 'Parar' : 'Ouvir'; if (v && on) { q('[data-jl=vozaj]').textContent = `${prefs.vozRitmo.toLocaleString('pt-BR')}×`; const p = q('[data-jl=vozpl]'); p.innerHTML = I(v.tocando ? IC.pausa : IC.play, !v.tocando); p.setAttribute('aria-label', v.tocando ? 'Pausar' : 'Continuar ouvindo'); } acesa(); rever(); };
  const ouvir = (de: Lugar, dentro = false) => {
    voz ??= new Narrador({ n, frases: (s) => motor.frases(s), lingua: idiomaDe, capitulo: (s) => s, mudou: () => { if (!morto) pintarVoz(); }, mostrar: (s, f, letra) => { if (morto) return; motor.falando(f && { s, c: f.c, f: f.f }); if (f) void motor.acompanhar({ s, c: letra }); }, acabou: () => { if (!morto) o.aviso('Fim da leitura'); },
      falhou: (x) => { if (morto) return; if (x !== 'erro' && android) { o.aviso(x === 'lingua' ? 'Falta a voz em português no celular. Abrindo as opções de voz…' : 'O celular está sem voz instalada. Abrindo as opções…', 5000); void android.instalarVoz().catch(() => 0); } else o.aviso(x === 'erro' ? 'A voz do aparelho parou de responder. Tente de novo.' : 'Este navegador não tem voz em português.', 5000); } });
    voz.ritmo = prefs.vozRitmo; voz.voz = prefs.voz; vozDe = null; volta = null; abreMenu(false); void voz.comecar(de.s || 1, de.c, dentro);
  };
  const tocar = () => { const v = voz!; if (v.tocando) v.pausar(); else if (vozDe) { const x = vozDe; vozDe = null; void v.comecar(x.s, x.c); } else v.retomar(); };

  /* tela acesa e tela cheia */
  let acesaJa = false; const acesa = () => { if (acesaJa || morto) return; acesaJa = true; if (android) void android.acesa({ v: true }).catch(() => 0); else void navigator.wakeLock?.request('screen').then((t) => { if (morto) void t.release(); else trava = t; }).catch(() => 0); };
  const telaCheia = (v: boolean) => { if (android) { cheia = v; void android.cheia({ v }).catch(() => 0); } else if (v) void document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => o.aviso('O navegador não permitiu a tela cheia')); else if (document.fullscreenElement) void document.exitFullscreen().catch(() => 0); };
  const emCheia = () => (android ? cheia : !!document.fullscreenElement);

  /* seleção */
  const soltarSel = () => { getSelection()?.removeAllRanges(); sel = null; pintarSel(); };
  const pintarSel = () => {
    barraSel.hidden = !sel; if (sel) ficha.hidden = true; else rever(); if (!sel) return;
    barraSel.classList.toggle('em-cima', motor.selecaoEmbaixo(android ? 150 : 250));
    barraSel.innerHTML = `${temRealce ? CORES_DESTAQUE.map((c) => `<button type="button" class="t-${c}" data-jl="cor" data-v="${c}" aria-label="Destacar em ${c}"></button>`).join('') : ''}<button type="button" data-jl="copiar">Copiar</button>${temVoz() ? '<button type="button" data-jl="ouvirsel">Ouvir</button>' : ''}${o.ia ? '<button type="button" data-jl="ia">Perguntar à IA</button>' : ''}`;
  };
  let ts = 0; const aoSel = () => { clearTimeout(ts); ts = window.setTimeout(() => { if (morto) return; sel = motor.selecao(); pintarSel(); }, 250); };
  barraSel.addEventListener('pointerdown', (e) => e.preventDefault());

  /* painéis: usam a janela do próprio app (o botão Voltar do celular fecha) */
  let qual = '';
  const chips = (nome: string, k: string, l: [string, string, string?][]) => `<div class="jlc"><span>${nome}</span><div role="group" aria-label="${nome}">${l.map(([v, t, st]) => `<button type="button" data-jl="p" data-k="${k}" data-v="${v}"${st ? ` style="font-family:${st.replace(/"/g, "'")}"` : ''}>${t}</button>`).join('')}</div></div>`;
  const folha = (k: string) => {
    qual = k; if (k === 'indice') o.folha('Índice', `<div class="jll">${indice.sumario.map((i, x) => `<button type="button" data-jl="cap" data-v="${x}" class="${i.t === capDe(lugar) ? 'on' : ''}"><span>${E(i.t)}</span><small>${paginaDe(indice, 'epub', i)}</small></button>`).join('')}</div>`);
    else if (k === 'marcas') { const l = marcas(); o.folha('Marcas', l.length ? `<div class="jll">${l.map((m) => `<div><button type="button" data-jl="irmarca" data-v="${m.id}"><span class="${m.tipo === 'destaque' ? 't-' + m.cor : ''}">${E(m.texto.slice(0, 160))}</span><small>pág. ${m.pagina}</small></button><button type="button" class="x" data-jl="delmarca" data-v="${m.id}" aria-label="Excluir marca">${I(IC.lixo)}</button></div>`).join('')}</div>` : `<p class="lbl">Nenhuma marca ainda. Toque na fita, no alto, para marcar a página. ${temRealce ? 'Segure o dedo em uma palavra para destacar um trecho.' : ''}</p>`); }
    else if (k === 'marca') { const m = marcas().find((x) => x.id === aberta); if (m) o.folha('Trecho destacado', `<p class="jlt t-${m.cor}">${E(m.texto)}</p><div class="jlk">${CORES_DESTAQUE.map((c) => `<button type="button" class="t-${c}" data-jl="recor" data-v="${c}" aria-label="Mudar para ${c}"></button>`).join('')}<button type="button" class="b2 neg" data-jl="delmarca" data-v="${m.id}">Excluir</button></div>`); }
    else if (k === 'busca') { o.folha('Buscar no livro', '<label>O que você procura?<input type="search" class="jlq" enterkeyhint="search" autocomplete="off" maxlength="60"></label><div class="jll jlr" aria-live="polite"></div>'); setTimeout(() => document.querySelector<HTMLInputElement>('.jlq')?.focus(), 80); }
    else if (k === 'voz') o.folha('Leitura em voz alta', chips('Velocidade', 'vozRitmo', ['0.8', '1', '1.2', '1.5', '1.8'].map((r) => [r, r.replace('.', ',') + '×'])) + ((voz?.vozes.length ?? 0) > 1 ? chips('Voz', 'voz', voz!.vozes.slice(0, 6).map((v, i) => [E(v.id), `Voz ${i + 1}`])) : ''));
    else o.folha('Visual da leitura', `<div class="jla"><button type="button" data-jl="tam" data-v="-1" aria-label="Diminuir a letra"><span style="font-size:16px">A</span></button><output aria-label="Tamanho da letra"></output><button type="button" data-jl="tam" data-v="1" aria-label="Aumentar a letra"><span style="font-size:26px">A</span></button></div>
<div class="jlp" role="group" aria-label="Cor da página">${(Object.entries(PAPEIS)).map(([id, x]) => `<button type="button" data-jl="p" data-k="papel" data-v="${id}" aria-label="${x.nome}"><span style="background:${x.fundo};color:${x.tinta}">Aa</span></button>`).join('')}</div>
<label class="jlb"><span>Brilho</span><input type="range" min="20" max="100" step="5" value="${prefs.brilho}"><output></output></label>
${chips('Virar a página', 'virada', [['deslizar', 'Deslizar'], ['folhear', 'Folhear'], ['simples', 'Sem efeito'], ['rolagem', 'Rolagem']])}${chips('Fonte', 'fonte', FONTES.map((f) => [f.id, f.nome, f.css]))}${chips('Espaço entre linhas', 'linhas', [['1.35', 'Junto'], ['1.55', 'Normal'], ['1.8', 'Solto']])}${chips('Texto', 'alinhar', [['justificado', 'Justificado'], ['esquerda', 'À esquerda']])}${chips('Textura de papel', 'textura', [['true', 'Com textura'], ['false', 'Liso']])}`);
    pintarFolha();
  };
  const pintarFolha = () => {
    const f = document.querySelector('.jlf'); if (!f) return; f.querySelectorAll<HTMLElement>('[data-jl=p]').forEach((e) => { const k = e.dataset.k as keyof PrefsLeitor, v = k === 'voz' ? voz?.vozAtual : prefs[k]; e.setAttribute('aria-pressed', String(String(v) === e.dataset.v)); });
    const t = f.querySelector('.jla output'); if (t) t.textContent = String(prefs.tamanho); const br = f.querySelector('.jlb output'); if (br) br.textContent = `${prefs.brilho}%`;
  };
  const buscar = async (t: string) => {
    const r = document.querySelector('.jlr'); if (!r) return; const a = limpo(t.trim()); if (a.length < 2) { r.innerHTML = ''; return; } const o2: string[] = []; let total = 0;
    for (let s = 1; s < n; s++) { const x = await livro.texto(s), y = limpo(x); for (let i = y.indexOf(a); i >= 0; i = y.indexOf(a, i + a.length)) { total++; if (o2.length < 40) { const de = Math.max(0, i - 32); o2.push(`<button type="button" data-jl="achado" data-v="${s},${i},${i + a.length}"><span>${de ? '…' : ''}${E(x.slice(de, i))}<mark>${E(x.slice(i, i + a.length))}</mark>${E(x.slice(i + a.length, i + a.length + 46))}…</span><small>${paginaDe(indice, 'epub', { s, c: i })}</small></button>`); } } }
    r.innerHTML = `<p class="lbl">${total ? `${total} ${total === 1 ? 'resultado' : 'resultados'}` : 'Nada encontrado.'}</p>${o2.join('')}`;
  };

  const A: Record<string, (v: string, e: HTMLElement) => void> = {
    sair: () => o.sair(), busca: () => folha('busca'), indice: () => folha('indice'), marcas: () => folha('marcas'), visual: () => folha('visual'), vozaj: () => folha('voz'), marcar: () => void marcar(),
    ouvir: () => { if (voz?.ligado) voz.fechar(); else ouvir(lugar); }, cheia: () => { telaCheia(!emCheia()); abreMenu(false); }, vozpl: tocar, vozant: () => voz?.pular(-1), vozprox: () => voz?.pular(1), vozfim: () => voz?.fechar(),
    cor: (v) => destacar(v as CorDestaque), copiar: () => { const t = sel?.texto ?? ''; soltarSel(); void navigator.clipboard.writeText(t).then(() => o.aviso('Trecho copiado'), () => o.aviso('Não deu para copiar')); }, ouvirsel: () => { const s = sel!; soltarSel(); ouvir({ s: s.s, c: s.c }, true); }, ia: () => { const t = sel!.texto.replace(/\s+/g, ' ').trim(); soltarSel(); o.ia?.(t); },
    cap: (v) => { o.fecharFolha(); abreMenu(false); pular(indice.sumario[+v]); }, irmarca: (v) => { const m = marcas().find((x) => x.id === v); o.fecharFolha(); abreMenu(false); if (m) pular({ s: m.s, c: m.c }); },
    delmarca: (v) => { trocarMarcas((l) => l.filter((x) => x.id !== v)); if (qual === 'marcas') folha('marcas'); else o.fecharFolha(); }, recor: (v) => { trocarMarcas((l) => l.map((x) => (x.id === aberta ? { ...x, cor: v as CorDestaque } : x))); o.fecharFolha(); },
    achado: (v) => { const [s, c, f] = v.split(',').map(Number); o.fecharFolha(); abreMenu(false); motor.buscaAtiva({ s, c, f }); setTimeout(() => { if (!morto) motor.buscaAtiva(null); }, 8000); pular({ s, c }); },
    tam: (v) => mudar({ tamanho: Math.min(40, Math.max(13, prefs.tamanho + Number(v))) }), p: (v, e) => { const k = e.dataset.k!; mudar({ [k]: k === 'textura' ? v === 'true' : k === 'linhas' || k === 'vozRitmo' ? Number(v) : v, ...(k === 'alinhar' ? { hifen: v === 'justificado' } : {}) } as Partial<PrefsLeitor>); pintarVoz(); },
  };
  const s = new AbortController(), ev = { signal: s.signal };
  document.addEventListener('click', (e) => { const t = (e.target as Element).closest<HTMLElement>('[data-jl]'); if (t) A[t.dataset.jl!]?.(t.dataset.v ?? '', t); }, ev);
  ficha.addEventListener('click', () => { const k = ficha.dataset.k; if (k === 'volta' && volta) { const v = volta; volta = null; void motor.ir(v); } else if (k === 'fim') { lugar = { s: 0, c: 0 }; o.terminar(); } else fichar(''); });
  let tr = 0; regua.addEventListener('input', () => { const p = +regua.value; reguaTxt(p); clearTimeout(tr); tr = window.setTimeout(() => pular(lugarDaPagina(indice, 'epub', p)), 300); });
  let tb = 0; document.addEventListener('input', (e) => { const t = e.target as HTMLInputElement; if (t.closest?.('.jlb')) mudar({ brilho: +t.value }); else if (t.classList?.contains('jlq')) { clearTimeout(tb); tb = window.setTimeout(() => void buscar(t.value), 200); } }, ev);
  document.addEventListener('selectionchange', aoSel, ev);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { guardar(); voz?.pausar(); acesaJa = false; } else acesa(); }, ev);
  document.addEventListener('keydown', (e) => { const ov = document.getElementById('ov'); if ((ov && !ov.hidden) || (e.target as Element).closest?.('input,textarea')) return; if (['ArrowRight', 'PageDown', ' '].includes(e.key) && !(e.key === ' ' && (e.target as Element).closest?.('button'))) { e.preventDefault(); motor.avancar(1); } else if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); motor.avancar(-1); } else if (e.key === 'Escape') { e.preventDefault(); if (sel) soltarSel(); else if (menu) abreMenu(false); else o.sair(); } }, ev);

  abreMenu(false); motor.marcar(marcas()); void motor.abrir(lugar).then(() => { if (morto) return; R.classList.add('pronto'); acesa(); const g = G(); if (!g.d) { g.d = 1; o.salvar(); fichar('dica', 'Toque no meio da tela para abrir o menu'); setTimeout(() => { if (!morto && ficha.dataset.k === 'dica') { fichar(''); rever(); } }, 6000); } });
  return {
    id: b.id, ir: (k: number) => pular({ s: k + 1, c: 0 }),
    fechar(gravar = true) { if (morto) return; if (gravar) guardar(); else clearTimeout(relogio); morto = true; s.abort(); clearTimeout(ts); clearTimeout(tv); clearTimeout(tr); clearTimeout(tb); voz?.destruir(); motor.fechar(); if (android) { void android.acesa({ v: false }).catch(() => 0); if (cheia) telaCheia(false); } else { void trava?.release().catch(() => 0); telaCheia(false); } getSelection()?.removeAllRanges(); R.remove(); document.body.classList.remove('lendo'); },
  };
}
(window as unknown as { JLeitor: unknown }).JLeitor = { abrir, epub };
