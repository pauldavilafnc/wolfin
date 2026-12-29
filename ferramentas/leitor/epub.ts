/** Gera um EPUB 3 (com índice antigo junto, para leitores velhos) no próprio aparelho. Sem compressão: os livros são pequenos. */
export interface Ebook { id: string; g: string; t: string; s: string; cor: [string, string]; go: [string, string]; f: string[]; c: [string, string][] }
export type Fontes = Record<string, [string, string]>;
const x = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
let T: Uint32Array | null = null;
function crc(b: Uint8Array) { if (!T) { T = new Uint32Array(256); for (let i = 0; i < 256; i++) { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1; T[i] = c >>> 0; } } let r = ~0; for (let i = 0; i < b.length; i++) r = (r >>> 8) ^ T[(r ^ b[i]) & 255]; return ~r >>> 0; }
export function zipar(arqs: [string, Uint8Array][]): Blob {
  const cod = new TextEncoder(), partes: Uint8Array[] = [], dir: Uint8Array[] = []; let pos = 0;
  for (const [nome, d] of arqs) {
    const n = cod.encode(nome), h = new DataView(new ArrayBuffer(30)), c = new DataView(new ArrayBuffer(46)), k = crc(d);
    // data fixa (1/1/2027): o mesmo livro gera sempre o mesmo arquivo
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 10, true); h.setUint16(6, 0x0800, true); h.setUint16(12, 0x5e21, true); h.setUint32(14, k, true); h.setUint32(18, d.length, true); h.setUint32(22, d.length, true); h.setUint16(26, n.length, true);
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 10, true); c.setUint16(6, 10, true); c.setUint16(8, 0x0800, true); c.setUint16(14, 0x5e21, true); c.setUint32(16, k, true); c.setUint32(20, d.length, true); c.setUint32(24, d.length, true); c.setUint16(28, n.length, true); c.setUint32(42, pos, true);
    partes.push(new Uint8Array(h.buffer), n, d); dir.push(new Uint8Array(c.buffer), n); pos += 30 + n.length + d.length;
  }
  const tam = dir.reduce((s, d) => s + d.length, 0), f = new DataView(new ArrayBuffer(22)); f.setUint32(0, 0x06054b50, true); f.setUint16(8, arqs.length, true); f.setUint16(10, arqs.length, true); f.setUint32(12, tam, true); f.setUint32(16, pos, true);
  return new Blob([...partes, ...dir, new Uint8Array(f.buffer)] as BlobPart[], { type: 'application/epub+zip' });
}
async function capaJpg(url: string): Promise<Uint8Array> {
  const im = new Image(); im.src = url; await im.decode(); const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext('2d')!.drawImage(im, 0, 0);
  const b = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/jpeg', .88)); if (!b) throw new Error('capa'); return new Uint8Array(await b.arrayBuffer());
}
export async function epub(b: Ebook, F: Fontes, html: (t: string) => string): Promise<Blob> {
  const cod = new TextEncoder(), id = `joannes-${b.id}`, capa = await capaJpg(`capas/${b.id}.webp`);
  const pag = (t: string, corpo: string, tipo = '') => `<?xml version="1.0" encoding="utf-8"?>\n<!DOCTYPE html>\n<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="pt-BR" xml:lang="pt-BR"><head><title>${x(t)}</title><link rel="stylesheet" type="text/css" href="livro.css"/></head><body${tipo ? ` epub:type="${tipo}"` : ''}>${corpo}</body></html>`;
  const caps = b.c.map(([t, c], i) => ({ h: `c${i + 1}.xhtml`, t, d: pag(t, `<p class="n">Capítulo ${i + 1}</p><h1>${x(t)}</h1>${html(c).replace(/<(\/?)h4/g, '<$1h2')}`, 'bodymatter') }));
  caps.push({ h: 'fim.xhtml', t: 'De onde vieram as informações', d: pag('De onde vieram as informações', `<h1>De onde vieram as informações</h1><ul>${b.f.filter((k) => F[k]).map((k) => `<li><a href="${x(F[k][1])}">${x(F[k][0])}</a></li>`).join('')}</ul><p>Conferido em dezembro de 2026. Taxas e regras mudam. Conteúdo educativo, não é recomendação de investimento.</p><p>© 2027 Joannes. Seu dinheiro, suas regras.</p>`, 'backmatter') });
  const nav = pag('Índice', `<nav epub:type="toc" id="toc"><h1>Índice</h1><ol>${caps.map((c) => `<li><a href="${c.h}">${x(c.t)}</a></li>`).join('')}</ol></nav>`);
  const ncx = `<?xml version="1.0" encoding="utf-8"?>\n<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1"><head><meta name="dtb:uid" content="${id}"/></head><docTitle><text>${x(b.t)}</text></docTitle><navMap>${caps.map((c, i) => `<navPoint id="n${i}" playOrder="${i + 1}"><navLabel><text>${x(c.t)}</text></navLabel><content src="${c.h}"/></navPoint>`).join('')}</navMap></ncx>`;
  const opf = `<?xml version="1.0" encoding="utf-8"?>\n<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="id" xml:lang="pt-BR"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="id">${id}</dc:identifier><dc:title>${x(b.t)}</dc:title><dc:creator>Joannes</dc:creator><dc:language>pt-BR</dc:language><dc:publisher>Joannes</dc:publisher><dc:description>${x(b.s)}</dc:description><dc:subject>Educação financeira</dc:subject><dc:date>2027</dc:date><dc:rights>© 2027 Joannes. Todos os direitos reservados.</dc:rights><meta property="dcterms:modified">2027-01-01T00:00:00Z</meta><meta name="cover" content="capa"/></metadata><manifest><item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/><item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/><item id="css" href="livro.css" media-type="text/css"/><item id="capa" href="capa.jpg" media-type="image/jpeg" properties="cover-image"/><item id="pcapa" href="capa.xhtml" media-type="application/xhtml+xml"/>${caps.map((c, i) => `<item id="p${i}" href="${c.h}" media-type="application/xhtml+xml"/>`).join('')}</manifest><spine toc="ncx"><itemref idref="pcapa"/>${caps.map((_, i) => `<itemref idref="p${i}"/>`).join('')}</spine></package>`;
  const css = `body{line-height:1.5}h1{font-size:1.5em;line-height:1.2;margin:.2em 0 1em}h2{font-size:1.15em;margin:1.3em 0 .4em}.n{color:${b.cor[1]};font-weight:bold;margin:0}.ebd{font-weight:bold;border-left:4px solid ${b.cor[1]};padding-left:.8em}.ebx{border:1px solid #999;padding:.7em}.ebx b{display:block;font-size:.85em}.capa{text-align:center;margin:0}.capa img{max-width:100%;max-height:100%}`;
  const t = (s: string) => cod.encode(s);
  return zipar([['mimetype', t('application/epub+zip')], ['META-INF/container.xml', t('<?xml version="1.0"?>\n<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="livro/livro.opf" media-type="application/oebps-package+xml"/></rootfiles></container>')], ['livro/livro.opf', t(opf)], ['livro/nav.xhtml', t(nav)], ['livro/toc.ncx', t(ncx)], ['livro/livro.css', t(css)], ['livro/capa.jpg', capa], ['livro/capa.xhtml', t(pag('Capa', `<p class="capa"><img src="capa.jpg" alt="Capa de ${x(b.t)}"/></p>`, 'cover'))], ...caps.map((c) => [`livro/${c.h}`, t(c.d)] as [string, Uint8Array])]);
}
