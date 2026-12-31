import * as texto from './texto';
import * as acoes from './acoes';
import * as fotos from './fotos';
import { criarEditor } from './editor';
import { exibir, logoElo, nomeElo } from './exibir';
import { ligarLista } from './lista';
import { lugar, porLugar, reordenar } from './ordem';
import { GRUPOS_ICONES, ICONES_NOTA, desenhoIcone } from './icones';
import css from './notas.css';
if (!document.getElementById('jno-css')) { const e = document.createElement('style'); e.id = 'jno-css'; e.textContent = css; document.head.append(e); }
/** Tudo o que o index.html do Joannes precisa, em window.JNotas. */
(window as unknown as { JNotas: object }).JNotas = { ...texto, ...acoes, fotos, criarEditor, exibir, logoElo, nomeElo, ligarLista, lugar, porLugar, reordenar, GRUPOS_ICONES, ICONES_NOTA, desenhoIcone };
