/**
 * Gestos da lista de notas. Segurar 380 ms marca a nota; com o dedo ainda na tela, arrastar muda de lugar; com alguma marcada, tocar marca e desmarca.
 * A lista é um elemento cujos filhos são botões com data-id. Quem chama desenha a barra de ações. Religar depois de cada redesenho da lista, passando as marcadas.
 * Não redesenhe a lista enquanto `arrastando()` for verdadeiro.
 */
export interface Gestos { marcadas?: string[]; /** Falso no arquivo e durante a busca. */ mover: boolean; fixa(id: string): boolean; aoMarcar(ids: string[]): void; abrir(id: string): void; /** A ordem nova, inteira. Guarde com `reordenar`. */ aoOrdenar(ids: string[]): void; vibrar?(ms: number): void; /** Falso com animações desligadas. */ movimento?(): boolean }
interface Mao { id: string; x: number; y: number; gx: number; gy: number; anda: boolean; quadro: number }
export function ligarLista(c: HTMLElement, o: Gestos) {
  let sel = o.marcadas ?? [], mao: Mao | null = null, t = 0, pulou = false, ini = { x: 0, y: 0 }, dedo = -1;
  const filhos = () => [...c.children] as HTMLElement[], el = (id: string) => filhos().find((x) => x.dataset.id === id), ordem = () => filhos().map((x) => x.dataset.id!), move = () => o.movimento?.() ?? true, idDe = (e: Event) => (e.target as Element).closest?.<HTMLElement>('[data-id]')?.dataset.id;
  const pintar = () => { for (const x of filhos()) { const m = sel.includes(x.dataset.id!); x.classList.toggle('jno-marcada', m); if (sel.length) x.setAttribute('aria-pressed', String(m)); else x.removeAttribute('aria-pressed'); } c.toggleAttribute('data-selecao', !!sel.length); };
  const marcar = (ids: string[]) => { sel = ids; pintar(); o.aoMarcar(ids); };
  const colar = () => { const e = mao && el(mao.id); if (!mao || !e) return; e.style.transform = 'none'; const r = e.getBoundingClientRect(); e.style.transform = `translate(${mao.x - mao.gx - r.left}px, ${mao.y - mao.gy - r.top}px) scale(1.025)`; };
  /** Troca de lugar movendo as vizinhas, nunca a que está no dedo: tirar da página o elemento tocado cancela o gesto no Android. As vizinhas deslizam até o lugar novo. */
  const trocar = (id: string, i: number, j: number) => {
    const l = filhos(), antes = new Map(l.map((x) => [x, x.getBoundingClientRect()])), eu = el(id)!;
    if (j > i) for (let k = i + 1; k <= j; k++) c.insertBefore(l[k], eu); else { const depois = eu.nextSibling; for (let k = j; k < i; k++) c.insertBefore(l[k], depois); }
    if (move()) for (const x of filhos()) { if (x === eu) continue; const a = antes.get(x)!, n = x.getBoundingClientRect(), dx = a.left - n.left, dy = a.top - n.top; if (dx || dy) x.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: 190, easing: 'cubic-bezier(.2, .8, .3, 1)' }); }
    colar();
  };
  /** Está sobre outra nota do mesmo grupo (fixadas de um lado, demais do outro)? Troca de lugar com ela. */
  const conferir = () => {
    const m = mao; if (!m?.anda) return; const alt = el(m.id)!.offsetHeight, l = ordem(), i = l.indexOf(m.id);
    for (const x of filhos()) { const id = x.dataset.id!; if (id === m.id || o.fixa(id) !== o.fixa(m.id) || x.getAnimations().length) continue; const r = x.getBoundingClientRect(); if (m.x < r.left || m.x > r.right || m.y < r.top || m.y > r.bottom) continue;
      const j = l.indexOf(id); if (j > i ? m.y < r.bottom - alt : m.y > r.top + alt) return; trocar(m.id, i, j); o.vibrar?.(6); return; }
  };
  const andar = () => { const m = mao; if (!m?.anda) return; const cima = 120 - m.y, baixo = m.y - (innerHeight - 130), v = cima > 0 ? -Math.min(14, cima / 7) : baixo > 0 ? Math.min(14, baixo / 7) : 0; if (v) scrollBy({ top: v, behavior: 'instant' }); colar(); conferir(); m.quadro = requestAnimationFrame(andar); };
  const segurou = (id: string, x: number, y: number) => { pulou = true; o.vibrar?.(22); if (!sel.includes(id)) marcar([...sel, id]); const e = el(id); if (!e || !o.mover) return; const r = e.getBoundingClientRect(); mao = { id, x, y, gx: x - r.left, gy: y - r.top, anda: false, quadro: 0 }; };
  const descer = (e: PointerEvent) => { clearTimeout(t); pulou = false; const id = idDe(e); if (!id || e.button || !e.isPrimary) return; dedo = e.pointerId; ini = { x: e.clientX, y: e.clientY }; t = window.setTimeout(() => { t = 0; segurou(id, ini.x, ini.y); }, 380); };
  const mexer = (e: PointerEvent) => {
    if (e.pointerId !== dedo) return; const longe = Math.hypot(e.clientX - ini.x, e.clientY - ini.y); if (t && longe > 9) { clearTimeout(t); t = 0; }
    const m = mao; if (!m) return; m.x = e.clientX; m.y = e.clientY; if (!m.anda && longe > 10) { m.anda = true; el(m.id)?.classList.add('jno-na-mao'); m.quadro = requestAnimationFrame(andar); }
  };
  const soltar = (e: PointerEvent) => {
    if (e.pointerId !== dedo) return; dedo = -1; clearTimeout(t); t = 0; const m = mao; mao = null; if (!m?.anda) return; cancelAnimationFrame(m.quadro);
    const x = el(m.id)!, de = x.getBoundingClientRect(); x.style.transform = ''; x.classList.remove('jno-na-mao'); const p = x.getBoundingClientRect(); if (move()) x.animate([{ transform: `translate(${de.left - p.left}px, ${de.top - p.top}px) scale(1.025)` }, { transform: 'none' }], { duration: 200, easing: 'cubic-bezier(.2, .8, .3, 1)' });
    const l = ordem(); marcar([]); o.aoOrdenar(l);
  };
  // com a nota na mão, a página não rola; o menu do Android não aparece no lugar da seleção
  const rolar = (e: TouchEvent) => { if (mao || (pulou && dedo >= 0)) e.preventDefault(); };
  const menu = (e: Event) => { const id = idDe(e); if (!id) return; e.preventDefault(); if (!pulou && !mao && !sel.includes(id)) { clearTimeout(t); t = 0; if (dedo >= 0) segurou(id, ini.x, ini.y); else marcar([...sel, id]); } };
  const tocar = (e: Event) => { const id = idDe(e); if (!id) return; if (pulou) { pulou = false; return; } if (sel.length) marcar(sel.includes(id) ? sel.filter((x) => x !== id) : [...sel, id]); else o.abrir(id); };
  /** No teclado: com a nota marcada, setas para cima e para baixo mudam de lugar. */
  const tecla = (e: KeyboardEvent) => { const d = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0, id = idDe(e); if (!d || !id || !o.mover || !sel.includes(id)) return; e.preventDefault(); const l = ordem(), i = l.indexOf(id), j = i + d; if (!l[j] || o.fixa(l[j]) !== o.fixa(id)) return; trocar(id, i, j); o.aoOrdenar(ordem()); };
  c.addEventListener('pointerdown', descer); addEventListener('pointermove', mexer); addEventListener('pointerup', soltar); addEventListener('pointercancel', soltar); c.addEventListener('touchmove', rolar, { passive: false }); c.addEventListener('contextmenu', menu); c.addEventListener('click', tocar); c.addEventListener('keydown', tecla); pintar();
  return {
    limpar: () => { if (sel.length) marcar([]); }, marcadas: () => sel, arrastando: () => !!mao?.anda,
    soltar: () => { clearTimeout(t); if (mao) cancelAnimationFrame(mao.quadro); mao = null; c.removeEventListener('pointerdown', descer); removeEventListener('pointermove', mexer); removeEventListener('pointerup', soltar); removeEventListener('pointercancel', soltar); c.removeEventListener('touchmove', rolar); c.removeEventListener('contextmenu', menu); c.removeEventListener('click', tocar); c.removeEventListener('keydown', tecla); },
  };
}
