// =============================================================
// Catalogue de démonstration (données initiales)
// Usage : npm run db:seed
//
// Idempotent : ON CONFLICT ("id") DO NOTHING → un article déjà
// présent n'est jamais écrasé. Relancer le script est sans risque.
// =============================================================

import pool from './db.js';

const PLANTS = [
  {
    id: 'p1', name: 'Menthe Poivrée du Sénégal', category: 'Aromatique & Médicinale',
    price: 1500, stock: 120, transportCost: 0, location: 'both', soil: 'Sableux riche en compost',
    water: 'fort', sun: 'mi-ombre', image: '/images/menthe_poivree.webp',
    description: 'Plante aromatique incontournable pour le thé traditionnel sénégalais (Ataya). Très facile à cultiver.',
    tips: 'Arroser abondamment matin et soir. Préfère un sol riche en compost.',
  },
  {
    id: 'p2', name: 'Moringa Oleifera (Nébédaye)', category: 'Aromatique & Médicinale',
    price: 3500, stock: 85, transportCost: 0, location: 'both', soil: 'Sableux drainé',
    water: 'faible', sun: 'plein-soleil', image: '/images/moringa.webp',
    description: "Arbre miracle de l'agroécologie sénégalaise. Toutes les parties (feuilles, graines) sont comestibles et nutritives.",
    tips: 'Supporte très bien la sécheresse. Arrosage modéré nécessaire uniquement au départ.',
  },
  {
    id: 'p3', name: 'Romarin Officinal', category: 'Aromatique & Médicinale',
    price: 2500, stock: 70, transportCost: 0, location: 'both', soil: 'Sableux caillouteux',
    water: 'faible', sun: 'plein-soleil', image: '/images/romarin.webp',
    description: 'Aromate méditerranéen adapté aux Niayes, idéal pour les haies basses et la cuisine.',
    tips: "Éviter les excès d'eau : le romarin craint l'humidité stagnante.",
  },
  {
    id: 'p4', name: 'Manguier Kent (Greffé)', category: 'Fruitier & Maraîcher',
    price: 8500, stock: 60, transportCost: 1500, location: 'mboro', soil: 'Sableux profond',
    water: 'moyen', sun: 'plein-soleil', image: '/images/manguier_kent.webp',
    description: "Manguier d'excellente qualité produisant de grosses mangues juteuses et sans fibres. Idéal pour les vergers des Niayes.",
    tips: "Le plant greffé produit dès sa 2ème ou 3ème année. Fertiliser au compost à chaque début d'hivernage.",
  },
  {
    id: 'p5', name: 'Citronnier Gallet (Greffé)', category: 'Fruitier & Maraîcher',
    price: 6500, stock: 40, transportCost: 1500, location: 'ngaparou', soil: 'Sableux riche',
    water: 'moyen', sun: 'plein-soleil', image: '/images/citronnier_gallet.webp',
    description: 'Agrume productif et parfumé, très demandé sur la Petite-Côte pour les jardins familiaux.',
    tips: 'Pailler le pied pour conserver la fraîcheur et protéger du sel marin.',
  },
  {
    id: 'p6', name: 'Aloe Vera', category: 'Aromatique & Médicinale',
    price: 2000, stock: 95, transportCost: 0, location: 'both', soil: 'Sableux très drainé',
    water: 'faible', sun: 'plein-soleil', image: '/images/aloe_vera.webp',
    description: 'Plante succulente aux multiples usages cosmétiques et médicinaux, très résistante à la sécheresse.',
    tips: 'Arroser modérément : laisser sécher le sol entre deux arrosages.',
  },
  {
    id: 'p7', name: 'Bougainvillier', category: 'Ornementale & Haie',
    price: 3000, stock: 55, transportCost: 1000, location: 'ngaparou', soil: 'Sableux ordinaire',
    water: 'moyen', sun: 'plein-soleil', image: '/images/bougainvillier.webp',
    description: 'Liane ornementale très florifère, parfaite pour habiller murets et pergolas.',
    tips: 'Tailler après floraison pour stimuler une nouvelle pousse.',
  },
  {
    id: 'p8', name: 'Flamboyant (Delonix regia)', category: 'Ornementale & Haie',
    price: 4500, stock: 35, transportCost: 1500, location: 'both', soil: 'Sableux profond',
    water: 'moyen', sun: 'plein-soleil', image: '/images/flamboyant.webp',
    description: "Arbre d'ombrage spectaculaire au feuillage léger et aux fleurs rouges éclatantes.",
    tips: 'Prévoir un espacement de 8 à 10 mètres entre deux sujets.',
  },
  {
    id: 'p9', name: 'Filao (Casuarina equisetifolia)', category: 'Forestier & Reboisement',
    price: 1200, stock: 400, transportCost: 0, location: 'ngaparou', soil: 'Sableux côtier',
    water: 'faible', sun: 'plein-soleil', image: '/images/filaos.webp',
    description: "Essence de référence pour la fixation des dunes et la lutte contre l'érosion côtière.",
    tips: "Planter en début d'hivernage pour un taux de reprise optimal.",
  },
  {
    id: 'p10', name: "Pois d'Angole (Cajanus cajan)", category: 'Fruitier & Maraîcher',
    price: 1000, stock: 200, transportCost: 0, location: 'mboro', soil: 'Sableux pauvre toléré',
    water: 'faible', sun: 'plein-soleil', image: '/images/pois_angole.webp',
    description: "Légumineuse fixatrice d'azote qui enrichit naturellement les sols sableux des Niayes.",
    tips: 'Excellent en association de culture : il enrichit le sol pour la saison suivante.',
  },
];

const EQUIPMENT = [
  {
    id: 'e1', name: "Kit d'irrigation goutte-à-goutte (100 m)", category: 'Matériel Agricole',
    price: 25000, stock: 30, transportCost: 2000, location: 'both', image: '/images/irrigation.webp',
    description: "Kit complet prêt à poser pour économiser jusqu'à 60 % d'eau sur vos planches maraîchères.",
    specs: 'Comprend 100 m de gaine, 30 goutteurs réglables, connecteurs et filtre de départ.',
  },
  {
    id: 'e2', name: 'Compost Organique des Niayes (Sac 25kg)', category: 'Fertilisants',
    price: 3500, stock: 500, transportCost: 1000, location: 'mboro', image: '/images/compost.webp',
    description: 'Compost organique de qualité supérieure fabriqué sur nos fermes de Mboro par compostage aérobie.',
    specs: 'Riche en azote, phosphore et potassium organique. 100% naturel sans additifs chimiques.',
  },
  {
    id: 'e3', name: 'Biochar Agricole (Sac 10kg)', category: 'Fertilisants',
    price: 5000, stock: 80, transportCost: 1000, location: 'mboro', image: '/images/biochar.webp',
    description: "Amendement carboné qui retient l'eau et les nutriments dans les sols sableux.",
    specs: 'Produit par pyrolyse de résidus végétaux. À incorporer à 5 % du volume de terre.',
  },
  {
    id: 'e4', name: 'Pulvérisateur à dos 16L', category: 'Matériel Agricole',
    price: 18000, stock: 25, transportCost: 2000, location: 'both', image: '/images/sprayer.webp',
    description: 'Pulvérisateur manuel confortable pour le traitement bio des cultures et des vergers.',
    specs: 'Cuve 16 L, lance télescopique, bretelles renforcées et joints résistants.',
  },
  {
    id: 'e5', name: 'Miel Pur des Niayes (500g)', category: 'Apiculture',
    price: 4500, stock: 45, transportCost: 0, location: 'mboro', image: '/images/honey.webp',
    description: "Miel pur et brut récolté dans nos ruches. Notes florales intenses d'eucalyptus et de baobab.",
    specs: 'Non pasteurisé, extrait à froid pour conserver toutes ses propriétés antibactériennes.',
  },
  {
    id: 'e6', name: 'Ruche Kenya + Colonie (démarrage)', category: 'Apiculture',
    price: 45000, stock: 10, transportCost: 3000, location: 'mboro', image: '/images/beehives.webp',
    description: "Ruche moderne à barrettes, idéale pour démarrer une activité apicole durable.",
    specs: "Bois traité local, toit métallique, avec accompagnement technique à l'installation.",
  },
  {
    id: 'e7', name: 'Savon Artisanal au Lait de Baobab', category: 'Transformation',
    price: 1500, stock: 150, transportCost: 0, location: 'both', image: '/images/soaps.webp',
    description: 'Savon saponifié à froid, doux et nourrissant, fabriqué à partir de nos matières premières locales.',
    specs: 'Sans parfum de synthèse ni huile de palme. Poids moyen 100 g.',
  },
  {
    id: 'e8', name: 'Huile Végétale Vierge (1L)', category: 'Transformation',
    price: 6000, stock: 60, transportCost: 0, location: 'ngaparou', image: '/images/oil.webp',
    description: 'Huile pressée à froid, sans raffinage, au goût authentique de nos terroirs.',
    specs: 'Première pression à froid, conditionnée en bouteille verre opaque.',
  },
];

const TRAININGS = [
  {
    id: 't1', title: 'Perma-Niayes : Initiation à la permaculture sahélienne',
    location: 'Mboro (Khondio)', duration: '3 jours (vendredi - dimanche)', date: '12 - 14 Juin 2026',
    price: 45000, availablePlaces: 12, image: '/images/training.webp',
    description: "Apprenez à concevoir un écosystème nourricier productif en zone sahélienne : gestion de l'eau, paillage, fertilité des sols sablonneux.",
  },
  {
    id: 't2', title: 'Pépinière agroécologique : multiplication & greffage',
    location: 'Mboro (Khondio)', duration: '2 jours (samedi - dimanche)', date: '18 - 19 Juillet 2026',
    price: 30000, availablePlaces: 15, image: '/images/aquaponics.webp',
    description: 'Maîtrisez la production de plants sains : substrats, semis, bouturage et techniques de greffage sur porte-greffes locaux.',
  },
  {
    id: 't3', title: 'Compostage & biochar pour régénérer les sols',
    location: 'Mboro (Khondio)', duration: '1 journée (9h - 17h)', date: '9 Août 2026',
    price: 20000, availablePlaces: 20, image: '/images/compost.webp',
    description: 'Transformez vos déchets agricoles en fertilité : recettes de compost aérobie et production de biochar à la ferme.',
  },
  {
    id: 't4', title: 'Écotourisme & accueil paysan sur la Petite-Côte',
    location: 'Ngaparou', duration: '2 jours (samedi - dimanche)', date: '26 - 27 Septembre 2026',
    price: 35000, availablePlaces: 10, image: '/images/camping.webp',
    description: "Montez un projet d'hébergement rural respectueux de l'environnement : aménagement, sécurité, énergie solaire et accueil des visiteurs.",
  },
];

const CAMPING_SPOTS = [
  {
    id: 'c1', name: 'Emplacement nu sous les eucalyptus', type: 'Nu', price: 7500, capacity: 4,
    location: 'Mboro', image: '/images/camping_nu.webp',
    description: 'Installez votre propre tente sur un sol sablonneux et herbeux, ombragé naturellement par nos eucalyptus géants.',
  },
  {
    id: 'c2', name: 'Tente saharienne 2 places', type: 'Tente équipée', price: 15000, capacity: 2,
    location: 'Mboro', image: '/images/camping_tente.webp',
    description: 'Tente traditionnelle équipée de matelas et de linge de lit, pour un séjour nature sans compromis sur le confort.',
  },
  {
    id: 'c3', name: 'Tente familiale 5 places', type: 'Tente équipée', price: 28000, capacity: 5,
    location: 'Mboro', image: '/images/camping_tente.webp',
    description: "Grande tente spacieuse pour les familles, installée dans une clairière ombragée à proximité des points d'eau.",
  },
  {
    id: 'c4', name: 'Bivouac bord de mer à Ngaparou', type: 'Nu', price: 9000, capacity: 4,
    location: 'Ngaparou', image: '/images/camping.webp',
    description: 'Emplacement privilégié sur la Petite-Côte, à quelques pas de la plage, avec gardiennage 24h/24.',
  },
];

const DENREES = [
  {
    id: 'd1', name: 'Tomates fraîches des Niayes', category: 'Légumes', unite: 'kg',
    price: 1200, stock: 80, transportCost: 500, location: 'both', image: '/images/garden.webp',
    date_recolte: '2026-10-18', dlc: '', featured: true,
    gallery: ['/images/garden.webp', '/images/ferme_1.webp'],
    description: 'Tomates cultivées en agroécologie sur nos parcelles de Mboro, récoltées à maturité le matin même. Sans pesticides de synthèse.',
  },
  {
    id: 'd2', name: 'Laitues croquantes bio', category: 'Légumes', unite: 'pièce',
    price: 500, stock: 120, transportCost: 0, location: 'mboro', image: '/images/garden.webp',
    date_recolte: '2026-10-18', dlc: '', featured: false,
    gallery: ['/images/garden.webp'],
    description: "Laitues pousse et croque récoltées à la commande, irriguées à l'eau de puits recyclée.",
  },
  {
    id: 'd3', name: 'Poulets fermiers élevés en plein air', category: 'Viandes', unite: 'kg',
    price: 4500, stock: 30, transportCost: 1000, location: 'ngaparou', image: '/images/ferme_2.webp',
    date_recolte: '2026-10-18', dlc: '', featured: true,
    gallery: ['/images/ferme_2.webp', '/images/ferme_3.webp'],
    description: 'Poulets élevés sans antibiotiques sur nos pâturages de Ngaparou, nourris aux céréales locales.',
  },
  {
    id: 'd4', name: 'Tilapia frais de nos étangs', category: 'Poissons', unite: 'kg',
    price: 3500, stock: 40, transportCost: 1000, location: 'mboro', image: '/images/fish.webp',
    date_recolte: '2026-10-18', dlc: '', featured: false,
    gallery: ['/images/fish.webp', '/images/aquaponics.webp'],
    description: 'Tilapias élevés dans nos bassins de pisciculture, pêchés à la demande pour une fraîcheur optimale.',
  },
  {
    id: 'd5', name: 'Mangues Kent de saison', category: 'Fruits', unite: 'kg',
    price: 1500, stock: 60, transportCost: 500, location: 'both', image: '/images/manguier_kent.webp',
    date_recolte: '2026-10-18', dlc: '', featured: false,
    gallery: ['/images/manguier_kent.webp'],
    description: 'Mangues juteuses et sans fibres de nos vergers greffés, cueillies en pleine maturité.',
  },
  {
    id: 'd6', name: 'Miel pur des Niayes (pot 500g)', category: 'Produits de la ruche', unite: 'pot',
    price: 4500, stock: 45, transportCost: 0, location: 'mboro', image: '/images/honey.webp',
    date_recolte: '', dlc: '', featured: false,
    gallery: ['/images/honey.webp', '/images/beehives.webp'],
    description: "Miel brut extrait à froid de nos ruches kényanes, notes florales d'eucalyptus et de baobab.",
  },
  {
    id: 'd7', name: 'Œufs fermiers élevés en plein air', category: 'Œufs & volailles', unite: 'pièce',
    price: 200, stock: 400, transportCost: 0, location: 'both', image: '/images/ferme_4.webp',
    date_recolte: '2026-10-18', dlc: '', featured: false,
    gallery: ['/images/ferme_4.webp'],
    description: 'Œufs frais de poules élevées en liberté, coquille non lavée pour conserver leur protection naturelle.',
  },
  {
    id: 'd8', name: 'Épinards amarante frais', category: 'Légumes', unite: 'botte',
    price: 300, stock: 90, transportCost: 0, location: 'mboro', image: '/images/garden.webp',
    date_recolte: '2026-10-18', dlc: '', featured: false,
    gallery: ['/images/garden.webp'],
    description: "Feuilles tendres d'amarante, un légume-feuille local riche en fer et en protéines.",
  },
];

async function seedTable(client, table, rows) {
  const cols = Object.keys(rows[0]);
  const setCols = cols.map((c) => `"${c}"`).join(', ');
  const placeholders = cols.map((_, i) => `$${i + 1}`).join(', ');
  let inserted = 0;
  for (const row of rows) {
    const values = cols.map((c) => row[c]);
    const { rowCount } = await client.query(
      `INSERT INTO "${table}" (${setCols}) VALUES (${placeholders}) ON CONFLICT ("id") DO NOTHING`,
      values
    );
    inserted += rowCount;
  }
  return inserted;
}

async function seed() {
  const client = await pool.connect();
  try {
    console.log('Connexion à PostgreSQL établie.');
    const report = {
      plantes: await seedTable(client, 'plantes', PLANTS),
      equipements: await seedTable(client, 'equipements', EQUIPMENT),
      formations: await seedTable(client, 'formations', TRAININGS),
      camping_spots: await seedTable(client, 'camping_spots', CAMPING_SPOTS),
      denrees: await seedTable(client, 'denrees', DENREES),
    };
    for (const [table, inserted] of Object.entries(report)) {
      console.log(`  ✓ ${table} : ${inserted} ligne(s) insérée(s) (les doublons sont conservés).`);
    }
    console.log('\n✅ Catalogue de démonstration prêt.');
  } catch (err) {
    console.error('❌ Erreur lors du seed :', err.message);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

seed();



