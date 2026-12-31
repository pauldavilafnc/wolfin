import type { Editor, Comando } from './editor';
import { escreverIcone, escreverItem, formatarLinhas, marcarLinhas, negritar, trocar, type CorTexto, type Tam } from './texto';
/** O que cada botão da barra faz. Os botões precisam de preventDefault em pointerdown E mousedown, senão o toque tira o cursor do texto e fecha o teclado. */
export const porLista = (e: Editor, marca: '- [ ] ' | '- ') => { const [a, b] = e.onde(), [s, x, y] = marcarLinhas(e.texto(), a, b, marca); e.aplicar(s, a === b ? y : x, y); };
export const formatar = (e: Editor, p: { tam?: Tam; cor?: CorTexto }) => { const [a, b] = e.onde(); e.aplicar(...formatarLinhas(e.texto(), a, b, p)); };
const por = (e: Editor, s: string, a: number, b: number, x: string) => { const [n, c] = trocar(s, a, b, x, true); e.aplicar(n.slice(0, c) + n.slice(c).replace(/^ /, ''), c); };
export const porIcone = (e: Editor, nome: string) => { const [a, b] = e.onde(), s = e.texto(), x = `${escreverIcone(nome)} `; por(e, s, a, b, x); };
/** A pessoa escolheu um item na lista do "#": ele troca o "#termo" que estava escrito. */
export const porItem = (e: Editor, c: Comando, i: Item) => { const s = e.texto(), x = `${escreverItem(i.tipo, i.id, i.titulo)} `; por(e, s, c.ini, c.fim, x); };
/** Liga ou desliga. Devolve false quando a escolha pega mais de uma linha: aí avise "Escolha um trecho de uma linha só". */
export function negrito(e: Editor): boolean {
  const [a, b] = e.onde(); if (a === b) { e.forte(); return true; }
  const r = negritar(e.texto(), a, b); if (r) e.aplicar(...r); return !!r;
}
export interface Item { tipo: string; id: string; titulo: string; /** Também entra na busca: banco, categoria. */ sub?: string }
export const plano = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
/** Itens que batem com o que veio depois do "#", sem ligar para acento e maiúscula. A ordem recebida é mantida. */
export const acharItens = (l: Item[], termo: string, max = 12) => { const t = plano(termo).split(/\s+/).filter(Boolean); return l.filter((i) => { const p = plano(`${i.titulo} ${i.sub ?? ''}`); return t.every((x) => p.includes(x)); }).slice(0, max); };
