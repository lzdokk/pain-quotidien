/**
 * PARCOURS D'ÉTUDE : quels livres méditer, et dans quel ordre.
 * Données statiques (aucune base, aucun crédit IA). Chaque étape est un texte
 * court (« Jean », « Matthieu 5-7 ») résolu vers un livre de lib/refs.ts.
 */
import { BOOKS } from './refs';

export type Groupe = 'fondations' | 'histoires' | 'histoires-nt' | 'livres' | 'themes';
export type Parcours = { id: string; titre: string; pour: string; groupe: Groupe; etapes: string[]; qui?: string; mot?: string; lecons?: string[] };

export const GROUPES: Array<{ id: Groupe; label: string }> = [
  { id: 'fondations', label: 'Fondations' },
  { id: 'histoires', label: 'Histoires · Ancien Testament' },
  { id: 'histoires-nt', label: 'Histoires · Nouveau Testament' },
  { id: 'livres', label: 'Par livres' },
  { id: 'themes', label: 'Thèmes d’actualité' }
];

const TOUS_LES_LIVRES = BOOKS.map(b => b[1]);

export const PARCOURS: Parcours[] = [
  { id: 'premiers-pas', groupe: 'fondations', titre: 'Premiers pas avec Jésus', pour: 'Pour commencer ou recommencer',
    etapes: ['Jean', '1 Jean', 'Marc', 'Actes', 'Éphésiens', 'Philippiens', 'Psaumes', 'Proverbes', 'Romains', 'Genèse'] },
  { id: 'fil-rouge', groupe: 'fondations', titre: 'Le fil rouge du salut', pour: 'Comprendre l’histoire d’ensemble',
    etapes: ['Genèse', 'Exode', 'Deutéronome', 'Josué', '1 Samuel', '2 Samuel', 'Ésaïe', 'Luc', 'Romains', 'Apocalypse'] },
  { id: 'bible-dans-lordre', groupe: 'fondations', titre: 'La Bible dans l’ordre', pour: 'Lecture continue, livre après livre',
    etapes: TOUS_LES_LIVRES },
  { id: 'connaitre-jesus', groupe: 'livres', titre: 'Connaître Jésus', pour: 'Sa vie, sa mission, sa gloire',
    etapes: ['Marc', 'Matthieu', 'Luc', 'Jean', 'Actes', 'Hébreux', 'Apocalypse'] },
  { id: 'paul', groupe: 'livres', titre: 'Paul, dans l’ordre d’écriture', pour: 'Suivre l’apôtre et sa doctrine',
    etapes: ['Galates', '1 Thessaloniciens', '2 Thessaloniciens', '1 Corinthiens', '2 Corinthiens', 'Romains', 'Colossiens', 'Philémon', 'Éphésiens', 'Philippiens', '1 Timothée', 'Tite', '2 Timothée'] },
  { id: 'priere-sagesse', groupe: 'livres', titre: 'Prière et sagesse', pour: 'Prier, souffrir, bien vivre',
    etapes: ['Psaumes', 'Proverbes', 'Job', 'Ecclésiaste', 'Lamentations', 'Cantique des cantiques', 'Jacques'] },
  { id: 'prophetes', groupe: 'livres', titre: 'Les prophètes', pour: 'La voix de Dieu à Israël',
    etapes: ['Ésaïe', 'Jérémie', 'Ézéchiel', 'Daniel', 'Osée', 'Joël', 'Amos', 'Jonas', 'Michée', 'Habacuc', 'Malachie'] },
  { id: 'loi-alliance', groupe: 'livres', titre: 'Loi et alliance', pour: 'L’Ancien Testament à la lumière du Christ',
    etapes: ['Genèse', 'Exode', 'Lévitique', 'Nombres', 'Deutéronome', 'Galates', 'Romains', 'Hébreux'] },
  { id: 'foi-quotidien', groupe: 'livres', titre: 'Foi vécue au quotidien', pour: 'Marcher avec Dieu concrètement',
    etapes: ['Matthieu 5-7', 'Jacques', '1 Pierre', 'Philippiens', 'Colossiens', 'Ruth', 'Néhémie', 'Esther'] },
  { id: 'esperance', groupe: 'livres', titre: 'Espérance et retour du Christ', pour: 'Tenir ferme dans l’attente',
    etapes: ['Daniel', 'Zacharie', 'Matthieu 24-25', '1 Thessaloniciens', '2 Thessaloniciens', '2 Pierre', 'Jude', 'Apocalypse'] },
  { id: 'couple', groupe: 'themes', titre: 'Couple et mariage', pour: 'Fonder, nourrir, réparer',
    etapes: ['Genèse 1-2', 'Proverbes 5 et 31', 'Cantique des cantiques', 'Ruth', '1 Corinthiens 7 et 13', 'Éphésiens 5', '1 Pierre 3', 'Malachie 2'] },
  { id: 'famille', groupe: 'themes', titre: 'Famille et enfants', pour: 'Transmettre la foi',
    etapes: ['Deutéronome 6', '1 Samuel 1-3', 'Psaumes 127-128', 'Proverbes 22', 'Luc 2', 'Éphésiens 6', 'Colossiens 3', '2 Timothée 1'] },
  { id: 'israel', groupe: 'themes', titre: 'Israël et l’Église', pour: 'Les promesses et le plan de Dieu',
    etapes: ['Genèse 12', 'Exode 19', 'Ésaïe 49', 'Jérémie 31', 'Ézéchiel 36-37', 'Romains 9-11', 'Éphésiens 2', 'Zacharie 12-14'] },
  { id: 'amour', groupe: 'themes', titre: 'L’amour', pour: 'Aimer comme Dieu aime',
    etapes: ['Jean 13-15', '1 Jean 3-4', '1 Corinthiens 13', 'Luc 10', 'Matthieu 5', 'Romains 12', 'Osée'] },
  { id: 'pardon', groupe: 'themes', titre: 'Pardon et réconciliation', pour: 'Recevoir et donner le pardon',
    etapes: ['Genèse 45', 'Psaumes 32', 'Psaumes 51', 'Luc 15', 'Matthieu 18', 'Éphésiens 4', 'Colossiens 3', 'Philémon'] },
  { id: 'combat', groupe: 'themes', titre: 'Combat spirituel et protection', pour: 'Tenir bon dans l’épreuve',
    etapes: ['Job 1-2', 'Luc 4', 'Psaumes 91', 'Éphésiens 6', 'Jacques 4', '1 Pierre 5', 'Apocalypse 12'] },
  { id: 'esprit', groupe: 'themes', titre: 'Le Saint-Esprit', pour: 'Sa personne, son œuvre',
    etapes: ['Jean 14-16', 'Actes 1-2', 'Romains 8', '1 Corinthiens 12-14', 'Galates 5', 'Éphésiens 5'] },
  { id: 'temoigner', groupe: 'themes', titre: 'Témoigner et évangéliser', pour: 'Parler de Jésus autour de soi',
    etapes: ['Jean 4', 'Actes 8-10', 'Actes 17', 'Romains 10', '1 Pierre 3', 'Jonas', 'Matthieu 28'] },
  { id: 'travail-argent', groupe: 'themes', titre: 'Travail, argent, intégrité', pour: 'Vivre sa foi au travail',
    etapes: ['Genèse 39', 'Proverbes', 'Ecclésiaste 5', 'Néhémie', 'Matthieu 6', 'Luc 16', 'Colossiens 3', '1 Timothée 6'] },
  { id: 'epreuve-confiance', groupe: 'themes', titre: 'Épreuve, peur, confiance', pour: 'Tenir quand tout vacille',
    etapes: ['Psaumes 23', 'Psaumes 27', 'Psaumes 46', 'Psaumes 121', 'Ésaïe 40-43', 'Habacuc', '2 Corinthiens 1 et 4', 'Philippiens 4', 'Matthieu 6:25-34'] },
  /* ── HISTOIRES DE LA BIBLE : un personnage, un enseignement par étape, puis le lien avec Jésus ── */
  { id: "h-adam", groupe: "histoires", titre: "Adam et Ève", pour: "La chute et la première promesse",
    etapes: ["Genèse 1", "Genèse 2", "Genèse 3", "Romains 5"],
    lecons: ["Créés à l’image de Dieu, et tout était très bon", "Le jardin, le travail, le couple : la vie avec Dieu", "Le soupçon, la désobéissance, puis la promesse d’un vainqueur", "Ce qu’Adam a perdu, Jésus le rend : la grâce surabonde"],
    qui: "Vous voulez comprendre d’où vient le mal, et pourquoi nous avons besoin d’un Sauveur.",
    mot: "Tout commence dans un jardin : Dieu crée l’homme et la femme à son image, pour vivre avec lui. Le serpent sème le doute, la confiance se brise, et le péché entre dans le monde. Mais au cœur même du jugement, Dieu promet un descendant qui écrasera la tête du serpent. Paul montre que Jésus est ce nouvel Adam." },
  { id: "h-cain-abel", groupe: "histoires", titre: "Caïn et Abel", pour: "Le péché à la porte",
    etapes: ["Genèse 4", "Hébreux 11", "1 Jean 3", "Hébreux 12"],
    lecons: ["Une offrande, une jalousie, un meurtre : « le péché se couche à la porte »", "Par la foi, Abel offre un sacrifice plus excellent", "Ne pas ressembler à Caïn : aimer en actions et avec vérité", "Le sang de Jésus parle mieux que celui d’Abel"],
    qui: "Vous luttez contre la jalousie, la colère, ou un ressentiment qui grandit.",
    mot: "Deux frères, deux offrandes, et un cœur qui se ferme. Dieu avertit Caïn avant le drame : le péché guette, mais tu peux le dominer. Caïn n’écoute pas. Le Nouveau Testament revient sur cette histoire pour nous appeler à aimer vraiment, et nous montre le sang de Jésus, qui ne crie pas vengeance mais pardon." },
  { id: "h-noe", groupe: "histoires", titre: "Noé", pour: "Marcher avec Dieu à contre-courant",
    etapes: ["Genèse 6", "Genèse 7-8", "Genèse 9", "Genèse 11", "Matthieu 24", "1 Pierre 3"],
    lecons: ["Un monde violent, un homme juste qui marche avec Dieu", "Le déluge et l’arche : Dieu sauve ceux qui entrent", "L’arc-en-ciel : une alliance pour toute la terre", "Après le déluge, Babel : l’orgueil qui veut monter jusqu’au ciel", "Ce qui arriva du temps de Noé : rester prêt pour le retour du Christ", "L’arche, image du salut et du baptême"],
    qui: "Vous voulez rester fidèle à Dieu même quand tout le monde autour vit autrement.",
    mot: "Le monde se remplit de violence, mais Noé « trouva grâce aux yeux de l’Éternel ». Il construit l’arche pendant des années, sans voir la pluie. Dieu juge le mal mais sauve ceux qui entrent, puis fait alliance avec toute la création. Jésus compare son retour au temps de Noé, et Pierre voit dans l’arche une image du salut." },
  { id: "h-abraham", groupe: "histoires", titre: "Abraham", pour: "La foi qui obéit",
    etapes: ["Genèse 12", "Genèse 15", "Genèse 16", "Genèse 18", "Genèse 22", "Romains 4"],
    lecons: ["Partir sur une simple parole de Dieu", "Croire la promesse : la foi comptée comme justice", "Vouloir aider Dieu à sa façon : Agar et Ismaël", "Rien n’est trop difficile pour l’Éternel", "Tout remettre à Dieu : « Dieu y pourvoira »", "Abraham, père de tous ceux qui croient"],
    qui: "Vous voulez apprendre à faire confiance à Dieu quand vous ne voyez pas encore la suite.",
    mot: "Abraham part sans savoir où il va, attend des années la promesse, se trompe en voulant forcer les choses, puis remet Isaac entre les mains de Dieu. Paul en fait le modèle de la foi : il crut, et cela lui fut compté comme justice. La même foi nous rend justes aujourd’hui, en Jésus." },
  { id: "h-agar", groupe: "histoires", titre: "Agar", pour: "Le Dieu qui voit",
    etapes: ["Genèse 16", "Genèse 21", "Galates 4"],
    lecons: ["Maltraitée, elle fuit, et Dieu la trouve : El-Roï, le Dieu qui voit", "Chassée au désert : Dieu entend l’enfant et ouvre ses yeux sur un puits", "Les deux alliances : la liberté des enfants de la promesse"],
    qui: "Vous vous sentez rejeté, invisible ou mis de côté.",
    mot: "Agar est une servante égyptienne, utilisée puis rejetée. Deux fois elle se retrouve seule au désert, et deux fois Dieu vient à elle. C’est elle qui donne à Dieu ce nom magnifique : El-Roï, le Dieu qui voit. Personne n’est invisible pour lui, pas même celle que tout le monde a oubliée." },
  { id: "h-lot", groupe: "histoires", titre: "Lot", pour: "Le danger de s’installer près du mal",
    etapes: ["Genèse 13", "Genèse 14", "Genèse 18", "Genèse 19", "Luc 17", "2 Pierre 2"],
    lecons: ["Choisir selon ses yeux : la plaine qui mène vers Sodome", "Pris dans les guerres de la ville, sauvé par Abraham", "Abraham intercède pour la ville", "Sortir de Sodome sans regarder en arrière", "« Souvenez-vous de la femme de Lot »", "Le Seigneur sait délivrer de l’épreuve ceux qui le craignent"],
    qui: "Vous sentez que votre entourage ou vos choix vous éloignent doucement de Dieu.",
    mot: "Lot regarde la plaine bien arrosée et s’installe près de Sodome, puis dedans. Il n’est pas méchant, mais il s’habitue. Quand le jugement arrive, il faut que les anges le tirent par la main. Jésus nous demande de nous souvenir de sa femme, qui a regardé en arrière. Une histoire sur nos petits choix de chaque jour." },
  { id: "h-isaac", groupe: "histoires", titre: "Isaac et Rébecca", pour: "Dieu conduit les rencontres",
    etapes: ["Genèse 24", "Genèse 25", "Genèse 26", "Genèse 27", "Galates 4"],
    lecons: ["Le serviteur prie, Dieu le guide jusqu’à Rébecca", "Ésaü vend son droit d’aînesse pour un plat", "Isaac creuse à nouveau les puits de son père", "Une famille divisée par le favoritisme et la ruse", "Comme Isaac, nous sommes enfants de la promesse"],
    qui: "Vous priez pour votre futur conjoint, ou pour la paix dans votre famille.",
    mot: "Le serviteur d’Abraham demande un signe, et Dieu le conduit jusqu’à Rébecca : une des plus belles prières exaucées de la Bible. Puis viennent les jumeaux, le plat de lentilles, les puits disputés et la bénédiction volée. Dieu tient sa promesse malgré une famille imparfaite. Paul dit que nous sommes, comme Isaac, enfants de la promesse." },
  { id: "h-jacob", groupe: "histoires", titre: "Jacob", pour: "Dieu transforme un lutteur",
    etapes: ["Genèse 27", "Genèse 28", "Genèse 29-31", "Genèse 32", "Genèse 33", "Jean 1"],
    lecons: ["La ruse pour obtenir la bénédiction", "L’échelle de Béthel : Dieu rejoint le fugitif", "Le trompeur trompé chez Laban", "Lutter avec Dieu jusqu’à l’aube : Jacob devient Israël", "Les retrouvailles avec Ésaü", "Jésus, le vrai chemin entre le ciel et la terre"],
    qui: "Vous vous battez avec votre passé, votre caractère, ou avec Dieu lui-même.",
    mot: "Jacob veut la bénédiction, et il l’arrache par la ruse. En fuite, il voit une échelle et entend Dieu lui promettre : « Voici, je suis avec toi. » Chez Laban, le trompeur est trompé. Puis une nuit, il lutte avec Dieu et repart en boitant, avec un nouveau nom. Dieu ne nous laisse pas tels que nous sommes." },
  { id: "h-joseph", groupe: "histoires", titre: "Joseph", pour: "Dieu change le mal en bien",
    etapes: ["Genèse 37", "Genèse 39", "Genèse 40-41", "Genèse 42-45", "Genèse 50", "Actes 7"],
    lecons: ["La jalousie des frères et les rêves donnés par Dieu", "Rester intègre quand personne ne regarde", "Fidèle dans l’oubli, élevé au temps de Dieu", "Éprouver, pleurer, puis pardonner", "« Vous aviez médité le mal, Dieu l’a changé en bien »", "Étienne relit l’histoire : rejeté par les siens, comme Jésus"],
    qui: "Vous traversez une injustice, une trahison ou une longue attente.",
    mot: "Vendu par ses frères, accusé à tort, oublié en prison : rien ne semble aller. Pourtant Dieu est avec Joseph à chaque étape, et il fait de lui le sauveur de sa famille. Le pardon final est l’un des plus beaux de la Bible, et il annonce Jésus, rejeté par les siens pour sauver." },
  { id: "h-job", groupe: "histoires", titre: "Job", pour: "Faire confiance dans la souffrance",
    etapes: ["Job 1-2", "Job 3", "Job 19", "Job 38-39", "Job 40-42", "Jacques 5"],
    lecons: ["Tout perdre et bénir encore : « l’Éternel a donné, et l’Éternel a ôté »", "Crier sa douleur à Dieu : la plainte a sa place", "« Je sais que mon rédempteur est vivant »", "Dieu répond par sa grandeur, pas par des explications", "Job voit Dieu, s’humilie, et prie pour ses amis", "La patience de Job, et la fin que le Seigneur lui accorda"],
    qui: "Vous traversez une souffrance que vous ne comprenez pas.",
    mot: "Job perd ses biens, ses enfants et sa santé, sans savoir pourquoi. Ses amis lui expliquent que c’est sa faute ; ils se trompent. Job crie, discute, mais ne lâche pas Dieu. Quand Dieu parle enfin, il ne donne pas d’explication : il se révèle. Et c’est assez. Un livre pour ceux qui ont mal, et pour ceux qui les accompagnent." },
  { id: "h-moise", groupe: "histoires", titre: "Moïse", pour: "Dieu appelle et délivre",
    etapes: ["Exode 2", "Exode 3-4", "Exode 12-14", "Exode 19-20", "Exode 32-34", "Nombres 20", "Hébreux 3"],
    lecons: ["Sauvé des eaux, puis quarante ans au désert", "Le buisson ardent : « Je suis celui qui suis »", "La Pâque et la mer ouverte : sauvés par le sang de l’agneau", "L’alliance au Sinaï et les dix paroles", "Le veau d’or, l’intercession, la gloire de Dieu", "Frapper le rocher : une colère qui coûte cher", "Jésus, plus grand que Moïse"],
    qui: "Vous vous sentez incapable face à ce que Dieu vous demande.",
    mot: "Moïse a des excuses : « Qui suis-je ? », « Je ne sais pas parler. » Dieu répond : « Je serai avec toi. » De la Pâque à la mer Rouge, du Sinaï au veau d’or, on voit un Dieu qui délivre, fait alliance et pardonne. L’agneau de la Pâque annonce déjà Jésus, l’Agneau de Dieu." },
  { id: "h-myriam", groupe: "histoires", titre: "Myriam", pour: "Louer, puis garder son cœur",
    etapes: ["Exode 2", "Exode 15", "Nombres 12", "Michée 6"],
    lecons: ["La grande sœur qui veille sur le petit Moïse", "Le tambourin à la main : chanter la victoire de Dieu", "Critiquer Moïse par jalousie, et la lèpre", "Dieu rappelle qu’il a envoyé Moïse, Aaron et Marie"],
    qui: "Vous avez un rôle de leader ou de louange, et vous voulez garder un cœur humble.",
    mot: "Myriam (appelée Marie dans la Segond) veille sur son petit frère au bord du Nil, puis mène les femmes dans la louange après la traversée de la mer. Prophétesse, elle a une vraie place. Mais un jour, elle critique Moïse par jalousie, et Dieu la reprend sévèrement. Moïse prie pour elle. Une leçon sur la louange, l’humilité et la parole." },
  { id: "h-caleb", groupe: "histoires", titre: "Caleb", pour: "Suivre Dieu pleinement",
    etapes: ["Nombres 13", "Nombres 14", "Josué 14", "1 Corinthiens 10"],
    lecons: ["Les douze espions : voir des géants ou voir Dieu", "L’incrédulité du peuple, et la fidélité de Caleb", "À 85 ans : « Donne-moi donc cette montagne »", "Les fautes du désert, écrites pour notre instruction"],
    qui: "Vous avez peur des obstacles devant vous, ou vous pensez qu’il est trop tard.",
    mot: "Dix espions ne voient que des géants, deux voient la promesse de Dieu. Caleb ose dire : « Montons ! » Le peuple refuse et erre quarante ans dans le désert. Mais Caleb, qui a suivi pleinement l’Éternel, reçoit sa montagne à 85 ans. La foi ne prend pas sa retraite." },
  { id: "h-balaam", groupe: "histoires", titre: "Balaam", pour: "On ne peut pas maudire ce que Dieu bénit",
    etapes: ["Nombres 22", "Nombres 23-24", "Nombres 31", "2 Pierre 2"],
    lecons: ["L’ânesse qui voit l’ange : Dieu barre la route", "Venu pour maudire, il ne peut que bénir", "Le conseil de Balaam qui fait tomber le peuple", "Aimer le salaire de l’iniquité : un avertissement"],
    qui: "Vous voulez comprendre la protection de Dieu sur son peuple, et le danger de l’appât du gain.",
    mot: "Un roi paie un devin pour maudire Israël. En chemin, son ânesse voit l’ange que lui ne voit pas. Trois fois Balaam ouvre la bouche pour maudire, trois fois il bénit. Mais son cœur reste attaché à l’argent, et il trouve un autre moyen de nuire. Dieu protège son peuple ; le danger vient souvent de l’intérieur." },
  { id: "h-josue", groupe: "histoires", titre: "Josué", pour: "Fort et courageux",
    etapes: ["Josué 1", "Josué 2", "Josué 3-4", "Josué 6", "Josué 7", "Josué 24", "Hébreux 4"],
    lecons: ["« Fortifie-toi et prends courage » : méditer la Parole jour et nuit", "Rahab : la foi d’une étrangère et le cordon écarlate", "Traverser le Jourdain et dresser des pierres de souvenir", "Jéricho : la victoire par l’obéissance", "Acan : le péché caché qui fait tomber tout le camp", "« Moi et ma maison, nous servirons l’Éternel »", "Le vrai repos, que Josué n’a pas pu donner"],
    qui: "Vous avez besoin de courage pour avancer dans ce que Dieu vous a promis.",
    mot: "Après Moïse, Josué reçoit une seule consigne : être fort, courageux, et garder la Parole. Rahab est sauvée par la foi, Jéricho tombe par l’obéissance, Acan montre qu’un péché caché a des conséquences. Josué termine par un choix clair : servir l’Éternel, lui et sa maison." },
  { id: "h-rahab", groupe: "histoires", titre: "Rahab", pour: "La foi qui sauve une étrangère",
    etapes: ["Josué 2", "Josué 6", "Matthieu 1", "Hébreux 11", "Jacques 2"],
    lecons: ["Cacher les espions : l’Éternel est Dieu en haut dans les cieux et en bas sur la terre", "Le cordon écarlate : toute sa famille est sauvée", "Rahab, ancêtre du roi David et de Jésus", "Par la foi, Rahab ne périt pas", "Une foi qui se voit dans les actes"],
    qui: "Vous pensez que votre passé vous disqualifie aux yeux de Dieu.",
    mot: "Rahab est une femme de Jéricho au passé lourd. Mais elle a entendu parler du Dieu d’Israël, et elle croit. Elle cache les espions et attache un cordon écarlate à sa fenêtre. Quand les murs tombent, sa maison est épargnée. Elle entre même dans la généalogie de Jésus. La grâce de Dieu réécrit les histoires." },
  { id: "h-debora", groupe: "histoires", titre: "Débora", pour: "Se lever quand Dieu appelle",
    etapes: ["Juges 2", "Juges 4", "Juges 5", "Hébreux 11"],
    lecons: ["Le cycle des Juges : oublier Dieu, souffrir, crier, être délivré", "Débora encourage Barak, Jaël achève le combat", "Le cantique de victoire : louer Dieu pour sa délivrance", "Barak, cité parmi les témoins de la foi"],
    qui: "Vous hésitez à prendre votre place, ou vous voulez encourager les autres à avancer.",
    mot: "Au temps des Juges, Israël oublie Dieu encore et encore. Débora, prophétesse et juge, transmet l’appel de Dieu à Barak, qui n’ose pas partir seul. La victoire vient, et une autre femme, Jaël, y a sa part. Débora chante ensuite la louange de Dieu. Une histoire de courage, de collaboration et de reconnaissance." },
  { id: "h-gedeon", groupe: "histoires", titre: "Gédéon", pour: "La force de Dieu dans la faiblesse",
    etapes: ["Juges 6", "Juges 7", "Juges 8", "Hébreux 11"],
    lecons: ["« Vaillant héros » : Dieu voit ce que nous ne voyons pas", "Trois cents hommes : pour que la gloire revienne à Dieu", "Après la victoire, le piège de l’éphod", "Gédéon parmi les témoins de la foi"],
    qui: "Vous vous sentez petit, faible ou pas à la hauteur.",
    mot: "Gédéon se cache pour battre son blé quand l’ange l’appelle « vaillant héros ». Dieu réduit son armée à trois cents hommes, pour que personne ne dise : « C’est ma main qui m’a sauvé. » Mais après la victoire, Gédéon trébuche. Une leçon d’humilité, du début à la fin." },
  { id: "h-jephthe", groupe: "histoires", titre: "Jephthé", pour: "Rejeté, choisi, et des paroles irréfléchies",
    etapes: ["Juges 10", "Juges 11", "Juges 12", "Ecclésiaste 5", "Hébreux 11"],
    lecons: ["Israël crie, et Dieu est touché par sa misère", "Chassé par ses frères, rappelé pour délivrer ; un vœu imprudent", "La guerre entre frères et le mot « Schibboleth »", "Ne pas se presser d’ouvrir la bouche devant Dieu", "Jephthé, cité parmi les témoins de la foi"],
    qui: "Vous avez été rejeté par les vôtres, ou vous voulez apprendre à peser vos paroles.",
    mot: "Jephthé est chassé par ses demi-frères à cause de sa naissance. Quand l’ennemi menace, on vient pourtant le chercher, et Dieu lui donne la victoire. Mais il a fait un vœu irréfléchi qui coûte terriblement cher à sa fille. Une histoire difficile, qui montre que Dieu peut utiliser les rejetés, et qu’il faut peser chaque parole devant lui." },
  { id: "h-samson", groupe: "histoires", titre: "Samson", pour: "Une consécration gaspillée, une grâce qui demeure",
    etapes: ["Juges 13", "Juges 14-15", "Juges 16", "Hébreux 11"],
    lecons: ["Mis à part avant même sa naissance : le naziréat", "Une force immense au service de ses envies", "Delila, la chute, puis la dernière prière", "Même Samson figure parmi les témoins de la foi"],
    qui: "Vous connaissez vos faiblesses et vous voulez apprendre à marcher dans la consécration.",
    mot: "Samson avait tout : un appel dès la naissance et une force venue de Dieu. Mais il la met au service de ses envies, jusqu’à Delila. Aveugle et enchaîné, il prie une dernière fois, et Dieu l’exauce. Un avertissement sérieux, et en même temps une immense espérance : la grâce n’abandonne pas." },
  { id: "h-ruth", groupe: "histoires", titre: "Ruth", pour: "Fidélité et rédemption",
    etapes: ["Ruth 1", "Ruth 2", "Ruth 3", "Ruth 4", "Matthieu 1"],
    lecons: ["« Ton peuple sera mon peuple, et ton Dieu sera mon Dieu »", "Glaner dans le bon champ : la providence dans les petites choses", "Se placer sous les ailes du rédempteur", "Boaz rachète : de Ruth naîtra la lignée de David", "Ruth dans la généalogie de Jésus, notre Rédempteur"],
    qui: "Vous traversez un deuil, un nouveau départ, ou vous voulez comprendre la rédemption.",
    mot: "Une veuve étrangère choisit de suivre sa belle-mère et son Dieu. Dans les champs de Boaz, la providence travaille en silence. Boaz, le « rédempteur », rachète et épouse Ruth : de cette union naîtra le roi David, puis Jésus. Quatre chapitres, et tout l’Évangile en image." },
  { id: "h-naomi", groupe: "histoires", titre: "Naomi", pour: "De l’amertume à la joie",
    etapes: ["Ruth 1", "Ruth 2", "Ruth 3", "Ruth 4", "Psaumes 30"],
    lecons: ["Tout perdre : « Ne m’appelez pas Naomi ; appelez-moi Mara »", "Reprendre espoir : Boaz est l’un de nos rédempteurs", "Conseiller Ruth avec sagesse", "Un enfant sur ses genoux : « Un fils est né à Naomi ! »", "« Le soir arrivent les pleurs, et le matin l’allégresse »"],
    qui: "Vous traversez l’amertume après un deuil ou une grande perte.",
    mot: "Naomi part à Moab avec son mari et ses fils, et revient seule, veuve et vidée. Elle demande qu’on l’appelle « Mara », amère. Mais Dieu n’a pas fini son histoire : à travers Ruth et Boaz, il lui rend la joie, et un petit-fils sur les genoux. Le livre de Ruth, lu du côté de Naomi, est une histoire de restauration." },
  { id: "h-anne", groupe: "histoires", titre: "Anne", pour: "La prière qui répand son cœur",
    etapes: ["1 Samuel 1", "1 Samuel 2", "Psaumes 62", "Luc 18"],
    lecons: ["Stérile et moquée, elle répand son âme devant l’Éternel", "Le cantique d’Anne : Dieu élève les humbles", "« Répandez vos cœurs en sa présence »", "Prier sans se relâcher : la veuve qui insiste"],
    qui: "Vous portez un désir profond ou une souffrance que vous n’osez dire qu’à Dieu.",
    mot: "Anne n’a pas d’enfant, et sa rivale la provoque chaque année. Au temple, elle prie si intensément que le prêtre la croit ivre. Elle promet de donner son fils à Dieu, et elle tient parole. Son cantique célèbre le Dieu qui abaisse les orgueilleux et relève les humbles. Une école de prière honnête." },
  { id: "h-eli-samuel", groupe: "histoires", titre: "Éli et Samuel", pour: "Écouter Dieu, de génération en génération",
    etapes: ["1 Samuel 1", "1 Samuel 2", "1 Samuel 3", "1 Samuel 4", "1 Samuel 7-8", "Luc 1"],
    lecons: ["Anne : prier avec persévérance et tout confier", "Les fils d’Éli : quand un père ne reprend pas ses enfants", "« Parle, car ton serviteur écoute »", "L’arche prise : « La gloire est bannie d’Israël »", "Samuel juge avec droiture, le peuple réclame un roi", "Le cantique de Marie fait écho à celui d’Anne"],
    qui: "Vous êtes parent, responsable, ou vous voulez apprendre à écouter la voix de Dieu.",
    mot: "Anne prie avec larmes et confie son fils à Dieu. Éli, prêtre, laisse ses fils mépriser les choses saintes. Le jeune Samuel, lui, apprend à dire : « Parle, car ton serviteur écoute. » Deux maisons, deux héritages : une histoire qui interroge notre manière de transmettre la foi." },
  { id: "h-saul", groupe: "histoires", titre: "Saül", pour: "Un bon départ ne suffit pas",
    etapes: ["1 Samuel 9-10", "1 Samuel 13", "1 Samuel 15", "1 Samuel 18", "1 Samuel 28", "1 Samuel 31", "Actes 13"],
    lecons: ["Choisi, humble, saisi par l’Esprit", "L’impatience : agir sans attendre Dieu", "« L’obéissance vaut mieux que les sacrifices »", "La jalousie envers David", "Consulter une nécromancienne : se tourner vers les ténèbres", "Une fin tragique sur la montagne de Guilboa", "Paul relit l’histoire : de Saül à David, puis à Jésus"],
    qui: "Vous voulez comprendre pourquoi on peut bien commencer et mal finir.",
    mot: "Saül était humble au départ, choisi par Dieu et rempli de son Esprit. Puis l’impatience, la désobéissance à moitié, la jalousie et enfin la nécromancienne l’éloignent de Dieu. « L’obéissance vaut mieux que les sacrifices » : un parcours sérieux, pour garder le cœur." },
  { id: "h-jonathan", groupe: "histoires", titre: "Jonathan", pour: "L’amitié fidèle",
    etapes: ["1 Samuel 14", "1 Samuel 18", "1 Samuel 20", "2 Samuel 1", "2 Samuel 9", "Jean 15"],
    lecons: ["L’audace de la foi : Dieu peut sauver avec peu comme avec beaucoup", "Une alliance d’amitié avec David", "Choisir la fidélité plutôt que son intérêt", "David pleure son ami", "Mephiboscheth à la table du roi : la grâce par amour pour Jonathan", "« Il n’y a pas de plus grand amour que de donner sa vie pour ses amis »"],
    qui: "Vous voulez apprendre à être un ami fidèle, ou vous avez besoin d’en trouver un.",
    mot: "Jonathan est le fils du roi Saül, l’héritier du trône. Pourtant il aime David comme lui-même et le protège contre son propre père, en sachant que David régnera à sa place. Après sa mort, David accueille son fils infirme, Mephiboscheth, à sa table. Une amitié sans jalousie, et une image de la grâce de Dieu." },
  { id: "h-david", groupe: "histoires", titre: "David", pour: "Un cœur selon Dieu",
    etapes: ["1 Samuel 16", "1 Samuel 17", "1 Samuel 24", "2 Samuel 6", "2 Samuel 7", "2 Samuel 11-12", "Psaumes 51", "2 Samuel 15-18", "Actes 2"],
    lecons: ["L’homme regarde à l’apparence, l’Éternel regarde au cœur", "Goliath : « La victoire appartient à l’Éternel »", "Épargner Saül : laisser Dieu juger", "Danser devant l’arche : la joie d’adorer", "La promesse d’un trône éternel : le Messie", "Bethsabée, Urie, puis Nathan : « Tu es cet homme-là ! »", "La prière de repentance : « Crée en moi un cœur pur »", "Absalom : les conséquences du péché dans la famille", "Pierre montre que David annonçait la résurrection de Jésus"],
    qui: "Vous voulez un cœur entier pour Dieu, y compris après une chute.",
    mot: "Le berger choisi, le vainqueur de Goliath, l’homme qui épargne Saül, le roi qui danse devant l’arche. Puis la chute avec Bethsabée, et la repentance du Psaume 51. Dieu promet à David un trône éternel : la promesse s’accomplit en Jésus, fils de David et ressuscité." },
  { id: "h-nathan", groupe: "histoires", titre: "Nathan", pour: "Dire la vérité avec amour",
    etapes: ["2 Samuel 7", "2 Samuel 12", "1 Rois 1", "Éphésiens 4"],
    lecons: ["Porter à David la promesse d’une maison éternelle", "La parabole de la brebis : « Tu es cet homme-là ! »", "Veiller à ce que la volonté de Dieu s’accomplisse pour Salomon", "Professer la vérité avec amour"],
    qui: "Vous devez dire une vérité difficile à quelqu’un, avec amour et courage.",
    mot: "Nathan est le prophète de David. Il lui apporte la plus belle promesse, celle d’un trône éternel. Puis il doit lui annoncer son péché avec Bethsabée. Il ne crie pas : il raconte une parabole, et David se condamne lui-même. Plus tard, il veille à la succession de Salomon. Un modèle pour reprendre avec sagesse et fidélité." },
  { id: "h-abigail", groupe: "histoires", titre: "Abigaïl", pour: "La sagesse qui apaise",
    etapes: ["1 Samuel 25", "Proverbes 15", "Jacques 3"],
    lecons: ["Nabal l’insensé, David en colère, Abigaïl qui intervient avec sagesse", "« Une réponse douce calme la fureur »", "La sagesse d’en haut est pure, pacifique et modérée"],
    qui: "Vous êtes souvent pris au milieu des conflits, ou vous voulez apprendre à calmer la colère.",
    mot: "Nabal insulte David, qui part avec ses hommes pour se venger. Abigaïl, la femme de Nabal, se lève, prépare des vivres et va à sa rencontre avec humilité. Ses paroles arrêtent David au bord du péché. Un chapitre court et puissant sur l’art d’apaiser, et sur la sagesse qui empêche le mal." },
  { id: "h-salomon", groupe: "histoires", titre: "Salomon", pour: "La sagesse et le cœur partagé",
    etapes: ["1 Rois 3", "1 Rois 8", "1 Rois 10", "1 Rois 11", "Proverbes 1-3", "Matthieu 12"],
    lecons: ["Demander la sagesse plutôt que la richesse", "La dédicace du temple : une prière pour tout le peuple", "La reine de Saba et la gloire du royaume", "Un cœur détourné par des femmes étrangères et leurs dieux", "« La crainte de l’Éternel est le commencement de la science »", "« Il y a ici plus que Salomon » : Jésus, la vraie sagesse"],
    qui: "Vous cherchez la sagesse pour vos choix, et vous voulez garder un cœur fidèle.",
    mot: "Salomon demande la sagesse, bâtit le temple et attire la reine de Saba. Mais son cœur se partage, et le royaume se fissure. Les Proverbes montrent la sagesse qu’il a reçue ; Jésus dit qu’il y a « plus que Salomon » en lui. La vraie sagesse a un visage." },
  { id: "h-elie", groupe: "histoires", titre: "Élie", pour: "Le Dieu qui répond",
    etapes: ["1 Rois 17", "1 Rois 18", "1 Rois 19", "1 Rois 21", "2 Rois 2", "Luc 9"],
    lecons: ["Les corbeaux et la veuve : Dieu pourvoit chaque jour", "Le Carmel : « Jusqu’à quand clocherez-vous des deux côtés ? »", "L’épuisement, puis le murmure doux et léger", "Naboth : dénoncer l’injustice des puissants", "Élie enlevé, Élisée reçoit une double part de son esprit", "Élie sur la montagne avec Jésus transfiguré"],
    qui: "Vous êtes fatigué, découragé, ou vous voulez voir Dieu agir avec puissance.",
    mot: "Élie défie les prophètes de Baal sur le Carmel, et le feu tombe. Le lendemain, épuisé, il veut mourir. Dieu le nourrit, le laisse dormir, puis lui parle dans un murmure doux et léger. Le même Dieu qui répond par le feu prend soin de ses serviteurs fatigués." },
  { id: "h-elisee", groupe: "histoires", titre: "Élisée", pour: "Une double part, au service des autres",
    etapes: ["2 Rois 2", "2 Rois 4", "2 Rois 5", "2 Rois 6", "Luc 4"],
    lecons: ["Suivre son maître jusqu’au bout et demander une double part", "L’huile de la veuve et l’enfant de la Sunamite", "Naaman guéri en se plongeant sept fois : l’humilité de la foi", "« Ceux qui sont avec nous sont en plus grand nombre »", "Jésus cite Naaman : la grâce pour les étrangers"],
    qui: "Vous voulez servir Dieu dans la vie concrète des gens, avec foi.",
    mot: "Élisée refuse de quitter Élie et reçoit une double part de son esprit. Son ministère est fait de gestes concrets : une veuve sauvée de ses dettes, un enfant ramené à la vie, un général syrien guéri, un serviteur dont les yeux s’ouvrent sur l’armée de Dieu. Jésus lui-même citera Naaman pour montrer que la grâce dépasse les frontières." },
  { id: "h-josaphat", groupe: "histoires", titre: "Josaphat", pour: "Le combat appartient à Dieu",
    etapes: ["2 Chroniques 17", "2 Chroniques 18", "2 Chroniques 20", "Éphésiens 6"],
    lecons: ["Un roi qui fait enseigner la Loi dans tout le pays", "L’alliance dangereuse avec Achab", "« Nous ne savons que faire, mais nos yeux sont sur toi »", "Revêtir les armes de Dieu"],
    qui: "Vous êtes face à une situation qui vous dépasse complètement.",
    mot: "Trois armées marchent contre Juda. Josaphat a peur, mais il rassemble le peuple pour jeûner et prier : « Nous ne savons que faire, mais nos yeux sont sur toi. » Dieu répond : ce n’est pas vous qui combattrez. Le roi envoie des chantres devant l’armée, et la victoire vient pendant la louange." },
  { id: "h-jonas", groupe: "histoires", titre: "Jonas", pour: "La grâce de Dieu pour tous",
    etapes: ["Jonas 1", "Jonas 2", "Jonas 3", "Jonas 4", "Matthieu 12"],
    lecons: ["Fuir loin de Dieu, et la tempête", "Prier du fond du poisson : « Le salut vient de l’Éternel »", "Ninive se repent, Dieu fait grâce", "La colère de Jonas et le cœur de Dieu pour les perdus", "Le signe de Jonas : trois jours, puis la résurrection"],
    qui: "Vous avez du mal avec certaines personnes, ou vous fuyez ce que Dieu vous demande.",
    mot: "Jonas fuit, Dieu le rattrape. Ninive, la ville ennemie, se repent, et Dieu fait grâce, au grand dépit du prophète. Le livre se termine sur une question de Dieu sur sa compassion. Jésus parle du « signe de Jonas » : trois jours, puis la résurrection." },
  { id: "h-osee", groupe: "histoires", titre: "Osée", pour: "L’amour qui ne lâche pas",
    etapes: ["Osée 1", "Osée 2", "Osée 3", "Osée 11", "Osée 14", "Romains 9"],
    lecons: ["Épouser une femme infidèle : l’image d’un peuple infidèle", "« Je l’attirerai… et je parlerai à son cœur »", "Racheter son épouse : un amour qui paie le prix", "« Quand Israël était jeune, je l’aimais »", "Revenir à Dieu : il guérit l’infidélité", "« J’appellerai mon peuple celui qui n’était pas mon peuple »"],
    qui: "Vous doutez que Dieu puisse encore vous aimer après vos infidélités.",
    mot: "Dieu demande à Osée d’épouser une femme qui le trompera, puis d’aller la racheter. Sa vie devient une parabole : Israël court après d’autres dieux, et Dieu continue de l’aimer. C’est l’un des livres les plus tendres de la Bible, qui annonce le Dieu qui vient chercher et racheter, jusqu’à la croix." },
  { id: "h-esaie", groupe: "histoires", titre: "Ésaïe", pour: "Me voici, envoie-moi",
    etapes: ["Ésaïe 6", "Ésaïe 9", "Ésaïe 40", "Ésaïe 53", "Actes 8"],
    lecons: ["La vision du trône : « Me voici, envoie-moi »", "« Un enfant nous est né » : le Prince de la paix", "« Consolez, consolez mon peuple » : ceux qui se confient en l’Éternel renouvellent leur force", "Le serviteur souffrant, blessé pour nos péchés", "Philippe lit Ésaïe 53 et annonce Jésus"],
    qui: "Vous sentez un appel de Dieu, ou vous voulez voir Jésus annoncé dans l’Ancien Testament.",
    mot: "Ésaïe voit le Seigneur sur son trône, réalise son péché, est purifié, puis répond : « Me voici, envoie-moi. » Son livre annonce l’enfant qui naîtra, le Dieu qui console, et le serviteur blessé pour nos péchés. Sept siècles avant Jésus, c’est presque un Évangile." },
  { id: "h-ezechias", groupe: "histoires", titre: "Ézéchias", pour: "Prier quand la menace grandit",
    etapes: ["2 Rois 18", "2 Rois 19", "2 Rois 20", "Philippiens 4"],
    lecons: ["Un roi qui se confie en l’Éternel et abat les idoles", "Étaler la lettre de menace devant Dieu", "Guéri, puis l’orgueil devant les envoyés de Babylone", "Tout présenter à Dieu dans la prière"],
    qui: "Vous recevez une mauvaise nouvelle et vous ne savez pas comment réagir.",
    mot: "Ézéchias purifie le pays de ses idoles. Quand l’Assyrie menace Jérusalem et envoie une lettre arrogante, il monte au temple et l’étale devant l’Éternel. Dieu délivre la ville en une nuit. Plus tard, malade, il prie et reçoit quinze ans de plus, mais il montre ses trésors avec orgueil. Un roi fidèle, et humain." },
  { id: "h-manasse", groupe: "histoires", titre: "Manassé", pour: "Personne n’est trop loin",
    etapes: ["2 Rois 21", "2 Chroniques 33", "Luc 15", "1 Timothée 1"],
    lecons: ["Le pire des rois : idoles, occultisme et sang innocent", "Dans les chaînes, il s’humilie et Dieu l’écoute", "Le père qui court vers le fils perdu", "Jésus est venu sauver les pécheurs, « dont je suis le premier »"],
    qui: "Vous pensez avoir fait trop de mal pour être pardonné, ou vous priez pour quelqu’un de très loin de Dieu.",
    mot: "Manassé est le roi le plus mauvais de Juda : idoles dans le temple, pratiques occultes, sang innocent. Pourtant, emmené enchaîné à Babylone, il s’humilie devant Dieu, et Dieu l’écoute et le ramène. Si Dieu a pardonné à Manassé, il peut pardonner à quiconque revient vers lui." },
  { id: "h-josias", groupe: "histoires", titre: "Josias", pour: "Redécouvrir la Parole",
    etapes: ["2 Rois 22", "2 Rois 23", "2 Chroniques 35", "2 Timothée 3"],
    lecons: ["Roi à huit ans, il cherche Dieu ; le livre de la Loi est retrouvé", "L’alliance renouvelée et le pays purifié", "Une Pâque comme on n’en avait plus célébré", "« Toute Écriture est inspirée de Dieu »"],
    qui: "Vous êtes jeune et vous voulez changer les choses, ou vous redécouvrez la Bible.",
    mot: "Josias devient roi à huit ans, dans un pays qui a oublié Dieu. En réparant le temple, on retrouve le livre de la Loi. En l’entendant, le roi est bouleversé et engage tout le peuple à revenir à Dieu. Une réforme profonde commence par une Parole redécouverte et prise au sérieux." },
  { id: "h-jeremie", groupe: "histoires", titre: "Jérémie", pour: "Fidèle même quand on n’écoute pas",
    etapes: ["Jérémie 1", "Jérémie 18", "Jérémie 20", "Jérémie 29", "Jérémie 31", "Jérémie 37-38", "Hébreux 8"],
    lecons: ["Connu et appelé avant même sa naissance", "Le potier et l’argile : Dieu peut refaire", "Découragé, mais la Parole brûle en lui comme un feu", "Des projets de paix et non de malheur", "La nouvelle alliance écrite dans les cœurs", "Jeté dans la citerne, toujours fidèle", "Jésus, médiateur de la nouvelle alliance"],
    qui: "Vous servez Dieu sans voir de résultats, ou vous traversez une période de découragement.",
    mot: "Jérémie est appelé jeune et prêche quarante ans à un peuple qui ne l’écoute pas. On le frappe, on l’emprisonne, on le jette dans une citerne. Il pleure, il se plaint à Dieu, mais il continue. Au cœur des jugements, il annonce une nouvelle alliance, écrite dans les cœurs : celle que Jésus scellera." },
  { id: "h-ezechiel", groupe: "histoires", titre: "Ézéchiel", pour: "Dieu fait revivre",
    etapes: ["Ézéchiel 1", "Ézéchiel 2-3", "Ézéchiel 18", "Ézéchiel 34", "Ézéchiel 36", "Ézéchiel 37", "Jean 10"],
    lecons: ["La vision de la gloire de Dieu, en exil", "Appelé comme sentinelle : manger le rouleau et parler", "Chacun responsable devant Dieu : « Convertissez-vous donc, et vivez »", "Dieu lui-même cherchera ses brebis", "« Je vous donnerai un cœur nouveau »", "Les ossements desséchés reprennent vie par l’Esprit", "Jésus, le bon berger annoncé par Ézéchiel"],
    qui: "Vous vous sentez sec spirituellement, ou vous priez pour un réveil.",
    mot: "Ézéchiel est prêtre, exilé à Babylone avec son peuple. Il voit la gloire de Dieu loin du temple, et Dieu l’appelle à être sentinelle. Son livre annonce un cœur nouveau, un Esprit nouveau, un berger fidèle. Et dans une vallée d’ossements desséchés, il voit l’Esprit redonner la vie. Rien n’est trop mort pour Dieu." },
  { id: "h-daniel", groupe: "histoires", titre: "Daniel", pour: "Fidèle au milieu de Babylone",
    etapes: ["Daniel 1", "Daniel 2", "Daniel 3", "Daniel 6", "Daniel 7", "Marc 14"],
    lecons: ["Résoudre dans son cœur de ne pas se souiller", "Le rêve de la statue : Dieu dirige l’histoire", "La fournaise : fidèles, même si Dieu ne nous délivre pas", "La fosse aux lions : prier comme d’habitude", "Le Fils de l’homme qui vient sur les nuées", "Jésus se présente comme ce Fils de l’homme"],
    qui: "Vous voulez rester fidèle dans un monde qui ne partage pas votre foi.",
    mot: "Exilé à Babylone, Daniel garde sa foi sans se cacher ni se révolter. Ses amis refusent de se prosterner, même face à la fournaise. Daniel continue à prier, même face aux lions. Et il voit le Fils de l’homme venir sur les nuées : Jésus se reconnaîtra dans cette vision." },
  { id: "h-esdras", groupe: "histoires", titre: "Esdras", pour: "Étudier, pratiquer, enseigner",
    etapes: ["Esdras 1", "Esdras 3", "Aggée 1", "Esdras 7", "Esdras 9-10"],
    lecons: ["Cyrus libère les exilés : Dieu tient parole", "Les fondations du temple : des larmes et des cris de joie", "« Considérez attentivement vos voies » : Dieu d’abord", "Esdras applique son cœur à étudier, pratiquer et enseigner la Loi", "La confession et le retour à la sainteté"],
    qui: "Vous voulez enraciner votre vie dans la Parole et la transmettre.",
    mot: "Après soixante-dix ans d’exil, Dieu ouvre la porte du retour, comme il l’avait promis. On rebâtit le temple, entre larmes et joie, et le prophète Aggée secoue un peuple qui s’occupe d’abord de ses maisons. Puis Esdras arrive : un homme qui a décidé d’étudier la Loi, de la pratiquer et de l’enseigner, dans cet ordre. Une feuille de route pour tout disciple." },
  { id: "h-esther", groupe: "histoires", titre: "Esther", pour: "Pour un temps comme celui-ci",
    etapes: ["Esther 2", "Esther 3-4", "Esther 5-7", "Esther 8-10", "Romains 8"],
    lecons: ["Une orpheline choisie, et Mardochée qui veille", "Le complot d’Haman, l’appel au courage", "Jeûne, audace et retournement de situation", "La délivrance et la fête de Pourim", "Dieu caché mais présent : « toutes choses concourent au bien »"],
    qui: "Vous vous demandez où est Dieu quand il semble silencieux.",
    mot: "Le nom de Dieu n’apparaît pas une seule fois dans le livre d’Esther, et pourtant sa main est partout. Une jeune orpheline devient reine, un complot se retourne, un peuple est sauvé. « Qui sait si ce n’est pas pour un temps comme celui-ci ? » Dieu place chacun là où il veut agir." },
  { id: "h-nehemie", groupe: "histoires", titre: "Néhémie", pour: "Rebâtir avec prière et courage",
    etapes: ["Néhémie 1", "Néhémie 2", "Néhémie 4", "Néhémie 6", "Néhémie 8", "Néhémie 9"],
    lecons: ["Pleurer, jeûner et prier pour Jérusalem", "Une prière éclair devant le roi, puis l’inspection des murailles", "Travailler d’une main, tenir l’arme de l’autre", "Ne pas quitter le grand ouvrage malgré les pièges", "La lecture de la Loi : « la joie de l’Éternel sera votre force »", "Confesser l’histoire du peuple et la fidélité de Dieu"],
    qui: "Vous portez un projet pour Dieu, ou vous faites face à l’opposition.",
    mot: "Néhémie apprend que Jérusalem est en ruines et commence par pleurer et prier. Puis il ose demander au roi, organise le travail, affronte les moqueries et les menaces. En cinquante-deux jours, la muraille est relevée. Le peuple écoute ensuite la Parole et retrouve la joie. Prière et action vont ensemble." },
  { id: "h-marie-joseph", groupe: "histoires-nt", titre: "Marie et Joseph", pour: "Dire oui à Dieu",
    etapes: ["Luc 1", "Matthieu 1", "Luc 2", "Matthieu 2", "Galates 4"],
    lecons: ["L’annonce à Marie : « Je suis la servante du Seigneur »", "Joseph obéit sans tout comprendre et accueille Marie", "La naissance à Bethléem et l’annonce aux bergers", "Les mages, Hérode et la fuite en Égypte", "« Lorsque les temps ont été accomplis, Dieu a envoyé son Fils »"],
    qui: "Vous voulez redécouvrir le récit de Noël, ou apprendre à dire oui à Dieu.",
    mot: "Une jeune fille de Nazareth reçoit une annonce impossible et répond : « Je suis la servante du Seigneur. » Joseph, homme juste, obéit sans comprendre. Jésus naît dans une étable, annoncé à des bergers, cherché par des mages, menacé par un roi. Dieu entre dans notre histoire par la petite porte." },
  { id: "h-jean-baptiste", groupe: "histoires-nt", titre: "Jean-Baptiste", pour: "Préparer le chemin",
    etapes: ["Luc 1", "Luc 3", "Jean 1", "Jean 3", "Matthieu 11", "Matthieu 14"],
    lecons: ["Une naissance promise à des parents âgés", "La voix dans le désert appelle à la repentance", "« Voici l’Agneau de Dieu, qui ôte le péché du monde »", "« Il faut qu’il croisse, et que je diminue »", "Le doute en prison, et la réponse de Jésus", "Un témoin fidèle jusqu’à la mort"],
    qui: "Vous voulez mettre Jésus au centre, et pas vous-même.",
    mot: "Jean-Baptiste vit au désert et appelle à changer de vie. Les foules accourent, mais il montre Jésus : « Voici l’Agneau de Dieu. » Quand ses disciples le quittent pour suivre Jésus, il se réjouit. En prison, il doute, et Jésus lui répond avec douceur. Le plus grand des prophètes s’est fait petit." },
  { id: "h-pierre", groupe: "histoires-nt", titre: "Pierre", pour: "Tomber et être relevé",
    etapes: ["Luc 5", "Matthieu 14", "Matthieu 16", "Luc 22", "Jean 21", "Actes 2", "1 Pierre 1"],
    lecons: ["La pêche miraculeuse : « Je suis un homme pécheur »", "Marcher sur l’eau, puis douter", "« Tu es le Christ, le Fils du Dieu vivant »", "Le reniement, et le regard de Jésus", "« M’aimes-tu ? » : restauré par Jésus", "Le premier sermon : trois mille personnes ajoutées à l’Église", "Une espérance vivante par la résurrection"],
    qui: "Vous êtes tombé, vous avez déçu, et vous vous demandez si Dieu peut encore vous utiliser.",
    mot: "Pierre suit Jésus avec passion, marche sur l’eau, confesse qu’il est le Christ, puis le renie trois fois. Après la résurrection, Jésus lui demande trois fois : « M’aimes-tu ? » Restauré, Pierre prêche à la Pentecôte, et trois mille personnes croient. Personne n’est trop tombé pour être relevé." },
  { id: "h-jean", groupe: "histoires-nt", titre: "Jean", pour: "Le disciple que Jésus aimait",
    etapes: ["Marc 3", "Luc 9", "Jean 13", "Jean 19", "1 Jean 4", "Apocalypse 1"],
    lecons: ["Un « fils du tonnerre » appelé par Jésus", "Vouloir faire descendre le feu : Jésus reprend son zèle", "Penché sur la poitrine de Jésus", "Au pied de la croix, il reçoit Marie chez lui", "« Dieu est amour » : le tonnerre devenu tendresse", "Jésus glorifié se révèle à Jean à Patmos"],
    qui: "Vous avez un tempérament fort et vous voulez que Dieu le transforme en amour.",
    mot: "Jean et son frère étaient surnommés « fils du tonnerre ». Ils voulaient faire tomber le feu du ciel sur un village. Des années plus tard, Jean écrit : « Dieu est amour. » Entre les deux, il y a eu trois ans près de Jésus, la croix, le tombeau vide. Jésus transforme le caractère de ceux qui restent près de lui." },
  { id: "h-rencontres", groupe: "histoires-nt", titre: "Les rencontres de Jésus", pour: "Une rencontre change tout",
    etapes: ["Jean 3", "Jean 4", "Luc 7", "Jean 8", "Marc 10", "Luc 19", "Luc 23"],
    lecons: ["Nicodème, de nuit : naître de nouveau", "La Samaritaine : l’eau vive qui désaltère pour toujours", "La femme pécheresse : beaucoup pardonnée, elle aime beaucoup", "La femme adultère : « Je ne te condamne pas non plus »", "Le jeune homme riche s’en va, Bartimée suit Jésus", "Zachée : « Le Fils de l’homme est venu chercher et sauver ce qui était perdu »", "Le brigand sur la croix : « Aujourd’hui tu seras avec moi dans le paradis »"],
    qui: "Vous voulez voir comment Jésus rejoint chacun, là où il en est.",
    mot: "Un chef religieux qui vient de nuit, une femme rejetée au puits, une pécheresse en larmes, un collecteur d’impôts perché dans un arbre, un brigand en train de mourir. Jésus ne traite personne de la même façon, mais il offre à chacun la même chose : le pardon et une vie nouvelle." },
  { id: "h-bartimee", groupe: "histoires-nt", titre: "Bartimée", pour: "Crier vers Jésus, et le suivre",
    etapes: ["Marc 10", "Luc 18", "Ésaïe 35", "Jean 9"],
    lecons: ["« Fils de David, aie pitié de moi ! » : crier plus fort que les reproches", "« Que veux-tu que je te fasse ? »", "Le Messie qui ouvre les yeux des aveugles", "« J’étais aveugle et maintenant je vois »"],
    qui: "Vous avez besoin que Jésus vous rencontre, et vous ne voulez plus vous taire.",
    mot: "Bartimée est aveugle et mendie au bord de la route de Jéricho. Quand Jésus passe, il crie. On lui dit de se taire, il crie plus fort. Jésus s’arrête et lui demande : « Que veux-tu que je te fasse ? » Bartimée recouvre la vue, et il suit Jésus sur le chemin. Une foi qui ose déranger." },
  { id: "h-centenier", groupe: "histoires-nt", titre: "Le centenier", pour: "Une foi qui étonne Jésus",
    etapes: ["Matthieu 8", "Luc 7", "Marc 15", "Actes 10"],
    lecons: ["« Dis seulement un mot, et mon serviteur sera guéri »", "L’humilité d’un officier aimé du peuple", "Au pied de la croix : « Assurément, cet homme était Fils de Dieu »", "Corneille, un autre centenier qui reçoit l’Évangile"],
    qui: "Vous voulez une foi humble qui fait confiance à la parole de Jésus.",
    mot: "Un officier romain, un étranger, vient demander à Jésus de guérir son serviteur. Il ne se sent pas digne de le recevoir chez lui : « Dis seulement un mot. » Jésus s’étonne : il n’a pas trouvé une telle foi en Israël. Un autre centenier, au pied de la croix, reconnaîtra le Fils de Dieu. Les étrangers voient parfois mieux que les autres." },
  { id: "h-bethanie", groupe: "histoires-nt", titre: "Marthe, Marie et Lazare", pour: "Je suis la résurrection et la vie",
    etapes: ["Luc 10", "Jean 11", "Jean 12", "1 Thessaloniciens 4"],
    lecons: ["Marthe s’agite, Marie écoute : « une seule chose est nécessaire »", "« Je suis la résurrection et la vie » : Lazare sort du tombeau", "Marie verse le parfum : adorer sans compter", "L’espérance pour ceux qui sont morts en Christ"],
    qui: "Vous êtes débordé, en deuil, ou vous voulez apprendre à adorer.",
    mot: "Une maison de Béthanie où Jésus aime venir. Marthe sert, Marie écoute à ses pieds. Quand Lazare meurt, Jésus pleure avec ses amies, puis le rappelle à la vie. Peu avant la croix, Marie répand un parfum précieux sur ses pieds. Une famille qui a connu Jésus dans le quotidien, le deuil et l’adoration." },
  { id: "h-thomas", groupe: "histoires-nt", titre: "Thomas", pour: "Du doute à la foi",
    etapes: ["Jean 11", "Jean 14", "Jean 20", "Jean 21"],
    lecons: ["« Allons aussi, afin de mourir avec lui »", "« Je suis le chemin, la vérité, et la vie »", "« Mon Seigneur et mon Dieu ! »", "Avec les disciples au bord du lac"],
    qui: "Vous avez des doutes et vous vous demandez si Dieu les accepte.",
    mot: "Thomas est courageux, prêt à mourir avec Jésus. Il pose des questions franches, comme celle du chemin. Après la résurrection, il veut voir et toucher. Jésus revient pour lui, et Thomas fait la plus belle confession : « Mon Seigneur et mon Dieu ! » Le doute honnête peut mener à une foi solide." },
  { id: "h-judas", groupe: "histoires-nt", titre: "Judas", pour: "Proche de Jésus, sans lui donner son cœur",
    etapes: ["Jean 12", "Matthieu 26", "Matthieu 27", "Actes 1"],
    lecons: ["L’amour de l’argent derrière de belles paroles", "Trente pièces d’argent et un baiser", "Le remords sans la repentance", "Une place laissée vide, confiée à un autre"],
    qui: "Vous voulez comprendre la différence entre le remords et la vraie repentance.",
    mot: "Judas a marché trois ans avec Jésus, vu ses miracles, entendu ses paroles. Mais l’argent avait pris son cœur, et il livre Jésus pour trente pièces d’argent. Ensuite il regrette, mais au lieu de revenir vers Jésus, il s’enfonce dans le désespoir. Pierre aussi avait renié, mais il est revenu. Toute la différence est là." },
  { id: "h-croix", groupe: "histoires-nt", titre: "La croix et la résurrection", pour: "La semaine qui a changé le monde",
    etapes: ["Matthieu 21", "Jean 13", "Matthieu 26", "Luc 23", "Jean 19", "Jean 20", "1 Corinthiens 15"],
    lecons: ["L’entrée à Jérusalem : le roi monté sur un ânon", "Le lavement des pieds : aimer en servant", "Gethsémané : « que ta volonté soit faite »", "Jugé, condamné, crucifié à notre place", "« Tout est accompli »", "Le tombeau vide : il est vivant !", "Christ ressuscité, prémices de notre résurrection"],
    qui: "Vous voulez méditer le cœur de l’Évangile, à Pâques ou à tout moment.",
    mot: "De l’entrée à Jérusalem au tombeau vide, voici les jours les plus importants de l’histoire. Jésus sert ses disciples, prie dans l’angoisse, se laisse condamner et meurt sur la croix à notre place. Puis il ressuscite. « Si Christ n’est pas ressuscité, votre foi est vaine », écrit Paul. Mais il est ressuscité." },
  { id: "h-marie-magdala", groupe: "histoires-nt", titre: "Marie de Magdala", pour: "Délivrée et envoyée",
    etapes: ["Luc 8", "Jean 19", "Jean 20"],
    lecons: ["Délivrée de sept démons, elle sert Jésus de ses biens", "Au pied de la croix, quand les autres ont fui", "Appelée par son nom, première témoin de la résurrection"],
    qui: "Vous avez été libéré de quelque chose et vous voulez suivre Jésus de tout votre cœur.",
    mot: "Jésus a délivré Marie de Magdala de sept démons. Depuis, elle le suit et le sert. Elle est là à la croix, là au tombeau, en pleurs, quand tous sont partis. Jésus ressuscité l’appelle par son nom, et elle devient la première à annoncer : « J’ai vu le Seigneur. »" },
  { id: "h-ananias", groupe: "histoires-nt", titre: "Ananias et Saphira", pour: "Dieu veut la vérité",
    etapes: ["Actes 4", "Actes 5", "Psaumes 51", "1 Jean 1"],
    lecons: ["La générosité de l’Église naissante", "Mentir au Saint-Esprit : un avertissement solennel", "« Tu veux que la vérité soit au fond du cœur »", "Marcher dans la lumière et confesser nos péchés"],
    qui: "Vous voulez une foi vraie, sans apparence ni double vie.",
    mot: "Dans l’Église naissante, beaucoup donnent leurs biens avec joie. Ananias et Saphira veulent la même réputation, mais en gardant une partie en secret et en mentant. Le problème n’est pas l’argent, mais le mensonge à Dieu. Leur mort soudaine remplit l’Église d’une sainte crainte. Dieu ne demande pas la perfection, il demande la vérité." },
  { id: "h-etienne-philippe", groupe: "histoires-nt", titre: "Étienne et Philippe", pour: "Des serviteurs remplis de l’Esprit",
    etapes: ["Actes 6", "Actes 7", "Actes 8", "Actes 21"],
    lecons: ["Choisis pour servir aux tables, pleins de foi et d’Esprit Saint", "Étienne lapidé voit Jésus et pardonne : « Seigneur, ne leur impute pas ce péché »", "Philippe en Samarie, puis l’Éthiopien baptisé sur la route de Gaza", "Philippe l’évangéliste, des années plus tard, toujours fidèle"],
    qui: "Vous servez dans l’ombre, ou vous subissez des moqueries à cause de votre foi.",
    mot: "Étienne et Philippe sont choisis pour servir les veuves, une tâche toute simple. Dieu fait pourtant par eux de grandes choses. Étienne témoigne jusqu’à la mort et pardonne comme son Maître ; parmi les témoins se tient un jeune homme nommé Saul, le futur apôtre Paul. Philippe, lui, porte l’Évangile en Samarie et jusqu’à un ministre éthiopien." },
  { id: "h-dorcas", groupe: "histoires-nt", titre: "Dorcas", pour: "Des mains qui servent",
    etapes: ["Actes 9", "Proverbes 31", "Matthieu 25"],
    lecons: ["Tabitha, riche en bonnes œuvres, relevée par Pierre", "La femme qui tend la main au malheureux", "« C’est à moi que vous les avez faites »"],
    qui: "Vous servez les autres avec vos mains, souvent sans être vu.",
    mot: "Dorcas, aussi appelée Tabitha, faisait beaucoup de bonnes œuvres et cousait des vêtements pour les veuves. À sa mort, les veuves montrent en pleurant les tuniques qu’elle avait faites. Pierre prie, et Dieu la ramène à la vie. Une histoire qui honore le service discret : aux yeux de Dieu, rien de ce qu’on fait pour les autres n’est petit." },
  { id: "h-corneille", groupe: "histoires-nt", titre: "Corneille", pour: "L’Évangile pour toutes les nations",
    etapes: ["Actes 10", "Actes 11", "Actes 15", "Éphésiens 2"],
    lecons: ["Un officier romain qui prie, et la vision de Pierre", "« Dieu a donc accordé la repentance aussi aux païens »", "Le concile de Jérusalem : sauvés par la grâce", "Un seul peuple en Christ : le mur de séparation abattu"],
    qui: "Vous voulez comprendre que l’Évangile est pour tous, sans distinction.",
    mot: "Corneille est un officier romain, un païen qui prie et qui donne. Au même moment, Pierre reçoit une vision qui bouscule ses certitudes. Quand Pierre entre chez Corneille et annonce Jésus, l’Esprit tombe sur ceux qui écoutent. L’Église comprend alors que Dieu ne fait pas de favoritisme : le salut est pour toutes les nations." },
  { id: "h-paul", groupe: "histoires-nt", titre: "Paul, sa vie", pour: "De persécuteur à apôtre",
    etapes: ["Actes 9", "Actes 13", "Actes 16", "Actes 17", "Actes 20", "Actes 27-28", "2 Timothée 4"],
    lecons: ["Sur le chemin de Damas : le persécuteur rencontre Jésus", "Envoyé en mission avec Barnabas", "À Philippes : chanter en prison, et le geôlier sauvé", "À Athènes : annoncer le Dieu inconnu", "Les adieux aux anciens d’Éphèse : achever sa course", "Naufrage et arrivée à Rome : Dieu garde son serviteur", "« J’ai combattu le bon combat, j’ai achevé la course, j’ai gardé la foi »"],
    qui: "Vous voulez voir comment Dieu peut transformer une vie et l’envoyer en mission.",
    mot: "Saul persécute les chrétiens avec zèle, jusqu’au jour où Jésus l’arrête sur la route de Damas. Le persécuteur devient l’apôtre des nations : voyages, prisons, naufrage, Églises fondées partout. À la fin de sa vie, il peut écrire qu’il a gardé la foi. Ce parcours suit sa vie ; le parcours « Paul, dans l’ordre d’écriture » suit ses lettres." },
  { id: "h-barnabas", groupe: "histoires-nt", titre: "Barnabas", pour: "Le fils d’exhortation",
    etapes: ["Actes 4", "Actes 9", "Actes 11", "Actes 15", "2 Timothée 4"],
    lecons: ["Vendre son champ et tout remettre aux apôtres", "Prendre Saul sous son aile quand tous s’en méfient", "À Antioche, il voit la grâce de Dieu et se réjouit", "Donner une seconde chance à Marc", "Marc, devenu « utile pour le ministère »"],
    qui: "Vous voulez devenir quelqu’un qui encourage et relève les autres.",
    mot: "Son vrai nom est Joseph, mais les apôtres l’appellent Barnabas, « fils d’exhortation ». Il donne ses biens, ouvre la porte à Saul quand tout le monde a peur de lui, se réjouit de la grâce à Antioche et donne une seconde chance à Marc. Sans Barnabas, peut-être pas d’apôtre Paul, ni d’Évangile de Marc." },
  { id: "h-lydie", groupe: "histoires-nt", titre: "Lydie", pour: "Un cœur que le Seigneur ouvre",
    etapes: ["Actes 16", "Philippiens 1", "Philippiens 4"],
    lecons: ["Au bord de la rivière, le Seigneur lui ouvre le cœur ; elle ouvre sa maison", "Les chrétiens de Philippes, partenaires de l’Évangile", "Une Église généreuse qui soutient Paul"],
    qui: "Vous voulez mettre votre maison et vos moyens au service de Dieu.",
    mot: "Lydie est marchande de pourpre, une femme d’affaires qui craint Dieu. Un jour de sabbat, au bord de la rivière, elle écoute Paul, et le Seigneur lui ouvre le cœur. Elle est baptisée avec sa maison et insiste pour accueillir les missionnaires. L’Église de Philippes est née chez elle, et elle restera l’une des plus généreuses." },
  { id: "h-priscille-aquilas", groupe: "histoires-nt", titre: "Priscille et Aquilas", pour: "Un couple au service de Dieu",
    etapes: ["Actes 18", "Romains 16", "1 Corinthiens 16", "2 Timothée 4"],
    lecons: ["Faiseurs de tentes avec Paul, ils instruisent Apollos avec délicatesse", "Ils ont risqué leur vie pour Paul", "L’Église se réunit dans leur maison", "Fidèles jusqu’au bout"],
    qui: "Vous êtes en couple et vous voulez servir Dieu ensemble.",
    mot: "Aquilas et Priscille sont des artisans, chassés de Rome. Ils travaillent avec Paul, l’accueillent, voyagent avec lui. Quand le brillant Apollos prêche avec des lacunes, ils le prennent à part pour lui exposer plus exactement la voie de Dieu. Leur maison devient une Église. Un couple ordinaire, uni dans l’appel." },
  { id: "h-timothee", groupe: "histoires-nt", titre: "Timothée", pour: "Une foi transmise",
    etapes: ["Actes 16", "Philippiens 2", "1 Timothée 4", "2 Timothée 1", "2 Timothée 3"],
    lecons: ["Un jeune disciple choisi par Paul", "Un serviteur qui s’intéresse sincèrement aux autres", "« Que personne ne méprise ta jeunesse »", "La foi sincère de sa grand-mère et de sa mère", "Instruit dès l’enfance dans les saintes lettres"],
    qui: "Vous êtes jeune dans la foi, ou vous voulez transmettre la foi à la génération suivante.",
    mot: "Timothée a grandi avec la foi de sa grand-mère Loïs et de sa mère Eunice. Paul le prend avec lui, le forme et l’appelle son enfant bien-aimé. Timothée est timide, parfois malade, mais fidèle. Les deux lettres que Paul lui écrit sont un trésor pour tous ceux qui servent et pour tous ceux qui transmettent." },
  { id: "h-onesime", groupe: "histoires-nt", titre: "Onésime", pour: "De l’esclave en fuite au frère bien-aimé",
    etapes: ["Philémon", "Colossiens 4", "Galates 3"],
    lecons: ["Paul intercède pour un esclave en fuite devenu chrétien", "Onésime, « le fidèle et bien-aimé frère »", "En Christ, il n’y a plus ni esclave ni libre"],
    qui: "Vous avez une réconciliation à vivre, ou un passé à réparer.",
    mot: "Onésime a fui son maître Philémon, peut-être après un vol. À Rome, il rencontre Paul et devient chrétien. Paul le renvoie à Philémon avec une lettre pleine de tact : reçois-le comme moi-même, et ce qu’il te doit, porte-le à mon compte. Une image de l’Évangile : Christ paie notre dette et nous réconcilie." },
  { id: "h-jacques", groupe: "histoires-nt", titre: "Jacques, frère de Jésus", pour: "Du scepticisme au service",
    etapes: ["Marc 3", "Jean 7", "1 Corinthiens 15", "Actes 15", "Jacques 1", "Jacques 2"],
    lecons: ["La famille de Jésus pense qu’il a perdu le sens", "« Ses frères non plus ne croyaient pas en lui »", "Jésus ressuscité apparaît à Jacques", "Responsable de l’Église de Jérusalem au concile", "Mettre la Parole en pratique", "La foi sans les œuvres est morte"],
    qui: "Vous priez pour un proche qui ne croit pas encore, ou vous voulez une foi concrète.",
    mot: "Jacques a grandi dans la même maison que Jésus, et pourtant il ne croyait pas en lui. Puis Jésus ressuscité lui apparaît. Jacques devient un pilier de l’Église de Jérusalem et écrit une lettre très concrète : une foi vivante se voit dans les actes. Il y a de l’espoir pour nos familles." }
];

/** Un petit mot et « Pour qui », comme pour les parcours au quotidien. */
const MOTS: Record<string, { qui: string; mot: string }> = {
  'premiers-pas': {
    qui: "Vous découvrez Jésus, ou vous voulez repartir sur des bases solides.",
    mot: "On commence par Jean, l’Évangile écrit « afin que vous croyiez ». Puis 1 Jean pour l’assurance du salut, Marc pour voir Jésus à l’œuvre, et les Actes pour la naissance de l’Église. Les lettres, les Psaumes et les Proverbes nourrissent ensuite la vie de tous les jours. Pas besoin de tout comprendre : lisez, priez, et laissez-le vous parler."
  },
  'fil-rouge': {
    qui: "Vous connaissez des passages, mais vous voulez voir comment tout s’enchaîne.",
    mot: "De la Genèse à l’Apocalypse, un seul fil traverse la Bible : Dieu qui vient sauver son peuple. Création, chute, promesse à Abraham, sortie d’Égypte, royaume de David, prophètes, puis Jésus qui accomplit tout. En dix livres, on voit le dessin d’ensemble, et chaque histoire trouve sa place."
  },
  'bible-dans-lordre': {
    qui: "Vous voulez lire toute la Bible, au moins une fois, sans rien sauter.",
    mot: "Les 66 livres, de la Genèse à l’Apocalypse, dans l’ordre de nos Bibles. Certains passages sont arides : c’est normal, tenez bon. Un chapitre par jour suffit, et l’on découvre en chemin des trésors qu’on n’aurait jamais cherchés. C’est un marathon, pas un sprint."
  },
  'connaitre-jesus': {
    qui: "Vous voulez mieux connaître la personne de Jésus, pas seulement des idées sur lui.",
    mot: "Les quatre Évangiles le montrent sous quatre angles : le serviteur en action (Marc), le roi promis (Matthieu), le sauveur des perdus (Luc), le Fils éternel (Jean). Les Actes le montrent vivant par son Esprit, Hébreux en grand prêtre, l’Apocalypse dans sa gloire. Lisez lentement : c’est une rencontre."
  },
  'paul': {
    qui: "Vous voulez comprendre la doctrine chrétienne là où elle a été écrite.",
    mot: "Les lettres de Paul dans l’ordre où il les a écrites, de Galates aux dernières lettres à Timothée. On suit un homme réel : ses voyages, ses combats, ses larmes, sa prison. La grâce, la foi, l’Église, la vie dans l’Esprit : tout prend du relief quand on sait d’où il écrit et à qui."
  },
  'priere-sagesse': {
    qui: "Vous traversez une saison où vous avez besoin de prier vrai et de vivre sagement.",
    mot: "Les Psaumes apprennent à tout dire à Dieu, même la colère et la peine. Les Proverbes éclairent les choix de chaque jour. Job et l’Ecclésiaste osent les grandes questions, les Lamentations pleurent, le Cantique célèbre l’amour, et Jacques ramène la foi dans le concret."
  },
  'prophetes': {
    qui: "Vous voulez entendre la voix de Dieu qui appelle, avertit et console.",
    mot: "Les prophètes ne prédisent pas seulement l’avenir : ils rappellent un peuple infidèle à l’alliance. On y trouve le jugement, mais aussi les plus belles promesses : le Messie, la nouvelle alliance, le cœur nouveau. Lisez-les en gardant Jésus en vue, car beaucoup de leurs paroles parlent de lui."
  },
  'loi-alliance': {
    qui: "Vous vous demandez ce que l’Ancien Testament et la Loi ont à voir avec vous aujourd’hui.",
    mot: "Les cinq livres de Moïse posent les fondations : la création, l’alliance, la Loi, le sacrifice, la présence de Dieu au milieu de son peuple. Galates, Romains et Hébreux montrent ensuite comment tout cela s’accomplit en Christ. On ne lit plus le Lévitique de la même façon après Hébreux."
  },
  'foi-quotidien': {
    qui: "Vous voulez que votre foi se voie au travail, en famille, dans les petites choses.",
    mot: "Le Sermon sur la montagne pour le cœur de Jésus, Jacques pour une foi qui agit, 1 Pierre pour tenir quand c’est dur, Philippiens pour la joie. Puis des récits de vies ordinaires et fidèles : Ruth, Néhémie, Esther. La sainteté se vit aussi un mardi matin."
  },
  'esperance': {
    qui: "Vous voulez comprendre ce que la Bible dit du retour de Jésus, sans peur ni spéculation.",
    mot: "Daniel et Zacharie annoncent le règne de Dieu, Jésus en parle lui-même (Matthieu 24-25), Paul encourage les Thessaloniciens, Pierre et Jude avertissent, et l’Apocalypse lève le voile sur la fin. Le but n’est pas de deviner des dates, mais de vivre éveillé, avec espérance."
  },
  'couple': {
    qui: "Vous êtes en couple, fiancé ou marié, et vous voulez bâtir sur Dieu.",
    mot: "Le mariage commence dans la Genèse, avant la chute : c’est une idée de Dieu. On lit la fidélité (Proverbes), la tendresse (Cantique), l’engagement (Ruth), l’amour qui supporte tout (1 Corinthiens 13), puis l’appel d’Éphésiens 5 : s’aimer comme Christ aime l’Église. À lire à deux, si possible."
  },
  'famille': {
    qui: "Vous êtes parent, grand-parent, ou vous voulez transmettre la foi à la génération suivante.",
    mot: "« Tu les inculqueras à tes enfants » (Deutéronome 6) : la foi se transmet à la maison, dans la vie de tous les jours. Anne qui prie pour Samuel, Jésus enfant au temple, les conseils de Paul aux parents et aux enfants, la foi de Timothée reçue de sa mère et de sa grand-mère. Un parcours d’encouragement plus que de culpabilité."
  },
  'israel': {
    qui: "Vous voulez comprendre la place d’Israël dans le plan de Dieu et le lien avec l’Église.",
    mot: "Dieu choisit Abraham et fait alliance avec Israël, puis promet une nouvelle alliance et un cœur nouveau. Paul, en Romains 9-11, montre que Dieu n’a pas rejeté son peuple et que les nations sont greffées sur l’olivier. Éphésiens 2 parle d’un seul peuple en Christ. Un sujet qui demande humilité et amour."
  },
  'amour': {
    qui: "Vous voulez apprendre à aimer comme Dieu aime, pas seulement en parler.",
    mot: "« Dieu est amour » (1 Jean 4). On le voit dans Jésus qui lave les pieds de ses disciples, dans le Samaritain qui s’arrête, dans 1 Corinthiens 13 qui décrit l’amour qui dure. Osée termine le parcours : l’amour fidèle de Dieu pour un peuple qui ne le méritait pas. C’est de là que tout part."
  },
  'pardon': {
    qui: "Vous portez une blessure, une rancune, ou un poids que vous n’arrivez pas à déposer.",
    mot: "Joseph pardonne à ses frères, David confesse son péché (Psaumes 32 et 51), le père court vers le fils prodigue. Jésus appelle à pardonner « soixante-dix fois sept fois », et Paul à pardonner comme Christ nous a pardonné. Le pardon n’efface pas le mal : il libère celui qui pardonne."
  },
  'combat': {
    qui: "Vous traversez une épreuve et vous sentez que le combat est aussi spirituel.",
    mot: "Job montre que l’adversaire existe, mais qu’il ne fait rien sans la permission de Dieu. Jésus résiste au diable avec la Parole (Luc 4), le Psaume 91 promet la protection, Éphésiens 6 donne l’armure. « Résistez au diable, et il fuira loin de vous » (Jacques 4) : la victoire est déjà acquise à la croix."
  },
  'esprit': {
    qui: "Vous voulez connaître le Saint-Esprit comme une personne, et vivre de sa présence.",
    mot: "Jésus promet un autre Consolateur (Jean 14-16), l’Esprit vient à la Pentecôte (Actes 2), il nous rend enfants de Dieu (Romains 8), donne des dons pour l’Église (1 Corinthiens 12-14) et produit son fruit en nous (Galates 5). Lisez en priant : « Viens, Saint-Esprit »."
  },
  'temoigner': {
    qui: "Vous voulez parler de Jésus autour de vous, simplement et sans forcer.",
    mot: "Jésus parle à une femme au puits, Philippe à un voyageur sur la route, Paul aux philosophes d’Athènes. Romains 10 rappelle que la foi vient de ce qu’on entend, et 1 Pierre 3 invite à rendre compte de l’espérance avec douceur. Même Jonas, le prophète qui fuyait, a été utilisé. Dieu peut vous utiliser aussi."
  },
  'travail-argent': {
    qui: "Vous voulez vivre votre foi au travail et avoir un rapport sain avec l’argent.",
    mot: "Joseph reste intègre chez Potiphar, les Proverbes louent le travail bien fait, l’Ecclésiaste avertit contre l’amour de l’argent, Néhémie bâtit et dirige avec droiture. Jésus appelle à chercher d’abord le royaume, et Paul à travailler « comme pour le Seigneur ». Le travail devient un lieu de culte."
  },
  'epreuve-confiance': {
    qui: "Vous traversez la peur, le deuil, la maladie ou l’incertitude, et vous avez besoin de tenir.",
    mot: "Des textes à lire lentement, peut-être à voix haute : « L’Éternel est mon berger », « Dieu est pour nous un refuge », « Ne crains rien, car je suis avec toi ». Habacuc apprend à se réjouir quand tout manque, Paul trouve la force dans la faiblesse, Jésus dit de ne pas s’inquiéter du lendemain. Vous n’êtes pas seul."
  },
};
for (const p of PARCOURS) Object.assign(p, MOTS[p.id] ?? {});

export const parcoursById = (id: string) => PARCOURS.find(p => p.id === id);

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();
const NOMS = BOOKS.map(([, nom], i) => ({ id: i + 1, n: norm(nom), nom }))
  .concat([{ id: 19, n: 'psaume', nom: 'Psaumes' }, { id: 22, n: 'cantique', nom: 'Cantique des cantiques' }])
  .sort((a, b) => b.n.length - a.n.length);

export type Etape = { label: string; book: number; chapter: number | null; href: string };

/** « Matthieu 5-7 » -> { book: 40, chapter: 5, href: '/lire?ref=Matthieu 5' } */
export function resoudreEtape(label: string): Etape | null {
  const n = norm(label);
  const hit = NOMS.find(b => n === b.n || n.startsWith(b.n + ' '));
  if (!hit) return null;
  const rest = n.slice(hit.n.length);
  const m = rest.match(/\d+/);
  const chapter = m ? +m[0] : null;
  const nom = BOOKS[hit.id - 1][1];
  return { label, book: hit.id, chapter, href: `/lire?ref=${encodeURIComponent(`${nom} ${chapter ?? 1}`)}` };
}

/**
 * Chapitres couverts par une étape : « Matthieu 5-7 » -> [5,6,7], « 2 Corinthiens 1 et 4 » -> [1,4],
 * « Jean » -> tous les chapitres. Liste vide si l'étape est une sélection (« Psaumes choisis »).
 */
export function chapitresEtape(label: string): { book: number; chapters: number[] } | null {
  const n = norm(label);
  const hit = NOMS.find(b => n === b.n || n.startsWith(b.n + ' '));
  if (!hit) return null;
  const total = BOOKS[hit.id - 1][2];
  const rest = n.slice(hit.n.length).replace(/[:.]\d+(?:\s*[-–]\s*\d+)?/g, '');
  if (/choisi/.test(rest)) return { book: hit.id, chapters: [] };
  const out = new Set<number>();
  for (const m of rest.matchAll(/(\d+)(?:\s*(?:-|–|a)\s*(\d+))?/g)) {
    const a = +m[1], b = m[2] ? +m[2] : a;
    for (let c = a; c <= Math.min(b, total); c++) if (c >= 1) out.add(c);
  }
  const chapters = out.size ? [...out].sort((x, y) => x - y) : Array.from({ length: total }, (_, i) => i + 1);
  return { book: hit.id, chapters };
}

/** Chapitre à lire un jour donné d'une étape de plan quotidien (répartition régulière). */
export function chapitreDuJour(step: { book: number; label: string; chapters: number; key_passages?: string[] }, jour: number): { book: number; chapter: number } {
  let info = chapitresEtape(step.label);
  let liste = info?.chapters ?? [];
  if (!info || liste.length === 0) {
    const kp = (step.key_passages ?? []).map(k => resoudreEtape(k.split(',')[0])).filter((e): e is Etape => !!e);
    if (kp.length) {
      const e = kp[Math.min(kp.length - 1, Math.floor((jour - 1) * kp.length / Math.max(1, step.chapters)))];
      return { book: e.book, chapter: e.chapter ?? 1 };
    }
    return { book: step.book, chapter: 1 };
  }
  const idx = Math.min(liste.length - 1, Math.floor((jour - 1) * liste.length / Math.max(1, step.chapters)));
  return { book: info.book, chapter: liste[idx] };
}

/** Section du plan d'un livre où se trouve un chapitre (« 5-8 : la vie nouvelle… »). */
export function sectionDuChapitre(pl: string[], c: number): string | null {
  let found: string | null = null;
  for (const it of pl) {
    let a: number, b: number, m: RegExpMatchArray | null;
    if ((m = it.match(/^(\d+):\d+\s*-\s*(\d+):\d+/))) { a = +m[1]; b = +m[2]; }
    else if ((m = it.match(/^(\d+):\d+\s*-\s*\d+/))) { a = b = +m[1]; }
    else if ((m = it.match(/^(\d+)\s*-\s*(\d+)/))) { a = +m[1]; b = +m[2]; }
    else if ((m = it.match(/^(\d+)/))) { a = b = +m[1]; }
    else continue;
    if (c >= a && c <= b) found = it;
  }
  return found;
}
