/**
 * NETTOYAGE DES TEXTES GÉNÉRÉS (affichage et génération).
 * 1. Pas de calendrier liturgique catholique : « Avent », « Carême »… sont
 *    remplacés par des mots simples (l'app reste protestante évangélique).
 * 2. Les marques de refrain des psaumes liturgiques (« R/ », ou un « R » isolé
 *    en début de ligne) recopiées par le modèle sont retirées.
 */
const AP = "['’]";
const REGLES: Array<[RegExp, string]> = [
  // « en ce premier jour d'Avent », « en ce deuxième dimanche de l'Avent »
  [new RegExp(`(en|pour|dans) ce (?:premier |deuxième |troisième |quatrième |dernier )?(jour|dimanche|temps|matin) (?:de l${AP}|d${AP})Avent`, 'gi'), '$1 ce $2'],
  [new RegExp(`temps de l${AP}Avent`, 'gi'), 'temps d’attente de sa venue'],
  [new RegExp(`période de l${AP}Avent`, 'gi'), 'période d’attente de sa venue'],
  [new RegExp(`l${AP}Avent`, 'g'), 'l’attente de sa venue'],
  [new RegExp(`d${AP}Avent`, 'g'), 'd’attente'],
  [/\bAvent\b/g, 'attente'],
  [/temps du Carême/gi, 'temps du retour à Dieu'],
  [/\bCarême\b/g, 'temps du retour à Dieu'],
  [/\b(?:du |le |au )?temps ordinaire\b/gi, ''],
];
// Noms hébreux : le son « sh » s'écrit « sh » (Yéshoua, Moshé, Shabbat), y compris dans les textes déjà écrits.
const HEBREU: Array<[string, string]> = [
  ['Yéchoua', 'Yéshoua'],
  ['Yechoua', 'Yeshoua'],
  ['Moché', 'Moshé'],
  ['Yéhochoua', 'Yéhoshoua'],
  ['Chlomo', 'Shlomo'],
  ['Yécha\'yahou', 'Yésha\'yahou'],
  ['Chim\'on', 'Shim\'on'],
  ['Chaoul', 'Shaoul'],
  ['Cha\'oul', 'Sha\'oul'],
  ['HaKodech', 'HaKodesh'],
  ['Chabbat', 'Shabbat'],
  ['Chavouot', 'Shavouot'],
  ['Hadachah', 'Hadashah'],
  ['Chema', 'Shema'],
  ['Chalom', 'Shalom'],
  ['Techouva', 'Teshouva'],
  ['Chouv', 'Shouv'],
  ['Kiddouch', 'Kiddoush'],
  ['Machia’h', 'Mashia’h'],
  ['Machia\'h', 'Mashia\'h'],
  ['Élicha', 'Élisha'],
  ['Yerouchalayim', 'Yeroushalayim'],
  ['Chofar', 'Shofar'],
  ['chofar', 'shofar']
];
const HEBREU_RE = HEBREU.map(([a, b]) => [new RegExp(`(?<![\\p{L}])${a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}])`, 'gu'), b] as [RegExp, string]);
// marques de refrain : « R/ Répands… » ou « R répands… » (la ligne reprend sa majuscule)
const REFRAIN = /(^|\n)[ \t]*R(?:[ \t]*\/[ \t]*|[ \t]+(?=\p{Ll}))(\p{L})?/gu;

export function nettoyer(s: string): string {
  if (!s) return s;
  let o = s;
  for (const [re, rep] of REGLES) o = o.replace(re, rep);
  for (const [re, rep] of HEBREU_RE) o = o.replace(re, rep);
  o = o.replace(REFRAIN, (_m, a, c) => a + (c ? c.toUpperCase() : ''));
  return o.replace(/ {2,}/g, ' ').replace(/ ([,.])/g, '$1');
}
