import type { Editor, Comando } from './editor';
import { escreverIcone, escreverItem, formatarLinhas, marcarLinhas, type CorTexto, type Tam } from './texto';
/** O que cada botão da barra faz. Os botões precisam de preventDefault em pointerdown E mousedown, senão o toque tira o cursor do texto e fecha o teclado. */
export const porLista = (e: Editor, marca: '- [ ] ' | '- ') => { const [a, b] = e.onde(), [s, x, y] = marcarLinhas(e.texto(), a, b, marca); e.aplicar(s, a === b ? y : x, y); };
export const formatar = (e: Editor, p: { tam?: Tam; cor?: CorTexto }) => { const [a, b] = e.onde(); e.aplicar(...formatarLinhas(e.texto(), a, b, p)); };
export const porIcone = (e: Editor, nome: string) => { const [a, b] = e.onde(), s = e.texto(), x = `${escreverIcone(nome)} `; e.aplicar(s.slice(0, a) + x + s.slice(b).replace(/^ /, ''), a + x.length); };
/** A pessoa escolheu um item na lista do "#": ele troca o "#termo" que estava escrito. */
export const porItem = (e: Editor, c: Comando, i: Item) => { const s = e.texto(), x = `${escreverItem(i.tipo, i.id, i.titulo)} `; e.aplicar(s.slice(0, c.ini) + x + s.slice(c.fim).replace(/^ /, ''), c.ini + x.length); };
/** Liga ou desliga. Devolve false quando a escolha pega mais de uma linha: aí avise "Escolha um trecho de uma linha só". */
export function negrito(e: Editor): boolean {
  const [a, b] = e.onde(), s = e.texto(), m = s.slice(a, b);
  if (a === b) { e.focar(a); document.execCommand('bold'); return true; } if (m.includes('\n')) return false;
  if (s.slice(a - 2, a) === '**' && s.slice(b, b + 2) === '**') e.aplicar(s.slice(0, a - 2) + m + s.slice(b + 2), a - 2, b - 2);
  else if (m.startsWith('**') && m.endsWith('**') && m.length > 4) e.aplicar(s.slice(0, a) + m.slice(2, -2) + s.slice(b), a, b - 4);
  else e.aplicar(`${s.slice(0, a)}**${m}**${s.slice(b)}`, a + 2, b + 2); return true;
}
export interface Item { tipo: string; id: string; titulo: string; /** Também entra na busca: banco, categoria. */ sub?: string }
export const plano = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
/** Itens que batem com o que veio depois do "#", sem ligar para acento e maiúscula. A ordem recebida é mantida. */
export const acharItens = (l: Item[], termo: string, max = 12) => { const t = plano(termo).split(/\s+/).filter(Boolean); return l.filter((i) => { const p = plano(`${i.titulo} ${i.sub ?? ''}`); return t.every((x) => p.includes(x)); }).slice(0, max); };
