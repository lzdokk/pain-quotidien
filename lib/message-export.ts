'use client';
/**
 * Export d'un message préparé (onglet « Message ») en PDF ou en Word (.docx),
 * avec la même mise en page que dans l'app : bandeau, verset clé, parabole,
 * points numérotés dans des ronds, conclusion.
 * Les deux bibliothèques ne se chargent qu'au moment du clic.
 */

export type PointMsg = { titre: string; verset: string; texte: string; image: string; citation?: string };
export type MessageMsg = { titre: string; theme: string; verset: string; parabole: string; points: PointMsg[]; conclusion: string };
export type MetaMsg = { passages: string; public?: string; duree?: number };

const BLEU = '4E6A85', BLEU_F = '33485C', ENCRE = '1B2229', GRIS = '5B6670', DOUX = 'EEF2F6', CREME = 'F6F4EF';

const esc = (s: any) => String(s ?? '').replace(/[<>&]/g, m => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[m]!));
/** **gras** → <b>, le reste échappé. */
const riche = (s: string) => esc(s).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
const paras = (s: string) => String(s ?? '').split(/\n+/).map(x => x.trim()).filter(Boolean);
const versetEtRef = (v: string) => { const m = v.match(/^(.*?)\s*\(([^()]+)\)\s*$/); return m ? { txt: m[1], ref: m[2] } : { txt: v, ref: '' }; };
const nomFichier = (s: string) => (s || 'Message').replace(/[\\/:*?"<>|«»]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
const metaLigne = (meta: MetaMsg) => [meta.public, meta.duree ? `${meta.duree} min` : '', meta.passages].filter(Boolean).join('  ·  ');
const dateFr = () => new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });

/* ───────────── PDF ───────────── */
const CSS = `
*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.doc{width:700px;margin:0;color:#${ENCRE};background:#fff;font-family:'Iowan Old Style','Palatino Linotype',Palatino,Georgia,serif;line-height:1.62}
.sans{font-family:-apple-system,'Helvetica Neue',Arial,sans-serif}
.band{background:linear-gradient(125deg,#5d7d9b,#${BLEU} 45%,#${BLEU_F});color:#fff;border-radius:28px;padding:30px 34px 28px;margin-bottom:22px}
.brand{font-weight:700;text-transform:uppercase;font-size:10.5px;color:#dce5ee;word-spacing:2px}
.band h1{font-size:30px;font-weight:600;margin:12px 0 8px;line-height:1.15}
.band .th{font-size:15.5px;line-height:1.45;opacity:.95;margin:0}
.band .meta{font-size:11.5px;opacity:.78;margin-top:12px}
.lbl{font-size:10.5px;font-weight:700;text-transform:uppercase;color:#${BLEU};margin:0 0 6px;word-spacing:2px}
.verset{background:#${DOUX};border-radius:24px;padding:18px 24px;margin:0 0 18px;font-size:17px;font-style:italic;line-height:1.6;break-inside:avoid}
.verset .ref{display:inline-block;margin-top:8px;font-style:normal;font-size:11.5px;font-weight:700;color:#${BLEU};border:1px solid #c9d5e0;border-radius:99px;padding:3px 11px;background:#fff}
.par{background:#${CREME};border-radius:24px;padding:18px 24px;margin:0 0 22px;break-inside:avoid}
.par p{font-style:italic;font-size:15.5px;line-height:1.7;margin:0 0 6px;color:#3a434b}
.pt{display:flex;gap:16px;margin:0 0 18px;break-inside:avoid;page-break-inside:avoid}
.n{flex:none;width:36px;height:36px;border-radius:50%;background:#${BLEU};color:#fff;font-weight:700;font-size:15px;display:flex;align-items:center;justify-content:center;margin-top:2px}
.pt h2{font-size:17.5px;margin:4px 0 6px;line-height:1.3;font-weight:600}
.pt .ref{display:inline-block;margin-left:8px;font-size:11px;font-weight:700;color:#${BLEU};border:1px solid #c9d5e0;border-radius:99px;padding:2px 10px;vertical-align:3px}
.pt p{margin:0 0 7px;font-size:14.5px;line-height:1.68;color:#2c343b}
.pt .cit{font-style:italic;font-size:14.5px;line-height:1.6;color:#${ENCRE};background:#${DOUX};border-radius:16px;padding:10px 14px;margin:0 0 9px}
.pt .img{font-style:italic;color:#${GRIS};border-left:2px solid #c9d5e0;padding-left:12px}
.fin{background:#${DOUX};border-radius:24px;padding:18px 24px;margin-top:6px;break-inside:avoid}
.fin p{margin:0 0 6px;font-size:15px;line-height:1.7}
.foot{margin-top:26px;padding-top:12px;border-top:1px solid #e7eaef;font-size:10.5px;color:#9aa4ad;display:flex;justify-content:space-between}
`;

function html(m: MessageMsg, meta: MetaMsg) {
  const v = versetEtRef(m.verset);
  return `<div class="doc">
  <div class="band"><div class="brand sans">Pain de Vie · Message</div><h1>${esc(m.titre)}</h1>
    <p class="th sans">${riche(m.theme)}</p><div class="meta sans">${esc(metaLigne(meta))}</div></div>
  <div class="verset">${riche(v.txt)}${v.ref ? `<br><span class="ref sans">${esc(v.ref)}</span>` : ''}</div>
  <div class="par"><div class="lbl sans">La parabole</div>${paras(m.parabole).map(p => `<p>${riche(p)}</p>`).join('')}</div>
  ${m.points.map((p, i) => `<div class="pt"><div class="n sans">${i + 1}</div><div>
    <h2 class="sans">${esc(p.titre)}${p.verset ? `<span class="ref">${esc(p.verset)}</span>` : ''}</h2>
    ${p.citation ? `<p class="cit">« ${esc(p.citation)} »</p>` : ''}
    ${paras(p.texte).map(t => `<p class="sans">${riche(t)}</p>`).join('')}
    ${p.image ? `<p class="img">${riche(p.image)}</p>` : ''}</div></div>`).join('')}
  <div class="fin"><div class="lbl sans">Ce que la parabole nous dit</div>${paras(m.conclusion).map(p => `<p class="sans">${riche(p)}</p>`).join('')}</div>
  <div class="foot sans"><span>Pain de Vie · paindevie.vercel.app</span><span>${esc(dateFr())}</span></div>
</div>`;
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

export async function exporterPdf(m: MessageMsg, meta: MetaMsg) {
  await chargerHtml2Pdf();
  const c = document.createElement('div');
  // Derrière la page (pas hors écran : sinon la capture sort blanche).
  c.style.cssText = 'position:fixed;left:0;top:0;width:700px;background:#fff;z-index:-1;pointer-events:none';
  c.innerHTML = `<style>${CSS}</style>${html(m, meta)}`;
  document.body.appendChild(c);
  try {
    const blob: Blob = await (window as any).html2pdf().set({
      margin: [12, 12, 12, 12],
      image: { type: 'jpeg', quality: 0.96 },
      html2canvas: { scale: 2, backgroundColor: '#ffffff', useCORS: true, scrollX: 0, scrollY: 0 },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
      pagebreak: { mode: ['avoid-all', 'css', 'legacy'] }
    }).from(c.querySelector('.doc')).outputPdf('blob');
    await livrer(blob, `${nomFichier(m.titre)}.pdf`);
  } finally { c.remove(); }
}

/* ───────────── Word (.docx) ───────────── */
export async function exporterWord(m: MessageMsg, meta: MetaMsg) {
  const d = await import('docx');
  const { Document, Packer, Paragraph, TextRun, AlignmentType, BorderStyle, ShadingType, Footer, PageNumber, Table, TableRow, TableCell, WidthType } = d;
  const SERIF = 'Georgia', SANS = 'Helvetica Neue';
  // **gras** → morceaux de texte
  const runs = (s: string, o: Record<string, any> = {}) => String(s ?? '').split(/(\*\*[^*]+\*\*)/).filter(Boolean)
    .map(x => new TextRun({ text: x.replace(/^\*\*|\*\*$/g, ''), bold: /^\*\*/.test(x) || o.bold, ...o }));
  const fond = (fill: string) => ({ type: ShadingType.CLEAR, color: 'auto', fill });
  const SANS_BORD = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
  // Une « carte » : un tableau d'une seule cellule colorée, qui ne se coupe pas entre deux pages.
  const boite = (fill: string, enfants: any[], after = 240) => [new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: { top: SANS_BORD, bottom: SANS_BORD, left: SANS_BORD, right: SANS_BORD, insideHorizontal: SANS_BORD, insideVertical: SANS_BORD },
    rows: [new TableRow({ cantSplit: true, children: [new TableCell({ shading: fond(fill), margins: { top: 220, bottom: 220, left: 300, right: 300 },
      borders: { top: SANS_BORD, bottom: SANS_BORD, left: SANS_BORD, right: SANS_BORD }, children: enfants })] })]
  }), new Paragraph({ spacing: { after: after }, children: [] })];
  const label = (t: string) => new Paragraph({ spacing: { after: 80 }, keepNext: true,
    children: [new TextRun({ text: t.toUpperCase(), font: SANS, size: 17, bold: true, color: BLEU, characterSpacing: 40 })] });
  const v = versetEtRef(m.verset);
  const enfants: any[] = [
    ...boite(BLEU, [
      new Paragraph({ spacing: { after: 120 }, children: [new TextRun({ text: 'PAIN DE VIE · MESSAGE', font: SANS, size: 16, bold: true, color: 'DCE5EE', characterSpacing: 60 })] }),
      new Paragraph({ spacing: { after: 120 }, children: [new TextRun({ text: m.titre, font: SERIF, size: 52, bold: true, color: 'FFFFFF' })] }),
      new Paragraph({ spacing: { after: 140, line: 320 }, children: runs(m.theme, { font: SANS, size: 24, color: 'F2F5F8' }) }),
      new Paragraph({ children: [new TextRun({ text: metaLigne(meta), font: SANS, size: 17, color: 'C8D4DF' })] })
    ], 280),
    ...boite(DOUX, [
      new Paragraph({ spacing: { after: v.ref ? 100 : 0, line: 360 }, children: runs(v.txt, { font: SERIF, size: 26, italics: true, color: ENCRE }) }),
      ...(v.ref ? [new Paragraph({ children: [new TextRun({ text: v.ref, font: SANS, size: 18, bold: true, color: BLEU })] })] : [])
    ]),
    ...boite(CREME, [label('La parabole'),
      ...paras(m.parabole).map(p => new Paragraph({ spacing: { after: 80, line: 360 }, children: runs(p, { font: SERIF, size: 24, italics: true, color: '3A434B' }) }))], 120),
  ];
  m.points.forEach((p, i) => {
    enfants.push(new Paragraph({ spacing: { before: 260, after: 80 }, keepNext: true, children: [
      new TextRun({ text: ` ${i + 1} `, font: SANS, size: 24, bold: true, color: 'FFFFFF', shading: fond(BLEU) }),
      new TextRun({ text: `   ${p.titre}`, font: SANS, size: 28, bold: true, color: ENCRE }),
      ...(p.verset ? [new TextRun({ text: `   ${p.verset}`, font: SANS, size: 18, bold: true, color: BLEU })] : [])
    ] }));
    if (p.citation) enfants.push(new Paragraph({ indent: { left: 560 }, spacing: { after: 120, line: 320 }, keepNext: true, keepLines: true, shading: fond(DOUX),
      children: [new TextRun({ text: `« ${p.citation} »`, font: SERIF, size: 22, italics: true, color: ENCRE })] }));
    // Un point reste d'un seul tenant sur la page (titre, verset, texte, image).
    const tx = paras(p.texte);
    tx.forEach((t, j) => enfants.push(new Paragraph({ indent: { left: 560 }, spacing: { after: 100, line: 340 }, keepLines: true,
      keepNext: !!p.image || j < tx.length - 1, children: runs(t, { font: SANS, size: 22, color: '2C343B' }) })));
    if (p.image) enfants.push(new Paragraph({ indent: { left: 760 }, spacing: { after: 120, line: 320 },
      border: { left: { style: BorderStyle.SINGLE, size: 12, color: 'C9D5E0', space: 10 } },
      children: runs(p.image, { font: SERIF, size: 22, italics: true, color: GRIS }) }));
  });
  enfants.push(new Paragraph({ spacing: { after: 160 }, children: [] }));
  enfants.push(...boite(DOUX, [label('Ce que la parabole nous dit'),
    ...paras(m.conclusion).map(p => new Paragraph({ spacing: { after: 80, line: 360 }, children: runs(p, { font: SANS, size: 23, color: ENCRE }) }))], 0));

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
