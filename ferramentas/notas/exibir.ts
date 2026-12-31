import { lerTexto, nomeCurto, type Linha, type Parte } from './texto';
import { desenhoIcone, ICONES_NOTA } from './icones';
import { classe, type DesenharMini } from './editor';
/** Nota pronta para ler. Sem as funções, é só leitura (serve para a lista de notas, a busca e a janela rápida). Só cria nós de texto: nada do que a pessoa escreveu vira HTML. */
export interface Exibir { mini: DesenharMini; /** Tocou no link: abrir a folha com abrir, copiar e editar. */ tocarElo?(p: Parte): void; tocarMini?(tipo: string, id: string): void; marcar?(l: Linha): void; tocarLinha?(l: Linha): void; /** Nome e logo já conhecidos do site (só no aplicativo instalado). */ elo?(url: string): { t: string; i: string } | undefined; ok?: string }
const OK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg>', MUNDO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.900" aria-hidden="true"><circle cx="12" cy="12" r="8.500"/><path d="M3.500 12h17M12 3.500c5 5.500 5 11.500 0 17M12 3.500c-5 5.500-5 11.500 0 17"/></svg>';
const el = <K extends keyof HTMLElementTagNameMap>(t: K, c = '', ...f: (Node | string)[]) => { const e = document.createElement(t); if (c) e.className = c; e.append(...f); return e; };
export const nomeElo = (p: Pick<Parte, 's' | 'url'>, sabe?: Exibir['elo']) => p.s || sabe?.(p.url!)?.t || nomeCurto(p.url!);
export function logoElo(url: string, sabe?: Exibir['elo']) { const i = sabe?.(url)?.i; if (i && /^data:image\//.test(i)) { const m = el('img', 'jno-logo'); m.src = i; m.alt = ''; return m; } const s = el('span', 'jno-logo'); s.innerHTML = MUNDO; return s; }
export function exibir(raiz: HTMLElement, texto: string, o: Exibir) {
  raiz.replaceChildren(...lerTexto(texto).map((l) => {
    const d = el('span', classe(l)), corpo = el('span', 'jno-dentro'), caixa = l.t === 'tarefa' || l.t === 'feita';
    if (caixa) { const i = el('i'); if (l.t === 'feita') i.innerHTML = OK; if (o.marcar) { const b = el('button', 'jno-marca', i); b.type = 'button'; b.setAttribute('role', 'checkbox'); b.setAttribute('aria-checked', String(l.t === 'feita')); b.setAttribute('aria-label', l.partes.map((p) => p.s || p.url).join('') || 'Tarefa'); b.onclick = (e) => { e.stopPropagation(); o.marcar!(l); }; d.append(b); } else d.append(el('span', 'jno-marca', i)); }
    if (l.t === 'item') d.append(el('i', 'jno-ponto'));
    for (const p of l.partes) {
      if (p.t === 'icone') { const s = el('span', 'jno-icone'); s.setAttribute('role', 'img'); s.setAttribute('aria-label', ICONES_NOTA[p.icone!].nome); s.innerHTML = desenhoIcone(p.icone!); corpo.append(s); }
      else if (p.t === 'mini') { const m = o.mini(p.tipo!, p.item!, p.s); if (o.tocarMini) { const b = el('button', 'jno-mini-botao', m); b.type = 'button'; b.setAttribute('aria-label', `Abrir ${p.s}`); b.onclick = (e) => { e.stopPropagation(); o.tocarMini!(p.tipo!, p.item!); }; corpo.append(b); } else corpo.append(m); }
      else if (p.t === 'elo') { const nome = el('span', '', nomeElo(p, o.elo)); if (o.tocarElo) { const a = el('a', 'jno-elo', logoElo(p.url!, o.elo), nome); a.href = p.url!; a.rel = 'noopener noreferrer'; a.onclick = (e) => { e.preventDefault(); e.stopPropagation(); o.tocarElo!(p); }; corpo.append(a); } else corpo.append(el('span', 'jno-elo', logoElo(p.url!, o.elo), nome)); }
      else corpo.append(p.t === 'forte' ? el('strong', '', p.s) : p.s);
    }
    if (!l.partes.length) corpo.append('\u200b'); d.append(corpo); if (o.tocarLinha) d.onclick = (e) => { e.stopPropagation(); o.tocarLinha!(l); }; return d;
  }));
}
