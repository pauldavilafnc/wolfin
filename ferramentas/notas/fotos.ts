/**
 * Fotos das notas, em IndexedDB próprio, sempre cifradas (AES-GCM).
 * A chave das fotos é sorteada uma vez e mora em S.org.fk, dentro dos dados do Joannes: quando a pessoa usa senha, S já vai cifrado e a chave vai junto.
 * Assim, criar, trocar ou tirar a senha não obriga a cifrar as fotos de novo.
 */
export interface FotoNota { id: string; l: number; a: number }
interface Parcela { iv: Uint8Array<ArrayBuffer>; b: ArrayBuffer }
interface Registro { id: string; quando: number; cheia: Parcela; mini: Parcela }
export type Tamanho = 'cheia' | 'mini';
const BANCO = 'joannes-notas-fotos', LIMITE = 40; export const MAX_POR_NOTA = 30;
const b64 = (u: Uint8Array) => { let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s); }, de64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
/** Para S.org.fk. Sorteie só quando não existir: trocar esta chave deixa as fotos antigas ilegíveis. */
export const novaChave = () => b64(crypto.getRandomValues(new Uint8Array(32)));
export const chaveOk = (v: unknown): v is string => typeof v === 'string' && /^[A-Za-z0-9+/]{43}=$/.test(v);
const importar64 = (k: string) => crypto.subtle.importKey('raw', de64(k), 'AES-GCM', false, ['encrypt', 'decrypt']);
const cifrar = async (k: CryptoKey, b: Blob): Promise<Parcela> => { const iv = crypto.getRandomValues(new Uint8Array(12)); return { iv, b: await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, await b.arrayBuffer()) }; };
const abrirParcela = async (k: CryptoKey, p: Parcela) => new Blob([await crypto.subtle.decrypt({ name: 'AES-GCM', iv: p.iv }, k, p.b)], { type: 'image/jpeg' });

const banco = () => new Promise<IDBDatabase>((ok, ruim) => { const r = indexedDB.open(BANCO, 1); r.onupgradeneeded = () => r.result.createObjectStore('fotos', { keyPath: 'id' }); r.onsuccess = () => { r.result.onversionchange = () => r.result.close(); ok(r.result); }; r.onerror = () => ruim(r.error); r.onblocked = () => ruim(new Error('banco ocupado')); });
async function mexer<T>(modo: IDBTransactionMode, f: (l: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> { const d = await banco(); try { return await new Promise((ok, ruim) => { const t = d.transaction('fotos', modo), q = f(t.objectStore('fotos')); t.oncomplete = () => ok(q ? q.result : undefined); t.onabort = () => ruim(t.error ?? new Error('Não gravou')); t.onerror = () => ruim(t.error); }); } finally { d.close(); } }

async function medir(b: Blob) { const u = URL.createObjectURL(b); try { const i = new Image(); i.src = u; await i.decode(); return { l: i.naturalWidth, a: i.naturalHeight }; } finally { URL.revokeObjectURL(u); } }
/** Reduz antes de desenhar, para foto de 50 MP não estourar a memória. */
async function reduzir(b: Blob, max: number): Promise<{ b: Blob; l: number; a: number }> {
  const m = await medir(b), k = Math.min(1, max / Math.max(m.l, m.a)), l = Math.max(1, Math.round(m.l * k)), a = Math.max(1, Math.round(m.a * k)), g = await createImageBitmap(b, { resizeWidth: l, resizeHeight: a, resizeQuality: 'high' });
  const c = document.createElement('canvas'); c.width = l; c.height = a; const x = c.getContext('2d')!; x.fillStyle = '#fff'; x.fillRect(0, 0, l, a); x.drawImage(g, 0, 0); g.close(); return { b: await new Promise<Blob>((ok, ruim) => c.toBlob((v) => (v ? ok(v) : ruim(new Error('Não gerou a imagem'))), 'image/jpeg', .88)), l, a };
}
const novoId = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
/** Guarda uma cópia de até 1600 px e uma pequena de 560 px. Erro QuotaExceededError quer dizer aparelho cheio; qualquer outro, imagem que não abriu. */
export async function guardarFoto(arquivo: Blob, fk: string): Promise<FotoNota> { if (!/^image\//.test(arquivo.type)) throw new Error('Não é imagem'); const c = await reduzir(arquivo, 1600), m = await reduzir(c.b, 560), k = await importar64(fk), id = novoId(), r: Registro = { id, quando: Date.now(), cheia: await cifrar(k, c.b), mini: await cifrar(k, m.b) }; await mexer('readwrite', (l) => { l.put(r); }); return { id, l: c.l, a: c.a }; }

const cache = new Map<string, Promise<string | null>>();
/** Endereço blob: para pôr no <img>, ou null se a foto não existe. Guarda os 40 últimos. */
export function enderecoFoto(id: string, tam: Tamanho, fk: string): Promise<string | null> {
  const n = `${id}|${tam}`; let p = cache.get(n); if (p) { cache.delete(n); cache.set(n, p); return p; }
  p = (async () => { const r = await mexer<Registro>('readonly', (l) => l.get(id)); return r ? URL.createObjectURL(await abrirParcela(await importar64(fk), r[tam])) : null; })().catch(() => null); cache.set(n, p);
  if (cache.size > LIMITE) { const v = cache.keys().next().value!; void cache.get(v)!.then((u) => u && URL.revokeObjectURL(u)); cache.delete(v); } return p;
}
/** Chamar ao bloquear o aplicativo e ao trocar de dados: nenhuma foto aberta fica na memória. */
export function esquecerAbertas() { cache.forEach((p) => void p.then((u) => u && URL.revokeObjectURL(u))); cache.clear(); }
/** Apaga as fotos que nenhuma nota usa, nem as da lixeira. As de menos de um dia ficam: a nota pode ainda não ter sido gravada, e há o Desfazer. */
export async function varrerFotos(emUso: Set<string>, idade = 864e5) { const l = (await mexer<Registro[]>('readonly', (s) => s.getAll())) ?? [], fora = l.filter((r) => !emUso.has(r.id) && Date.now() - r.quando > idade).map((r) => r.id); if (fora.length) await mexer('readwrite', (s) => { fora.forEach((i) => s.delete(i)); }); return fora.length; }
const paraUrl = async (b: Blob) => `data:image/jpeg;base64,${b64(new Uint8Array(await b.arrayBuffer()))}`, deUrl = (s: unknown) => { const m = typeof s === 'string' ? /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(s) : null; if (!m) throw new Error('Imagem inválida'); return new Blob([de64(m[1])], { type: 'image/jpeg' }); };
/** Para o backup: fotos abertas em texto. Quem chama decide se o arquivo final vai cifrado. */
export async function exportarFotos(ids: string[], fk: string) { const k = await importar64(fk), o: Record<string, { cheia: string; mini: string }> = {}; for (const id of new Set(ids)) { const r = await mexer<Registro>('readonly', (l) => l.get(id)); if (r) try { o[id] = { cheia: await paraUrl(await abrirParcela(k, r.cheia)), mini: await paraUrl(await abrirParcela(k, r.mini)) }; } catch { /* foto de outra chave: fica de fora */ } } return o; }
/** Do backup para o aparelho, cifrando com a chave dos dados que estão entrando. Devolve os ids que entraram; tire das notas os que faltarem. */
export async function importarFotos(o: unknown, fk: string) { const ok = new Set<string>(); if (!o || typeof o !== 'object') return ok; const k = await importar64(fk); for (const [id, f] of Object.entries(o as Record<string, { cheia?: unknown; mini?: unknown }>)) { if (!/^[\w-]{1,60}$/.test(id) || !f) continue; let r: Registro; try { r = { id, quando: Date.now(), cheia: await cifrar(k, deUrl(f.cheia)), mini: await cifrar(k, deUrl(f.mini)) }; } catch { continue; /* foto estragada: a nota entra sem ela */ } await mexer('readwrite', (l) => { l.put(r); }); ok.add(id); } esquecerAbertas(); return ok; }
/** Só para "Voltar ao início", que apaga tudo. */
export const apagarTodas = () => { esquecerAbertas(); return new Promise<void>((ok) => { const r = indexedDB.deleteDatabase(BANCO); r.onsuccess = r.onerror = r.onblocked = () => ok(); }); };
