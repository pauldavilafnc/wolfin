/** No Joannes: p = fixada, u = atualizada em, o = ordem escolhida. */
export interface Nota { id: string; p?: number; u: number; o?: number }
/** Lugar da nota na lista. Quem nunca organizou vê a mais recente primeiro; depois de arrastar, vale a ordem escolhida e as novas entram no topo. */
export const lugar = (n: Nota) => n.o ?? n.u;
export const porLugar = (a: Nota, b: Nota) => Number(!!b.p) - Number(!!a.p) || lugar(b) - lugar(a);
/**
 * Recebe os ids da lista na ordem nova e devolve só as notas que precisam ser gravadas. Os lugares já ocupados são redistribuídos entre as mesmas notas,
 * então as que não estão na tela (filtro, arquivo) não saem do lugar. Todas ganham lugar fixo, para uma edição não desfazer a organização.
 */
export function reordenar<T extends Nota>(todas: T[], ids: string[]): T[] {
  const mapa = new Map(todas.map((n) => [n.id, n])), novo = new Map(todas.map((n) => [n.id, lugar(n)]));
  for (const fixada of [true, false]) { const g = ids.filter((id) => mapa.has(id) && !!mapa.get(id)!.p === fixada), v = g.map((id) => lugar(mapa.get(id)!)).sort((a, b) => b - a); v.forEach((x, i) => { if (i && x >= v[i - 1]) v[i] = v[i - 1] - 1; }); g.forEach((id, i) => novo.set(id, v[i])); }
  return todas.flatMap((n) => (n.o === novo.get(n.id) ? [] : [{ ...n, o: novo.get(n.id)! }]));
}
