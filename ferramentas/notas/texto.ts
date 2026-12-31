import { ICONES_NOTA } from './icones';
/** O texto da nota é guardado como texto simples: "- [ ] tarefa", "- item", "**negrito**", "[nome](endereço)" "[[item:tipo:id|título]]" e "[[icone:nome]]".
 * Tamanho e cor da linha são um caractere invisível cada, no começo dela. Aqui o texto vira partes para desenhar. */
export interface Parte { t: 'texto' | 'forte' | 'elo' | 'mini' | 'icone'; /** O que se lê. Num ícone, o sinal que vai no lugar dele fora do aplicativo. */ s: string; icone?: string; url?: string; tipo?: string; item?: string; ini: number; fim: number }
export interface Linha { t: 'texto' | 'tarefa' | 'feita' | 'item'; partes: Parte[]; ini: number; fim: number; /** Onde começa o que se lê, depois das marcas. */ corpo: number; tam: Tam; cor: CorTexto }
export type Tam = '' | 'media' | 'grande';
export const CORES_TEXTO = ['vermelho', 'laranja', 'verde', 'azul', 'violeta'] as const;
export type CorTexto = '' | (typeof CORES_TEXTO)[number];
const ATRIBUTOS = /^([\u2061\u2062]?)([\uFE00-\uFE04]?)/, TAMS: Record<string, Tam> = { '\u2061': 'grande', '\u2062': 'media' };
const tirar = (l: string): [string, string] => { const a = ATRIBUTOS.exec(l)![0]; return [a, l.slice(a.length)]; };
export const atributos = (tam: Tam, cor: CorTexto) => (tam === 'grande' ? '\u2061' : tam === 'media' ? '\u2062' : '') + (cor ? String.fromCharCode(0xfe00 + CORES_TEXTO.indexOf(cor)) : '');
const PEDACO = /\[\[item:([a-z]+:[\w-]+)\|([^\]\n]*)\]\]|\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)|((?:https?:\/\/|www\.)(?:(?!\[\[(?:item|icone):)[^\s<>"“”])+)|\*\*((?:(?!\*\*)[^\n])+)\*\*|\[\[icone:([a-z]+)\]\]/gi;
/** Ponto ou parêntese no fim da frase não faz parte do endereço. */
function aparar(u: string) { for (;;) { const f = u[u.length - 1]; if (/[.,;:!?'…]/.test(f) || (f === ')' && !u.includes('(')) || (f === ']' && !u.includes('['))) u = u.slice(0, -1); else return u; } }
export function endereco(s: string): string | null {
  const x = s.trim(); if (!x || /\s/.test(x)) return null;
  try { const u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(x) && !/^[^/]+:\d/.test(x) ? x : `https://${x}`); return /^https?:$/.test(u.protocol) && /[^.]\.[^.]/.test(u.hostname) ? (/^https?:/i.test(x) ? x : `https://${x}`) : null; } catch { return null; }
}
export function lerPartes(s: string, base = 0): Parte[] {
  const o: Parte[] = []; let fim = 0; const solto = (ate: number) => { if (ate > fim) o.push({ t: 'texto', s: s.slice(fim, ate), ini: base + fim, fim: base + ate }); };
  for (const m of s.matchAll(PEDACO)) {
    const i = m.index!; if (i < fim) continue; let n = m[0].length, p: Omit<Parte, 'ini' | 'fim'> | null = null;
    if (m[1]) { const [tipo, item] = m[1].split(':'); p = { t: 'mini', s: m[2], tipo, item }; }
    else if (m[7]) { const k = ICONES_NOTA[m[7]]; if (k) p = { t: 'icone', s: k.e, icone: m[7] }; }
    else if (m[6] !== undefined) p = { t: 'forte', s: m[6] };
    else if (m[4]) p = { t: 'elo', s: m[3], url: m[4] };
    else { const u = aparar(m[5]), url = endereco(u); if (url) { n = u.length; p = { t: 'elo', s: '', url }; } }
    if (!p) continue; solto(i); o.push({ ...p, ini: base + i, fim: base + i + n }); fim = i + n;
  }
  solto(s.length); return o;
}
const MARCA = /^(\s*)[-*•] (?:\[([ xX])\] )?/;
export function lerTexto(s: string): Linha[] {
  let ini = 0; return s.split('\n').map((l) => { const [a, r] = tirar(l), m = MARCA.exec(r), k = a.length + (m ? m[0].length : 0), [, tm, cr] = ATRIBUTOS.exec(l)!, x: Linha = { t: !m ? 'texto' : m[2] === undefined ? 'item' : m[2] === ' ' ? 'tarefa' : 'feita', partes: lerPartes(l.slice(k), ini + k), ini, fim: ini + l.length, corpo: ini + k, tam: TAMS[tm] ?? '', cor: cr ? CORES_TEXTO[cr.charCodeAt(0) - 0xfe00] : '' }; ini += l.length + 1; return x; });
}
export const virarTarefa = (s: string, l: Linha) => s.slice(0, l.ini) + s.slice(l.ini, l.fim).replace(/\[([ xX])\]/, (_, v: string) => (v === ' ' ? '[x]' : '[ ]')) + s.slice(l.fim);
/** Texto do link como fica guardado: só o endereço, ou nome e endereço. */
export const escreverElo = (nome: string, url: string) => { const n = nome.replace(/[[\]\n]/g, ' ').replace(/\s+/g, ' ').trim(); return n ? `[${n}](${url.replace(/\)/g, '%29')})` : url; };
/** Liga ou desliga a marca no começo de cada linha escolhida. Devolve o texto e a nova seleção. */
export function marcarLinhas(s: string, a: number, b: number, marca: '- [ ] ' | '- '): [string, number, number] {
  const i = s.lastIndexOf('\n', a - 1) + 1, f = s.indexOf('\n', b) < 0 ? s.length : s.indexOf('\n', b), ls = s.slice(i, f).split('\n'), tem = (l: string) => { const m = MARCA.exec(tirar(l)[1]); return !!m && (m[2] !== undefined) === (marca === '- [ ] '); }, solta = ls.every(tem);
  const novo = ls.map((l) => { const [x, r] = tirar(l); return x + (solta ? '' : marca) + r.replace(MARCA, ''); }).join('\n'); return [s.slice(0, i) + novo + s.slice(f), Math.max(i, a + novo.split('\n')[0].length - ls[0].length), i + novo.length - (f - b)];
}
/** Enter numa lista abre o próximo item; Enter num item vazio sai da lista. */
export function continuarLista(antes: string, s: string, cursor: number): [string, number] | null {
  if (s.length !== antes.length + 1 || s[cursor - 1] !== '\n' || antes !== s.slice(0, cursor - 1) + s.slice(cursor)) return null;
  const i = s.lastIndexOf('\n', cursor - 2) + 1, [x, l] = tirar(s.slice(i, cursor - 1)), m = MARCA.exec(l); if (!m && !x) return null;
  if (m && l.length === m[0].length) return [s.slice(0, i) + x + s.slice(cursor), i + x.length];
  const k = !m ? x : x + (m[2] === undefined ? m[0] : m[0].replace(/\[[xX]\]/, '[ ]')); return [s.slice(0, cursor) + k + s.slice(cursor), cursor + k.length];
}
/** Troca um pedaço do texto sem deixar "**" sem par: negrito cortado ao meio é fechado de um lado e aberto do outro. `solta`: o que entra (ícone, item, link) não pode ficar dentro do negrito. Devolve o texto e o lugar do cursor. */
export function trocar(s: string, a: number, b: number, x: string, solta = false): [string, number] {
  const fs = lerTexto(s).flatMap((l) => l.partes).filter((p) => p.t === 'forte'), em = (i: number) => fs.find((p) => p.ini < i && i < p.fim), pa = em(a), pb = em(b), no = (p: Parte, i: number) => Math.min(p.fim - 2, Math.max(p.ini + 2, i));
  if (pa && pa === pb && !solta && !x.includes('\n')) { const i = no(pa, a), f = no(pa, b); return !x && i === pa.ini + 2 && f === pa.fim - 2 ? [s.slice(0, pa.ini) + s.slice(pa.fim), pa.ini] : [s.slice(0, i) + x + s.slice(f), i + x.length]; }
  const i = pa && no(pa, a), f = pb && no(pb, b), e = !pa ? s.slice(0, a) : i! > pa.ini + 2 ? `${s.slice(0, i)}**` : s.slice(0, pa.ini), d = !pb ? s.slice(b) : f! < pb.fim - 2 ? `**${s.slice(f)}` : s.slice(pb.fim);
  return [e + x + d, e.length + x.length];
}
/** Liga ou desliga o negrito de um trecho dentro de uma linha, juntando com o que já era negrito. Ícones, itens e links ficam de fora. */
export function negritar(s: string, a: number, b: number): [string, number, number] | null {
  const l = lerTexto(s).find((x) => a >= x.ini && b <= x.fim); if (!l) return null; const u: { s: string; f: boolean; p: boolean; e: boolean }[] = [];
  for (const p of l.partes) { const f = p.t === 'forte'; if (!f && p.t !== 'texto') { u.push({ s: s.slice(p.ini, p.fim), f: false, p: true, e: p.ini >= a && p.fim <= b }); continue; } const k = f ? p.ini + 2 : p.ini; [...Array(p.s.length).keys()].forEach((i) => u.push({ s: p.s[i], f, p: false, e: k + i >= a && k + i < b })); }
  const es = u.filter((x) => x.e && !x.p); if (!es.some((x) => x.s.trim())) return null; const liga = !es.every((x) => x.f); es.forEach((x) => { x.f = liga; });
  let o = s.slice(0, l.corpo), forte = false, i = -1, f = 0; for (const x of u) { if (x.f !== forte) { o += '**'; forte = x.f; } if (x.e && i < 0) i = o.length; o += x.s; if (x.e) f = o.length; } if (forte) o += '**'; return [o + s.slice(l.fim), i, f];
}
/** Muda o tamanho ou a cor de cada linha escolhida. */
export function formatarLinhas(s: string, a: number, b: number, p: { tam?: Tam; cor?: CorTexto }): [string, number, number] {
  const i = s.lastIndexOf('\n', a - 1) + 1, f = s.indexOf('\n', b) < 0 ? s.length : s.indexOf('\n', b), ls = lerTexto(s.slice(i, f)), velhas = s.slice(i, f).split('\n');
  const novas = velhas.map((l, k) => atributos(p.tam ?? ls[k].tam, p.cor ?? ls[k].cor) + tirar(l)[1]), n = novas.join('\n'); return [s.slice(0, i) + n + s.slice(f), Math.max(i, a + novas[0].length - velhas[0].length), i + n.length - (f - b)];
}
export const escreverItem = (tipo: string, id: string, titulo: string) => `[[item:${tipo}:${id}|${titulo.replace(/[[\]|\n]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 160)}]]`;
export const escreverIcone = (n: string) => `[[icone:${n}]]`;
/** "#" seguido do que a pessoa digitou até o cursor, na mesma linha. */
export function comandoItem(s: string, cursor: number): { ini: number; fim: number; termo: string } | null { const i = s.lastIndexOf('\n', cursor - 1) + 1, m = /(?:^|[\s\]\u2061\u2062\uFE00-\uFE04])#([^#\n]{0,28})$/.exec(s.slice(i, cursor)); return m && !/^\s/.test(m[1]) ? { ini: cursor - m[1].length - 1, fim: cursor, termo: m[1].trim() } : null; }
/** Para copiar e enviar: sem as marcas internas. */
export const textoLimpo = (s: string) => lerTexto(s).map((l) => ({ texto: '', item: '• ', tarefa: '☐ ', feita: '☑ ' })[l.t] + l.partes.map((p) => (p.t === 'elo' ? (p.s ? `${p.s}: ${p.url}` : s.slice(p.ini, p.fim)) : p.s)).join('')).join('\n');
/** Endereço curto e legível, para quando não dá para saber o título do site. */
export function nomeCurto(url: string) { try { const u = new URL(url), c = decodeURI(u.pathname).replace(/\/$/, ''); return u.hostname.replace(/^www\./, '') + c; } catch { return url; } }
