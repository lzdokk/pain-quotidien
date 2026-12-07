/**
 * Banque d'images en ligne pour l'image du verset.
 * - Pexels si la clé PEXELS_API_KEY est posée sur Vercel (photos libres, sans attribution obligatoire, recherche en français).
 * - Sinon Openverse (sans clé), limité au domaine public (CC0 / PDM) pour rester libre de droits.
 */
export type WebPhoto = {
  id: string; thumb: string; full: string; credit: string; source: 'Unsplash' | 'Pexels' | 'Openverse';
  /** Unsplash : lien vers le photographe et la photo (attribution obligatoire), et le « déclencheur » de téléchargement. */
  author?: string; authorUrl?: string; photoUrl?: string; dl?: string;
};
/** Liens d'attribution Unsplash (paramètres demandés par leurs règles). */
const UTM = 'utm_source=pain_de_vie&utm_medium=referral';

/** Hôtes d'images autorisés pour le relais /api/photos/img (rien d'autre n'est chargé). */
export const HOTES_OK = [/^images\.unsplash\.com$/, /^images\.pexels\.com$/, /^live\.staticflickr\.com$/, /^farm\d+\.staticflickr\.com$/,
  /^upload\.wikimedia\.org$/, /^api\.openverse\.org$/, /^api\.openverse\.engineering$/];

// Openverse indexe surtout des mots-clés anglais : petit dictionnaire des mots les plus utiles.
const FR_EN: Record<string, string> = {
  pain: 'bread', eau: 'water', montagne: 'mountain', montagnes: 'mountains', mer: 'sea', ocean: 'ocean', plage: 'beach',
  croix: 'cross', lumiere: 'light', ciel: 'sky', nuage: 'cloud', nuages: 'clouds', foret: 'forest', arbre: 'tree', arbres: 'trees',
  desert: 'desert', fleur: 'flower', fleurs: 'flowers', chemin: 'path', route: 'road', berger: 'shepherd', brebis: 'sheep',
  mouton: 'sheep', agneau: 'lamb', vigne: 'vineyard', raisin: 'grapes', vin: 'wine', ble: 'wheat', moisson: 'harvest',
  feu: 'fire', colombe: 'dove', mains: 'hands', main: 'hand', priere: 'prayer', bible: 'bible', livre: 'book', table: 'table',
  repas: 'meal', poisson: 'fish', poissons: 'fish', filet: 'fishing net', lac: 'lake', riviere: 'river', fleuve: 'river',
  pluie: 'rain', 'arc-en-ciel': 'rainbow', soleil: 'sun', aube: 'sunrise', 'lever de soleil': 'sunrise', 'coucher de soleil': 'sunset',
  etoiles: 'stars', etoile: 'star', nuit: 'night', neige: 'snow', olivier: 'olive tree', lampe: 'lamp', bougie: 'candle',
  pierre: 'stone', rocher: 'rock', porte: 'door', cle: 'key', couronne: 'crown', lion: 'lion', aigle: 'eagle', puits: 'well',
  jardin: 'garden', graine: 'seed', semence: 'seed', tempete: 'storm', vague: 'wave', vagues: 'waves', phare: 'lighthouse',
  famille: 'family', enfant: 'child', enfants: 'children', eglise: 'church', cascade: 'waterfall', source: 'spring water',
  printemps: 'spring', automne: 'autumn', hiver: 'winter', ete: 'summer', coeur: 'heart', paix: 'peaceful landscape',
  joie: 'joy', amour: 'love', huile: 'olive oil', sel: 'salt', ancre: 'anchor', bateau: 'boat', barque: 'boat'
};
const sansAccent = (x: string) => x.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
export const enAnglais = (q: string) => {
  const n = sansAccent(q);
  if (FR_EN[n]) return FR_EN[n];
  return n.split(/\s+/).map(w => FR_EN[w] ?? w).join(' ');
};

export const diag: Record<string, any> = {};
/** Fournisseur actif : Unsplash (clé UNSPLASH_ACCESS_KEY), sinon Pexels (PEXELS_API_KEY), sinon Openverse. */
export const sourcePhotos = () => process.env.UNSPLASH_ACCESS_KEY ? 'Unsplash' : process.env.PEXELS_API_KEY ? 'Pexels' : 'Openverse';

export async function chercherPhotos(q: string): Promise<WebPhoto[]> {
  const uk = process.env.UNSPLASH_ACCESS_KEY;
  if (uk) {
    const u = `https://api.unsplash.com/search/photos?query=${encodeURIComponent(q)}&lang=fr&orientation=portrait&per_page=30&content_filter=high`;
    const r = await fetch(u, { headers: { Authorization: `Client-ID ${uk}`, 'Accept-Version': 'v1' }, next: { revalidate: 86400 } });
    if (r.ok) {
      const j = await r.json();
      return (j.results ?? []).map((p: any) => ({
        id: `us${p.id}`, thumb: p.urls?.small, full: p.urls?.regular,
        credit: `${p.user?.name ?? 'Unsplash'} · Unsplash`, source: 'Unsplash' as const,
        author: p.user?.name, authorUrl: p.user?.links?.html ? `${p.user.links.html}?${UTM}` : undefined,
        photoUrl: `https://unsplash.com/?${UTM}`, dl: p.links?.download_location
      })).filter((p: WebPhoto) => p.thumb && p.full);
    }
  }
  const key = process.env.PEXELS_API_KEY;
  if (key) {
    const u = `https://api.pexels.com/v1/search?query=${encodeURIComponent(q)}&locale=fr-FR&orientation=portrait&per_page=40`;
    const r = await fetch(u, { headers: { Authorization: key }, next: { revalidate: 86400 } });
    if (r.ok) {
      const j = await r.json();
      return (j.photos ?? []).map((p: any) => ({
        id: `px${p.id}`, thumb: p.src?.medium, full: p.src?.large2x ?? p.src?.large ?? p.src?.original,
        credit: `${p.photographer ?? 'Pexels'} · Pexels`, source: 'Pexels' as const
      })).filter((p: WebPhoto) => p.thumb && p.full);
    }
  }
  const u = `https://api.openverse.org/v1/images/?q=${encodeURIComponent(enAnglais(q))}&license=cc0,pdm&page_size=20&mature=false`;
  const r = await fetch(u, { headers: { 'User-Agent': 'PainDeVie/1.0 (paindevie.vercel.app)', Accept: 'application/json' }, cache: 'no-store' });
  diag.status = r.status;
  if (!r.ok) { diag.body = (await r.text()).slice(0, 200); return []; }
  const j = await r.json();
  diag.raw = (j.results ?? []).length;
  diag.hosts = [...new Set((j.results ?? []).slice(0, 10).map((p: any) => { try { return new URL(p.url).hostname + ' | ' + new URL(p.thumbnail).hostname; } catch { return '?'; } }))];
  return (j.results ?? []).map((p: any) => ({
    id: `ov${p.id}`, thumb: p.thumbnail, full: p.url,
    credit: `${p.creator ?? 'Domaine public'} · ${p.provider ?? 'Openverse'}`, source: 'Openverse' as const
  })).filter((p: WebPhoto) => {
    try { return p.thumb && p.full && HOTES_OK.some(h => h.test(new URL(p.full).hostname)) && HOTES_OK.some(h => h.test(new URL(p.thumb).hostname)); }
    catch { return false; }
  });
}
