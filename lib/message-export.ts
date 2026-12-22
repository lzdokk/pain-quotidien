'use client';
/**
 * Export d'un message préparé (onglet « Message ») en PDF ou en Word (.docx),
 * avec la même mise en page que dans l'app : bandeau, déroulé minuté, verset clé,
 * parabole, points numérotés (verset en entier, pistes pour développer, transition),
 * conclusion et conseils.
 *
 * PDF : la mise en page se fait PAGE PAR PAGE (chaque bloc est mesuré puis rangé
 * dans une page A4) : aucun bloc n'est jamais coupé entre deux pages.
 * Les deux bibliothèques ne se chargent qu'au moment du clic.
 */

export type PisteMsg = { type: string; texte: string; ref?: string; citation?: string };
export type PointMsg = { titre: string; verset: string; texte: string; image: string; citation?: string; minutes?: number; developper?: PisteMsg[]; transition?: string };
export type MessageMsg = { titre: string; theme: string; verset: string; parabole: string; points: PointMsg[]; conclusion: string;
  min_parabole?: number; min_conclusion?: number; conseils?: string[] };
export type MetaMsg = { passages: string; public?: string; duree?: number; marque?: string };
/** « precher » : avec le temps, les pistes pour développer, les transitions et les conseils.
 *  « partager » : le message seul, à offrir à quelqu'un pour qu'il le médite. */
export type ModeMsg = 'precher' | 'partager';
/** La version « à partager » : sans tout ce qui sert à celui qui le présente. */
export function versionPartage(m: MessageMsg): MessageMsg {
  return { ...m, min_parabole: undefined, min_conclusion: undefined, conseils: [],
    points: m.points.map(p => ({ ...p, minutes: undefined, developper: [], transition: '' })) };
}
const preparer = (m: MessageMsg, meta: MetaMsg, mode: ModeMsg): [MessageMsg, MetaMsg] => mode === 'partager'
  ? [versionPartage(m), { passages: meta.passages, marque: 'Pain de Vie · À méditer' }]
  : [m, meta];

const BLEU = '4E6A85', BLEU_F = '33485C', ENCRE = '1B2229', GRIS = '5B6670', DOUX = 'EEF2F6', CREME = 'F6F4EF';
const PISTE: Record<string, [string, string]> = {
  verset: ['Lire', BLEU], histoire: ['Raconter', 'B7793A'], question: ['Demander', '6B7F4E'], explication: ['Expliquer', '7A6A9A']
};

const esc = (s: any) => String(s ?? '').replace(/[<>&]/g, m => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[m]!));
/** **gras** → <b>, le reste échappé. */
const riche = (s: string) => esc(s).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
const paras = (s: string) => String(s ?? '').split(/\n+/).map(x => x.trim()).filter(Boolean);
const versetEtRef = (v: string) => { const m = v.match(/^(.*?)\s*\(([^()]+)\)\s*$/); return m ? { txt: m[1], ref: m[2] } : { txt: v, ref: '' }; };
const nomFichier = (s: string) => (s || 'Message').replace(/[\\/:*?"<>|«»]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
const metaLigne = (meta: MetaMsg) => [meta.public, meta.duree ? `${meta.duree} min` : '', meta.passages].filter(Boolean).join('  ·  ');
const dateFr = () => new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
const mn = (x?: number) => (x && x > 0 ? `${Math.round(x)} min` : '');
const deroule = (m: MessageMsg) => [
  mn(m.min_parabole) && ['Parabole', mn(m.min_parabole)],
  ...m.points.map((p, i) => mn(p.minutes) && [String(i + 1), mn(p.minutes)]),
  mn(m.min_conclusion) && ['Fin', mn(m.min_conclusion)]
].filter(Boolean) as [string, string][];

/* ───────────── PDF ───────────── */
// A4 avec 12 mm de marge : zone utile 186 × 273 mm. html2pdf rend la page à 186 mm = 703 px de
// large, puis découpe l'image tous les floor(2 × 703 × 273/186) / 2 = 1031,5 px : chaque page HTML
// fait exactement cette hauteur, donc chaque page HTML devient une page PDF, sans rien couper.
const LARGEUR = 703, HAUTEUR = 1031.5, PIED = 34;

const CSS = `
*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.x-pages *,.x-mesure *{letter-spacing:0;animation:none;transition:none}
.x-pages{width:${LARGEUR}px}
.x-pages .x-pg:last-child{height:${HAUTEUR - 4}px}
.x-pg{width:${LARGEUR}px;height:${HAUTEUR}px;position:relative;overflow:hidden;background:#fff;color:#${ENCRE};
 font-family:'Iowan Old Style','Palatino Linotype',Palatino,Georgia,serif;line-height:1.62}
.x-mesure{width:${LARGEUR}px;color:#${ENCRE};font-family:'Iowan Old Style','Palatino Linotype',Palatino,Georgia,serif;line-height:1.62}
.x-blk{display:flow-root;padding-bottom:16px}
.x-blk>*:first-child{margin-top:0}.x-blk>*:last-child{margin-bottom:0}
.x-sans{font-family:-apple-system,'Helvetica Neue',Arial,sans-serif}
.x-band{background:linear-gradient(125deg,#5d7d9b,#${BLEU} 45%,#${BLEU_F});color:#fff;border-radius:28px;padding:28px 34px 26px}
.x-brand{font-weight:700;text-transform:uppercase;font-size:10.5px;color:#dce5ee;word-spacing:2px}
.x-band h1{font-size:30px;font-weight:600;margin:10px 0 8px;line-height:1.15}
.x-band .x-th{font-size:15.5px;line-height:1.45;margin:0;color:#f2f5f8}
.x-band .x-meta{font-size:11.5px;color:#c8d4df;margin-top:10px}
.x-der{display:flex;flex-wrap:wrap;gap:6px}
.x-der span{display:inline-flex;align-items:center;gap:6px;padding:4px 11px 4px 4px;border-radius:99px;background:#${DOUX};font-size:11.5px;font-weight:600;color:#3a434b}
.x-der b{min-width:22px;height:22px;padding:0 7px;border-radius:99px;background:#${BLEU};color:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:10.5px}
.x-lbl{font-size:10.5px;font-weight:700;text-transform:uppercase;color:#${BLEU};margin:0 0 6px;word-spacing:2px}
.x-lbl i{font-style:normal;text-transform:none;color:#8a96a1}
.x-verset{background:#${DOUX};border-radius:24px;padding:18px 24px;font-size:17px;font-style:italic;line-height:1.6}
.x-ref{display:inline-block;font-style:normal;font-size:11px;font-weight:700;color:#${BLEU};border:1px solid #c9d5e0;border-radius:99px;padding:2px 10px;background:#fff}
.x-verset .x-ref{margin-top:8px}
.x-par{background:#${CREME};border-radius:24px;padding:18px 24px}
.x-par p{font-style:italic;font-size:15.5px;line-height:1.7;margin:0 0 6px;color:#3a434b}
.x-tete{display:flex;gap:16px}
.x-n{flex:none;width:36px;height:36px;border-radius:50%;background:#${BLEU};color:#fff;font-weight:700;font-size:15px;display:flex;align-items:center;justify-content:center;margin-top:2px}
.x-corps{flex:1;min-width:0}
.x-suite{padding-left:52px}
.x-pages h2,.x-mesure h2{letter-spacing:0;font-size:17.5px;margin:4px 0 8px;line-height:1.3;font-weight:600}
.x-pages h2 .x-ref,.x-mesure h2 .x-ref{margin-left:8px;vertical-align:3px}
.x-pages h2 .x-min,.x-mesure h2 .x-min{margin-left:8px;font-size:11.5px;color:#8a96a1;font-weight:600}
.x-t{margin:0 0 7px;font-size:14.5px;line-height:1.68;color:#2c343b}
.x-cit{font-style:italic;font-size:14.5px;line-height:1.6;color:#${ENCRE};background:#${DOUX};border-radius:16px;padding:10px 14px;margin:0 0 9px}
.x-img{font-style:italic;color:#${GRIS};border-left:2px solid #c9d5e0;padding-left:12px;margin:0;font-size:14.5px;line-height:1.6}
.x-dev{border:1.5px solid #dfe6ed;background:#fbfcfd;border-radius:20px;padding:12px 16px}
.x-dev .x-lbl{margin-bottom:4px}
.x-pi{display:flex;gap:10px;align-items:flex-start;margin-top:8px}
.x-pi .x-tag{flex:none;padding:3px 10px;border-radius:99px;color:#fff;font-size:10.5px;font-weight:700;margin-top:2px}
.x-pi p{margin:0 0 3px;font-size:13.5px;line-height:1.6;color:#2c343b}
.x-pi .x-pc{font-style:italic;color:#${ENCRE}}
.x-tr{margin:0;font-size:13.5px;font-weight:600;color:#${BLEU}}
.x-fin{background:#${DOUX};border-radius:24px;padding:18px 24px}
.x-fin p{margin:0 0 6px;font-size:15px;line-height:1.7}
.x-cons{border-radius:24px;padding:16px 24px;border:1px solid #dfe6ed}
.x-cons ul{margin:4px 0 0;padding-left:18px}.x-cons li{margin:4px 0;font-size:13.5px;line-height:1.6}
.x-pied{position:absolute;left:0;right:0;bottom:0;height:${PIED - 10}px;border-top:1px solid #e7eaef;padding-top:8px;
 font-size:10px;color:#9aa4ad;display:flex;justify-content:space-between}
`;

/** Les blocs du message, dans l'ordre. Chaque bloc reste entier sur une page. */
function blocs(m: MessageMsg, meta: MetaMsg): string[] {
  const v = versetEtRef(m.verset);
  const out: string[] = [];
  out.push(`<div class="x-band"><div class="x-brand x-sans">${esc(meta.marque ?? 'Pain de Vie · Message')}</div><h1>${esc(m.titre)}</h1>
    <p class="x-th x-sans">${riche(m.theme)}</p><div class="x-meta x-sans">${esc(metaLigne(meta))}</div></div>`);
  const d = deroule(m);
  if (d.length) out.push(`<div class="x-lbl x-sans">Déroulé</div><div class="x-der x-sans">${d.map(([a, b]) => `<span><b>${esc(a)}</b>${esc(b)}</span>`).join('')}</div>`);
  out.push(`<div class="x-verset">${riche(v.txt)}${v.ref ? `<br><span class="x-ref x-sans">${esc(v.ref)}</span>` : ''}</div>`);
  const pp = paras(m.parabole);
  out.push(`<div class="x-par"><div class="x-lbl x-sans">La parabole${mn(m.min_parabole) ? ` <i>· ${mn(m.min_parabole)}</i>` : ''}</div>${pp.map(p => `<p>${riche(p)}</p>`).join('')}</div>`);
  m.points.forEach((p, i) => {
    const tx = paras(p.texte);
    // Tête du point : numéro, titre, verset en entier et premier paragraphe ensemble.
    out.push(`<div class="x-tete"><div class="x-n x-sans">${i + 1}</div><div class="x-corps">
      <h2 class="x-sans">${esc(p.titre)}${p.verset ? `<span class="x-ref">${esc(p.verset)}</span>` : ''}${mn(p.minutes) ? `<span class="x-min">${mn(p.minutes)}</span>` : ''}</h2>
      ${p.citation ? `<p class="x-cit">« ${esc(p.citation)} »</p>` : ''}
      ${tx[0] ? `<p class="x-t x-sans">${riche(tx[0])}</p>` : ''}
      ${tx.length <= 1 && p.image ? `<p class="x-img">${riche(p.image)}</p>` : ''}</div></div>`);
    tx.slice(1).forEach((t, j) => out.push(`<div class="x-suite"><p class="x-t x-sans">${riche(t)}</p>${j === tx.length - 2 && p.image ? `<p class="x-img">${riche(p.image)}</p>` : ''}</div>`));
    const dv = p.developper ?? [];
    dv.forEach((x, j) => {
      const [nom, coul] = PISTE[x.type] ?? ['Idée', BLEU];
      out.push(`<div class="x-suite"><div class="x-dev x-sans">${j === 0 ? `<div class="x-lbl">Pour développer</div>` : ''}
        <div class="x-pi"><span class="x-tag" style="background:#${coul}">${nom}</span><div>
        ${x.type === 'verset' && x.ref ? `<p><span class="x-ref">${esc(x.ref)}</span></p>` : ''}
        ${x.citation ? `<p class="x-pc" style="font-family:'Iowan Old Style',Palatino,Georgia,serif">« ${esc(x.citation)} »</p>` : ''}
        <p>${riche(x.texte)}</p></div></div></div></div>`);
    });
    if (p.transition && i < m.points.length - 1) out.push(`<div class="x-suite"><p class="x-tr x-sans">→ ${riche(p.transition)}</p></div>`);
  });
  out.push(`<div class="x-fin"><div class="x-lbl x-sans">Ce que la parabole nous dit${mn(m.min_conclusion) ? ` <i>· ${mn(m.min_conclusion)}</i>` : ''}</div>${paras(m.conclusion).map(p => `<p class="x-sans">${riche(p)}</p>`).join('')}</div>`);
  if (m.conseils?.length) out.push(`<div class="x-cons x-sans"><div class="x-lbl">Conseils pour le dire</div><ul>${m.conseils.map(c => `<li>${riche(c)}</li>`).join('')}</ul></div>`);
  return out;
}

let html2pdfP: Promise<void> | null = null;
const chargerHtml2Pdf = () => html2pdfP ??= new Promise<void>((ok, ko) => {
  if ((window as any).html2pdf) return ok();
  const s = document.createElement('script');
  s.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.2/html2pdf.bundle.min.js';
  s.onload = () => ok(); s.onerror = () => { html2pdfP = null; ko(new Error('html2pdf')); };
  document.head.appendChild(s);
});

/** Sur iPhone : feuille de partage (Enregistrer dans Fichiers, Word, Mail…) ; ailleurs : téléchargement. */
async function livrer(blob: Blob, nom: string) {
  const f = new File([blob], nom, { type: blob.type });
  const nav: any = navigator;
  const mobile = /iPhone|iPad|Android/i.test(navigator.userAgent);
  if (mobile && nav.canShare?.({ files: [f] })) {
    try { await nav.share({ files: [f], title: nom }); return; } catch (x: any) { if (x?.name === 'AbortError') return; }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = nom;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export async function exporterPdf(m0: MessageMsg, meta0: MetaMsg, mode: ModeMsg = 'precher') {
  const [m, meta] = preparer(m0, meta0, mode);
  await chargerHtml2Pdf();
  // Derrière la page (pas hors écran : sinon la capture sort blanche).
  const c = document.createElement('div');
  c.style.cssText = `position:fixed;left:0;top:0;width:${LARGEUR}px;background:#fff;z-index:-1;pointer-events:none`;
  document.body.appendChild(c);
  try {
    // 1. Mesurer chaque bloc.
    const liste = blocs(m, meta);
    c.innerHTML = `<style>${CSS}</style><div class="x-mesure">${liste.map(b => `<div class="x-blk">${b}</div>`).join('')}</div>`;
    // Polices prêtes (sans jamais attendre plus d'une seconde et demie).
    try { await Promise.race([(document as any).fonts?.ready, new Promise(r => setTimeout(r, 1500))]); } catch {}
    const hauts = [...c.querySelectorAll('.x-mesure > .x-blk')].map(e => (e as HTMLElement).getBoundingClientRect().height);
    // 2. Ranger les blocs dans des pages (un bloc ne se coupe jamais).
    const dispo = Math.floor(HAUTEUR - PIED);
    const pages: string[][] = [[]]; let reste = dispo;
    liste.forEach((b, i) => {
      const h = Math.ceil(hauts[i]);
      if (h > reste && pages[pages.length - 1].length) { pages.push([]); reste = dispo; }
      pages[pages.length - 1].push(b); reste -= h;
    });
    const n = pages.length;
    c.innerHTML = `<style>${CSS}</style><div class="x-pages">` + pages.map((pg, i) => `<div class="x-pg">${pg.map(b => `<div class="x-blk">${b}</div>`).join('')}
      <div class="x-pied x-sans"><span>Pain de Vie · ${esc(m.titre)}</span><span>${esc(dateFr())} · page ${i + 1} / ${n}</span></div></div>`).join('') + '</div>';
    // 3. Une seule capture : les pages HTML tombent pile sur les pages A4.
    const blob: Blob = await (window as any).html2pdf().set({
      margin: [12, 12, 12, 12],
      image: { type: 'jpeg', quality: 0.96 },
      html2canvas: { scale: 2, backgroundColor: '#ffffff', useCORS: true, scrollX: 0, scrollY: 0 },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
      pagebreak: { mode: [] }
    }).from(c.querySelector('.x-pages')).outputPdf('blob');
    await livrer(blob, `${nomFichier(m.titre)}.pdf`);
  } finally { c.remove(); }
}

/* ───────────── Word (.docx) ───────────── */
export async function exporterWord(m0: MessageMsg, meta0: MetaMsg, mode: ModeMsg = 'precher') {
  const [m, meta] = preparer(m0, meta0, mode);
  const d = await import('docx');
  const { Document, Packer, Paragraph, TextRun, AlignmentType, BorderStyle, ShadingType, Footer, PageNumber, Table, TableRow, TableCell, WidthType } = d;
  const SERIF = 'Georgia', SANS = 'Helvetica Neue';
  // **gras** → morceaux de texte
  const runs = (s: string, o: Record<string, any> = {}) => String(s ?? '').split(/(\*\*[^*]+\*\*)/).filter(Boolean)
    .map(x => new TextRun({ text: x.replace(/^\*\*|\*\*$/g, ''), bold: /^\*\*/.test(x) || o.bold, ...o }));
  const fond = (fill: string) => ({ type: ShadingType.CLEAR, color: 'auto', fill });
  const SANS_BORD = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
  const TIRETS = { style: BorderStyle.DASHED, size: 6, color: 'C9D5E0' };
  // Une « carte » : un tableau d'une seule cellule, qui ne se coupe pas entre deux pages.
  const boite = (fill: string | null, enfants: any[], after = 240, bord: any = SANS_BORD, retrait = 0) => [new Table({
    width: { size: 100, type: WidthType.PERCENTAGE }, indent: retrait ? { size: retrait, type: WidthType.DXA } : undefined,
    borders: { top: SANS_BORD, bottom: SANS_BORD, left: SANS_BORD, right: SANS_BORD, insideHorizontal: SANS_BORD, insideVertical: SANS_BORD },
    rows: [new TableRow({ cantSplit: true, children: [new TableCell({ ...(fill ? { shading: fond(fill) } : {}), margins: { top: 200, bottom: 200, left: 280, right: 280 },
      borders: { top: bord, bottom: bord, left: bord, right: bord }, children: enfants })] })]
  }), new Paragraph({ spacing: { after }, children: [] })];
  const label = (t: string, suite = '') => new Paragraph({ spacing: { after: 80 }, keepNext: true, children: [
    new TextRun({ text: t.toUpperCase(), font: SANS, size: 17, bold: true, color: BLEU, characterSpacing: 40 }),
    ...(suite ? [new TextRun({ text: `  ·  ${suite}`, font: SANS, size: 17, color: '8A96A1' })] : [])] });
  const v = versetEtRef(m.verset);
  const der = deroule(m);
  const enfants: any[] = [
    ...boite(BLEU, [
      new Paragraph({ spacing: { after: 120 }, children: [new TextRun({ text: (meta.marque ?? 'Pain de Vie · Message').toUpperCase(), font: SANS, size: 16, bold: true, color: 'DCE5EE', characterSpacing: 60 })] }),
      new Paragraph({ spacing: { after: 120 }, children: [new TextRun({ text: m.titre, font: SERIF, size: 52, bold: true, color: 'FFFFFF' })] }),
      new Paragraph({ spacing: { after: 140, line: 320 }, children: runs(m.theme, { font: SANS, size: 24, color: 'F2F5F8' }) }),
      new Paragraph({ children: [new TextRun({ text: metaLigne(meta), font: SANS, size: 17, color: 'C8D4DF' })] })
    ], 200),
    ...(der.length ? [label('Déroulé'), new Paragraph({ spacing: { after: 240 }, children: der.flatMap(([a, b], i) => [
      new TextRun({ text: ` ${a} `, font: SANS, size: 17, bold: true, color: 'FFFFFF', shading: fond(BLEU) }),
      new TextRun({ text: ` ${b}${i < der.length - 1 ? '    ' : ''}`, font: SANS, size: 17, color: '3A434B' })]) })] : []),
    ...boite(DOUX, [
      new Paragraph({ spacing: { after: v.ref ? 100 : 0, line: 360 }, children: runs(v.txt, { font: SERIF, size: 26, italics: true, color: ENCRE }) }),
      ...(v.ref ? [new Paragraph({ children: [new TextRun({ text: v.ref, font: SANS, size: 18, bold: true, color: BLEU })] })] : [])
    ]),
    ...boite(CREME, [label('La parabole', mn(m.min_parabole)),
      ...paras(m.parabole).map(p => new Paragraph({ spacing: { after: 80, line: 360 }, children: runs(p, { font: SERIF, size: 24, italics: true, color: '3A434B' }) }))], 120),
  ];
  m.points.forEach((p, i) => {
    enfants.push(new Paragraph({ spacing: { before: 260, after: 80 }, keepNext: true, children: [
      new TextRun({ text: ` ${i + 1} `, font: SANS, size: 24, bold: true, color: 'FFFFFF', shading: fond(BLEU) }),
      new TextRun({ text: `   ${p.titre}`, font: SANS, size: 28, bold: true, color: ENCRE }),
      ...(p.verset ? [new TextRun({ text: `   ${p.verset}`, font: SANS, size: 18, bold: true, color: BLEU })] : []),
      ...(mn(p.minutes) ? [new TextRun({ text: `   ${mn(p.minutes)}`, font: SANS, size: 17, color: '8A96A1' })] : [])
    ] }));
    if (p.citation) enfants.push(new Paragraph({ indent: { left: 560 }, spacing: { after: 120, line: 320 }, keepNext: true, keepLines: true, shading: fond(DOUX),
      children: [new TextRun({ text: `« ${p.citation} »`, font: SERIF, size: 22, italics: true, color: ENCRE })] }));
    const tx = paras(p.texte);
    tx.forEach((t, j) => enfants.push(new Paragraph({ indent: { left: 560 }, spacing: { after: 100, line: 340 }, keepLines: true,
      keepNext: !!p.image || j < tx.length - 1, children: runs(t, { font: SANS, size: 22, color: '2C343B' }) })));
    if (p.image) enfants.push(new Paragraph({ indent: { left: 760 }, spacing: { after: 120, line: 320 },
      border: { left: { style: BorderStyle.SINGLE, size: 12, color: 'C9D5E0', space: 10 } },
      children: runs(p.image, { font: SERIF, size: 22, italics: true, color: GRIS }) }));
    const dv = p.developper ?? [];
    if (dv.length) enfants.push(...boite(null, [label('Pour développer'), ...dv.flatMap(x => {
      const [nom, coul] = PISTE[x.type] ?? ['Idée', BLEU];
      return [
        new Paragraph({ spacing: { before: 100, after: 40 }, keepNext: true, children: [
          new TextRun({ text: ` ${nom} `, font: SANS, size: 17, bold: true, color: 'FFFFFF', shading: fond(coul) }),
          ...(x.type === 'verset' && x.ref ? [new TextRun({ text: `   ${x.ref}`, font: SANS, size: 18, bold: true, color: BLEU })] : [])] }),
        ...(x.citation ? [new Paragraph({ spacing: { after: 40, line: 300 }, children: [new TextRun({ text: `« ${x.citation} »`, font: SERIF, size: 20, italics: true, color: ENCRE })] })] : []),
        new Paragraph({ spacing: { after: 60, line: 300 }, children: runs(x.texte, { font: SANS, size: 20, color: '2C343B' }) })
      ];
    })], 120, TIRETS, 560));
    if (p.transition && i < m.points.length - 1) enfants.push(new Paragraph({ indent: { left: 560 }, spacing: { after: 120 },
      children: runs(`→ ${p.transition}`, { font: SANS, size: 20, bold: true, color: BLEU }) }));
  });
  enfants.push(new Paragraph({ spacing: { after: 160 }, children: [] }));
  enfants.push(...boite(DOUX, [label('Ce que la parabole nous dit', mn(m.min_conclusion)),
    ...paras(m.conclusion).map(p => new Paragraph({ spacing: { after: 80, line: 360 }, children: runs(p, { font: SANS, size: 23, color: ENCRE }) }))], 200));
  if (m.conseils?.length) enfants.push(...boite(null, [label('Conseils pour le dire'),
    ...m.conseils.map(c => new Paragraph({ bullet: { level: 0 }, spacing: { after: 60, line: 300 }, children: runs(c, { font: SANS, size: 20, color: '2C343B' }) }))],
    0, { style: BorderStyle.SINGLE, size: 4, color: 'DFE6ED' }));

  const doc = new Document({
    creator: 'Pain de Vie', title: m.titre, description: m.theme,
    styles: { default: { document: { run: { font: SANS, size: 22 } } } },
    sections: [{
      properties: { page: { margin: { top: 1000, bottom: 1000, left: 1100, right: 1100 } } },
      footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [
        new TextRun({ text: `Pain de Vie · ${dateFr()} · page `, font: SANS, size: 16, color: '9AA4AD' }),
        new TextRun({ children: [PageNumber.CURRENT], font: SANS, size: 16, color: '9AA4AD' })] })] }) },
      children: enfants
    }]
  });
  const blob = await Packer.toBlob(doc);
  await livrer(blob, `${nomFichier(m.titre)}.docx`);
}
