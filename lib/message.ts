'use client';
import { putRemote } from './etude-sync';
import { searchBooks } from './bible-books';
import { BOOKS } from './refs';

/**
 * « PRÉPARER UN MESSAGE » : les passages choisis (plusieurs livres possibles),
 * partagés entre l'onglet Message, les versets clés proposés et la bulle d'un verset.
 * Même stockage que l'onglet Message (appareil « pq-atelier » + compte).
 */
export type PassageMsg = { book: number; chapter: number; label: string; pourquoi?: string; versets?: string[]; vs?: number[] };
const K = 'pq-atelier';
export const EVT_MESSAGE = 'pq-message';
export const cleP = (p: PassageMsg) => `${p.book}-${p.chapter}-${p.label}`;

/** « 28-39 », « 14 », « 1,3,5 » à partir d'une liste de versets. */
export function plage(vs: number[]) {
  const s = [...new Set(vs)].sort((a, b) => a - b);
  if (!s.length) return '';
  const out: string[] = []; let a = s[0], b = s[0];
  for (const v of s.slice(1)) { if (v === b + 1) { b = v; continue; } out.push(a === b ? `${a}` : `${a}-${b}`); a = b = v; }
  out.push(a === b ? `${a}` : `${a}-${b}`);
  return out.join(',');
}

/** « Romains 8.28-39 », « Psaumes 139.14 », « jean 15 » → un passage (ou null). */
export function passageDe(txt: string): PassageMsg | null {
  const m = txt.trim().replace(/\s+/g, ' ').match(/^(.*?[A-Za-zÀ-ÿ].*?)\s*(\d+)(?:\s*[.,:]\s*(\d+)(?:\s*[-–]\s*(\d+))?)?$/);
  const id = m ? searchBooks(m[1]).ids[0] : undefined;
  const ch = m ? +m[2] : 0;
  if (!m || !id || !ch || ch > BOOKS[id - 1][2]) return null;
  const vs = m[3] ? (m[4] ? Array.from({ length: Math.max(0, +m[4] - +m[3]) + 1 }, (_, i) => +m[3] + i) : [+m[3]]) : undefined;
  return { book: id, chapter: ch, label: `${BOOKS[id - 1][1]} ${ch}${vs ? '.' + plage(vs) : ''}`, vs };
}

/** Des versets d'un chapitre → un passage. */
export const passageVersets = (book: number, chapter: number, vs: number[]): PassageMsg =>
  ({ book, chapter, label: `${BOOKS[book - 1][1]} ${chapter}.${plage(vs)}`, vs: [...new Set(vs)].sort((a, b) => a - b) });

function lire(): any {
  try { return JSON.parse(localStorage.getItem(K) || 'null') ?? {}; } catch { return {}; }
}
export function passagesMessage(): PassageMsg[] {
  const x = lire();
  return Array.isArray(x.refs) ? x.refs : (x.ref ? [x.ref] : []);
}
/** Ce verset fait-il partie d'un passage de mon message ? */
export function versetDansMessage(book: number, chapter: number, verse: number) {
  return passagesMessage().some(p => p.book === book && p.chapter === chapter && (p.vs ? p.vs.includes(verse) : !/\./.test(p.label.split(' ').pop() ?? '')));
}
/** Ajoute ou retire un passage de mon message. */
export function basculerMessage(p: PassageMsg, ajouter?: boolean) {
  const x = lire();
  const refs = passagesMessage();
  const dedans = refs.some(r => cleP(r) === cleP(p));
  const veut = ajouter ?? !dedans;
  const n = veut ? (dedans ? refs : [...refs, p]) : refs.filter(r => cleP(r) !== cleP(p));
  const etat = { phase: 'theme', theme: '', passages: null, lu: false, n: {}, public: '', res: null, ...x, refs: n, t: Date.now() };
  delete (etat as any).ref;
  try { localStorage.setItem(K, JSON.stringify(etat)); } catch {}
  putRemote('atelier', JSON.stringify(etat));
  window.dispatchEvent(new Event(EVT_MESSAGE));
  return veut;
}
/** Retire ce verset de mon message (des passages d'un seul verset ou qui le contiennent). */
export function retirerVersetMessage(book: number, chapter: number, verse: number) {
  passagesMessage().filter(p => p.book === book && p.chapter === chapter && p.vs?.includes(verse)).forEach(p => basculerMessage(p, false));
}
