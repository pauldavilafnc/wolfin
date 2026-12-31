import { atributos, comandoItem, continuarLista, endereco, escreverElo, lerTexto, trocar, virarTarefa, type CorTexto, type Linha, type Parte, type Tam } from './texto';
import { desenhoIcone } from './icones';
/**
 * Editor da nota: mostra tamanhos, cores, listas e miniaturas enquanto a pessoa escreve. O que vale é sempre o texto guardado
 * (ver texto.ts): o navegador cuida da digitação, esta peça lê a tela de volta para texto e só redesenha quando a estrutura muda.
 * Redesenhar no meio de uma palavra atrapalha os teclados do Android, então isso espera a palavra terminar.
 */
/** Quem desenha a miniatura de um item do Joannes (conta, cartão, objetivo...). Recebe só o que está escrito na nota e procura o resto. */
export type DesenharMini = (tipo: string, id: string, titulo: string) => HTMLElement;
export interface Editor { /** Troca o texto e a seleção, e continua escrevendo. */ aplicar(s: string, a: number, b?: number): void; texto(): string; onde(): [number, number]; focar(a: number, b?: number): void; /** Liga ou desliga o negrito para o que for escrito a seguir. */ forte(): void; /** false: mantém o cursor com o teclado fechado, até a pessoa tocar no texto. */ teclado(abre: boolean): void; /** Sempre chamar ao sair da nota: solta os ouvintes do documento. */ soltar(): void }
export interface Comando { ini: number; fim: number; termo: string; /** Altura da linha, para a lista aparecer embaixo dela. */ topo: number }
const NADA = '\u200b', MARCAS: Record<Linha['t'], string> = { texto: '', item: '- ', tarefa: '- [ ] ', feita: '- [x] ' };
/** Peça que se move e se apaga inteira. */
const ehPeca = (p: Parte) => p.t === 'mini' || p.t === 'icone' || (p.t === 'elo' && !!p.s);
export const classe = (l: Linha) => `jno-ln jno-${l.t}${l.tam ? ` jno-t-${l.tam}` : ''}${l.cor ? ` jno-c-${l.cor}` : ''}`;
const limpo = (s: string) => s.replace(/\u200b/g, '').replace(/\u00a0/g, ' ');

function desenhar(raiz: HTMLElement, s: string, mini: DesenharMini) {
  const novas = lerTexto(s).map((l) => {
    const d = document.createElement('div'); d.className = classe(l); d.dataset.t = l.t; if (l.tam) d.dataset.tam = l.tam; if (l.cor) d.dataset.cor = l.cor;
    l.partes.forEach((p, i) => {
      const cru = s.slice(p.ini, p.fim);
      if (p.t === 'forte') { const b = document.createElement('b'); b.textContent = p.s; d.append(b); if (i === l.partes.length - 1) d.append(NADA); }
      else if (ehPeca(p)) { const e = document.createElement('span'); e.contentEditable = 'false'; e.dataset.cru = cru; if (p.t === 'icone') { e.className = 'jno-icone'; e.innerHTML = desenhoIcone(p.icone!); } else if (p.t === 'elo') { e.className = 'jno-elo-cru'; e.textContent = p.s; } else { e.className = 'jno-mini-cru'; e.append(mini(p.tipo!, p.item!, p.s)); } if (!i) d.append(NADA); d.append(e, NADA); }
      else d.append(cru);
    });
    if (!d.childNodes.length) d.append(document.createElement('br')); return d;
  });
  raiz.replaceChildren(...novas);
}
const prefixo = (d: HTMLElement) => (d.dataset.t ? atributos((d.dataset.tam ?? '') as Tam, (d.dataset.cor ?? '') as CorTexto) + MARCAS[d.dataset.t as Linha['t']] : '');
/** A tela de volta para texto. Se receber um ponto da tela, diz também em que lugar do texto ele cai. */
function ler(raiz: HTMLElement, no?: Node | null, desl = 0): { s: string; pos: number } {
  let s = '', pos = -1, primeira = true;
  const dentro = (n: Node, forte: boolean) => {
    if (n.nodeType === 3) { const v = (n as Text).data; if (n === no) pos = s.length + limpo(v.slice(0, desl)).length; s += limpo(v).replace(/\n/g, ' '); return; }
    if (!(n instanceof HTMLElement)) return; const cru = n.dataset.cru; if (cru !== undefined) { if (no && n.contains(no)) pos = s.length + cru.length; s += cru; return; }
    if (n.tagName === 'BR') { if (n === no) pos = s.length; return; } if (n.tagName === 'DIV' || n.tagName === 'P') { s += '\n'; }
    const b = !forte && (n.tagName === 'B' || n.tagName === 'STRONG' || /^(bold|bolder|[6-9]00)$/.test(n.style.fontWeight)), vazio = b && !limpo(n.textContent ?? '').trim(); if (b && !vazio) s += '**';
    filhos(n, forte || b); if (b && !vazio) s += '**';
  };
  const filhos = (n: Node, forte: boolean) => { n.childNodes.forEach((x, i) => { if (n === no && i === desl) pos = s.length; dentro(x, forte); }); if (n === no && desl >= n.childNodes.length) pos = s.length; };
  raiz.childNodes.forEach((n, i) => { if (!primeira) s += '\n'; primeira = false; if (raiz === no && i === desl) pos = s.length + (n instanceof HTMLElement ? prefixo(n).length : 0); if (n instanceof HTMLElement && (n.tagName === 'DIV' || n.tagName === 'P')) { s += prefixo(n); filhos(n, false); } else dentro(n, false); });
  return { s, pos: pos < 0 ? s.length : pos };
}
/** Do lugar no texto para o ponto da tela. */
function achar(raiz: HTMLElement, alvo: number): [Node, number] {
  let k = 0, fim: [Node, number] = [raiz, 0];
  const noTexto = (n: Text, falta: number): [Node, number] => { let i = 0, c = 0; while (i < n.data.length && (c < falta || n.data[i] === NADA)) { if (n.data[i] !== NADA) c++; i++; } return [n, i]; };
  const dentro = (n: Node): [Node, number] | null => {
    if (n.nodeType === 3) { const l = limpo((n as Text).data).length; if (alvo <= k + l) return noTexto(n as Text, Math.max(0, alvo - k)); k += l; fim = [n, (n as Text).data.length]; return null; }
    if (!(n instanceof HTMLElement)) return null; if (n.dataset.cru !== undefined) { k += n.dataset.cru.length; return null; } if (n.tagName === 'BR') return null;
    const b = n.tagName === 'B' || n.tagName === 'STRONG'; if (b) k += 2; for (const x of n.childNodes) { const r = dentro(x); if (r) return r; } if (b) k += 2; return null;
  };
  for (const [i, d] of [...raiz.children].entries()) { if (i) k++; k += prefixo(d as HTMLElement).length; const vazia = !limpo(d.textContent ?? '') && !d.querySelector('[data-cru]'); if (vazia) { if (alvo <= k) return [d, 0]; fim = [d, 0]; continue; } fim = [d, d.childNodes.length]; const ate = k; for (const x of d.childNodes) { const r = dentro(x); if (r) return r; } if (alvo <= Math.max(k, ate)) return fim; }
  return fim;
}
const daTela = (d: Element) => [...d.childNodes].flatMap((n) => (n instanceof HTMLElement ? (n.dataset.cru !== undefined ? [n.dataset.cru] : /^(B|STRONG)$/.test(n.tagName) && limpo(n.textContent ?? '') ? [`b:${limpo(n.textContent ?? '')}`] : n.tagName === 'BR' || !limpo(n.textContent ?? '') ? [] : ['?']) : [])).join('\u0001');
/** A pessoa digitou "- " ou fechou um **negrito**: a linha na tela já não é a que o texto pede. */
function mudouEstrutura(raiz: HTMLElement, s: string) { const ls = lerTexto(s), ds = raiz.children; return ds.length !== raiz.childNodes.length || ls.length !== ds.length || ls.some((l, i) => (ds[i] as HTMLElement).dataset.t !== l.t || daTela(ds[i]) !== l.partes.flatMap((p) => (p.t === 'forte' ? [`b:${p.s}`] : ehPeca(p) ? [s.slice(p.ini, p.fim)] : [])).join('\u0001')); }

export interface Entrada { texto: string; /** Aparece com a nota vazia. */ dica: string; mini: DesenharMini; mudar(s: string): void; /** Linha do cursor: para acender tamanho e cor na barra. */ naLinha?(l: Linha): void; /** A pessoa digitou "#": mostrar a lista de itens; null fecha. */ comando?(c: Comando | null): void; /** O cursor está em negrito? Para acender o botão. */ noForte?(v: boolean): void; aoFocar?(): void; aoSair?(): void }
/** Põe o editor dentro de `lugar` e devolve o controle dele. */
export function criarEditor(lugar: HTMLElement, p: Entrada): Editor {
  const r = document.createElement('div'); r.className = 'jno-editor'; r.contentEditable = 'true'; r.spellcheck = true; for (const [k, v] of [['role', 'textbox'], ['aria-multiline', 'true'], ['aria-label', 'Texto da nota'], ['autocapitalize', 'sentences'], ['data-dica', p.dica]]) r.setAttribute(k, v); lugar.append(r);
  let compondo = false, mudo = false, trocando = false, toque: { f: boolean; pos: number } | null = null, ultima: [number, number] = [p.texto.length, p.texto.length];
  const redesenhar = (s: string) => desenhar(r, s, p.mini);
  const vazio = (s: string) => r.toggleAttribute('data-vazio', !s);
  let guardado: [number, number] | null = null, espera = 0;
  const onde = (): [number, number] => { if (guardado) return guardado; const e = getSelection(); if (!e?.rangeCount || !r.contains(e.anchorNode) || !r.contains(e.focusNode)) return ultima; const a = ler(r, e.anchorNode, e.anchorOffset).pos, b = ler(r, e.focusNode, e.focusOffset).pos; return (ultima = a <= b ? [a, b] : [b, a]); };
  const escolher = (a: number, b = a) => { guardado = null; const e = getSelection()!, x = achar(r, a), y = a === b ? x : achar(r, b); r.focus({ preventScroll: true }); e.setBaseAndExtent(x[0], x[1], y[0], y[1]); ultima = [a, b]; const l = (x[0] instanceof Element ? x[0] : x[0].parentElement)?.closest?.('.jno-ln'), k = l?.getBoundingClientRect(); if (k && (k.bottom > (visualViewport?.height ?? innerHeight) - 90 || k.top < 60)) l!.scrollIntoView({ block: 'center' }); };
  /* Negrito que ainda não tem letra: um <b> vazio com o cursor dentro. Ele não vai para o texto guardado, então nunca sobra "**" na nota. */
  const meuB = (): HTMLElement | null => { const n = getSelection()?.anchorNode, b = (n instanceof HTMLElement ? n : n?.parentElement)?.closest<HTMLElement>('b, strong'); return b && r.contains(b) ? b : null; };
  const pendente = () => { const b = meuB(); return !!b && !limpo(b.textContent ?? ''); };
  const cursorEm = (t: Text) => getSelection()!.collapse(t, t.data.length);
  const porForte = () => { const e = getSelection(); if (!e?.rangeCount || !r.contains(e.anchorNode) || meuB()) return; const b = document.createElement('b'), t = document.createTextNode(NADA); b.append(t); if (e.anchorNode === r) { if (!r.children.length) return; (r.children[Math.min(e.anchorOffset, r.children.length - 1)]).append(b); } else e.getRangeAt(0).insertNode(b); cursorEm(t); };
  const forte = () => { if (document.activeElement !== r) escolher(...ultima); const b = meuB(); if (!b) porForte(); else { const t = document.createTextNode(NADA); if (!limpo(b.textContent ?? '')) b.replaceWith(t); else { const e = getSelection()!, g = document.createRange(); g.setStart(e.anchorNode!, e.anchorOffset); g.setEndAfter(b); const resto = g.extractContents(); b.after(t); if (limpo(resto.textContent ?? '')) t.after(resto); } cursorEm(t); } p.noForte?.(!!meuB()); };
  const teclado = (abre: boolean) => { if (abre !== mudo) return; mudo = !abre; r.inputMode = abre ? '' : 'none'; if (document.activeElement !== r) return; const f = pendente(), [a, b] = onde(); compondo = false; trocando = true; guardado = [a, b]; r.blur(); clearTimeout(espera); const volta = () => { trocando = false; const livre = !document.activeElement || document.activeElement === document.body; guardado = null; if (livre) { escolher(a, b); if (f) porForte(); } else if (document.activeElement !== r) p.aoSair?.(); }; /* fechar: o Android só esconde o teclado se o campo ficar um instante sem foco */ if (abre) volta(); else espera = window.setTimeout(volta, 200); };
  const contar = (s: string, a: number, b: number) => { p.noForte?.(!!meuB()); const ls = lerTexto(s), i = ls.findIndex((l) => a <= l.fim), l = ls[i < 0 ? ls.length - 1 : i]; p.naLinha?.(l); const c = a === b && document.activeElement === r ? comandoItem(s, a) : null, d = r.children[i] as HTMLElement | undefined; p.comando?.(c && d ? { ...c, topo: d.offsetTop + d.offsetHeight } : null); };
  const aplicar = (s: string, a: number, b = a, segue = pendente()) => { if (compondo) { compondo = false; trocando = true; r.blur(); trocando = false; } redesenhar(s); vazio(s); escolher(a, b); if (segue && a === b) porForte(); p.mudar(s); contar(s, a, b); };
  const conferir = () => { if (compondo) return; const s = ler(r).s; if (!r.children.length || mudouEstrutura(r, s)) { const f = pendente(), [a, b] = onde(); redesenhar(s); if (document.activeElement === r) { escolher(Math.min(a, s.length), Math.min(b, s.length)); if (f) porForte(); } } };
  const inserir = (x: string) => { const [a, b] = onde(), [s, c] = trocar(ler(r).s, a, b, x, /\[\[(item|icone):|\]\(https?:/.test(x)); aplicar(s, c); };
  const antes = (e: InputEvent) => {
    if (e.inputType === 'insertParagraph' || e.inputType === 'insertLineBreak') { if (!e.cancelable) return; e.preventDefault(); const [a, b] = onde(), f = a === b && !!meuB(), [n, k] = trocar(ler(r).s, a, b, '\n'), c = continuarLista(n.slice(0, k - 1) + n.slice(k), n, k); aplicar(c ? c[0] : n, c ? c[1] : k, undefined, f && !n.slice(k).split('\n')[0]); return; }
    if (e.inputType === 'insertText' && e.data?.includes('\n') && e.cancelable) { e.preventDefault(); inserir(e.data); return; }
    if (/^deleteContent|^deleteByCut/.test(e.inputType) && e.cancelable) { const [a, b] = onde(); if (a !== b) { const s = ler(r).s, ls = lerTexto(s); if (s.slice(a, b).includes('\n') || (a <= ls[0].corpo && b === s.length)) { e.preventDefault(); if (a <= ls[0].corpo && b === s.length) aplicar('', 0); else aplicar(...trocar(s, a, b, '')); return; } } }
    if (e.inputType === 'deleteContentBackward' && e.cancelable) { const [a, b] = onde(), s = ler(r).s, l = lerTexto(s).find((x) => a >= x.ini && a <= x.fim), peca = a === b && l?.partes.find((x) => x.fim === a && ehPeca(x)); if (peca) { e.preventDefault(); aplicar(s.slice(0, peca.ini) + s.slice(a), peca.ini); return; } if (a === b && l && a === l.corpo && l.t !== 'texto') { e.preventDefault(); const k = l.corpo - MARCAS[l.t].length; aplicar(s.slice(0, k) + s.slice(l.corpo), k); } else if (a === b && l && l.ini && a <= l.corpo) { e.preventDefault(); aplicar(s.slice(0, l.ini - 1) + s.slice(l.corpo), l.ini - 1); } return; }
    if (/^format(Italic|Underline|StrikeThrough)/.test(e.inputType)) e.preventDefault();
  };
  const depois = () => { const [a, b] = onde(), s = ler(r).s; vazio(s); p.mudar(s); contar(s, a, b); if (!compondo) conferir(); };
  const comeca = () => { compondo = true; }, acaba = () => { compondo = false; setTimeout(conferir); };
  const moveu = () => { if (document.activeElement === r && !compondo) { const [a, b] = onde(); contar(ler(r).s, a, b); } };
  const colar = (e: ClipboardEvent) => { e.preventDefault(); const t = (e.clipboardData?.getData('text/plain') ?? '').replace(/\r\n?/g, '\n'), [a, b] = onde(), m = ler(r).s.slice(a, b), u = endereco(t); if (t) inserir(u && /^https?:/i.test(u) && m.trim() && !m.includes('\n') && !endereco(m) ? escreverElo(m, u) : t); };
  // tocar no quadradinho da tarefa marca, sem abrir o teclado em outro lugar
  const tocar = (e: PointerEvent) => { const d = (e.target as Element).closest<HTMLElement>('.jno-tarefa, .jno-feita'); if (!d || e.clientX - d.getBoundingClientRect().left > 34) return; e.preventDefault(); const s = ler(r).s, i = [...r.children].indexOf(d), [a, b] = onde(); if (i >= 0) { const n = virarTarefa(s, lerTexto(s)[i]); redesenhar(n); p.mudar(n); if (document.activeElement === r) escolher(a, b); } };
  const soltar = (e: Event) => e.preventDefault();
  /* tocar no texto é o que abre o teclado; botões da barra não abrem */
  const abaixou = () => { toque = { f: pendente(), pos: onde()[0] }; }, clicou = (e: MouseEvent) => { const d = (e.target as Element).closest<HTMLElement>('.jno-tarefa, .jno-feita'); if (d && e.clientX - d.getBoundingClientRect().left <= 34) return; const t = toque; toque = null; if (t?.f && !meuB() && onde()[0] === t.pos && onde()[1] === t.pos) porForte(); teclado(true); };
  r.addEventListener('pointerdown', abaixou); r.addEventListener('click', clicou); r.addEventListener('beforeinput', antes as EventListener); r.addEventListener('input', depois); r.addEventListener('compositionstart', comeca); r.addEventListener('compositionend', acaba); r.addEventListener('paste', colar as EventListener); r.addEventListener('drop', soltar); r.addEventListener('pointerdown', tocar as EventListener);
  r.addEventListener('focus', () => { if (!trocando) p.aoFocar?.(); }); r.addEventListener('blur', () => { if (!trocando) p.aoSair?.(); }); document.addEventListener('selectionchange', moveu);
  redesenhar(p.texto); vazio(p.texto);
  return { aplicar, onde, texto: () => ler(r).s, focar: escolher, forte, teclado, soltar: () => { clearTimeout(espera); document.removeEventListener('selectionchange', moveu); r.remove(); } };
}
