import fs from 'node:fs';
import path from 'node:path';

const SITE_URL = 'https://fermesdesniayes.com';
const SITE_NAME = 'Ferme Agroécologique des Niayes';
const DIST_DIR = path.resolve(process.cwd(), 'dist');
const BASE_HTML_PATH = path.join(DIST_DIR, 'index.html');

const ROUTES = [
  {
    route: '/farms',
    title: `Nos Fermes à Mboro & Ngaparou | ${SITE_NAME}`,
    description:
      'Visitez nos fermes agroécologiques à Mboro (Khondio, zone des Niayes) et Ngaparou (Petite-Côte). Agriculture durable, permaculture et biodiversité au Sénégal.',
    image: `${SITE_URL}/images/ferme_2.webp`,
  },
  {
    route: '/nursery',
    title: `Pépinière Bio au Sénégal | ${SITE_NAME}`,
    description:
      'Achetez nos plantes aromatiques, médicinales, fruitières greffées et ornementales bio cultivées à Mboro et Ngaparou (Moringa, Menthe poivrée, Manguiers Kent, Citronniers).',
    image: `${SITE_URL}/images/menthe_poivree.webp`,
  },
  {
    route: '/shop',
    title: `Boutique Agricole & Intrants Bio | ${SITE_NAME}`,
    description:
      'Compost organique des Niayes, biochar activé, ruches kényanes, kits d’irrigation goutte-à-goutte solaire, miel pur et cosmétiques bio au Sénégal.',
    image: `${SITE_URL}/images/compost.webp`,
  },
  {
    route: '/marche',
    title: `Le Marché des Niayes — Denrées alimentaires fraîches | ${SITE_NAME}`,
    description:
      'Achetez en ligne les denrées alimentaires fraîches des Fermes des Niayes : légumes bio, volailles plein air, tilapia frais de nos étangs, fruits de saison et miel pur du Sénégal.',
    image: `${SITE_URL}/images/garden.webp`,
  },
  {
    route: '/camping',
    title: `Séjours Nature & Éco-Camping au Sénégal | ${SITE_NAME}`,
    description:
      'Réservez votre séjour éco-touristique à Mboro (Niayes) et Ngaparou (Petite-Côte) : tentes sahariennes équipées, emplacements sous eucalyptus et éco-campements 100 % solaires.',
    image: `${SITE_URL}/images/camping_tente.webp`,
  },
  {
    route: '/trainings',
    title: `Formations Pratiques en Permaculture & Agroécologie | ${SITE_NAME}`,
    description:
      'Participez à nos formations pratiques certifiantes au Sénégal (Mboro & Ngaparou) : permaculture sahélienne, gestion de pépinière, greffage et irrigation solaire.',
    image: `${SITE_URL}/images/training.webp`,
  },
  {
    route: '/services',
    title: `Aménagements Paysagers & Services Agroécologiques | ${SITE_NAME}`,
    description:
      'Services d’aménagement d’espaces verts, paysagisme écologique, création de jardins nourriciers, irrigation goutte-à-goutte et agroforesterie au Sénégal.',
    image: `${SITE_URL}/images/construction.webp`,
  },
  {
    route: '/pisciculture',
    title: `Pisciculture & Aquaponie au Sénégal | ${SITE_NAME}`,
    description:
      'Découvrez nos systèmes intégrés de pisciculture (tilapia) et d’aquaponie aux Fermes des Niayes. Élevage de poissons et cultures bio en symbiose.',
    image: `${SITE_URL}/images/aquaponics.webp`,
  },
  {
    route: '/apiculture',
    title: `Apiculture & Miel Pur des Niayes | ${SITE_NAME}`,
    description:
      'Production de miel pur bio extrait à froid, ruches kényanes écologiques et pollinisation naturelle à Mboro et Ngaparou au Sénégal.',
    image: `${SITE_URL}/images/beehives.webp`,
  },
  {
    route: '/transformation',
    title: `Transformation Bio & Cosmétiques Naturels | ${SITE_NAME}`,
    description:
      'Produits transformés issus de nos fermes des Niayes : huile de baobab pure, savons au neem et moringa, jus naturels et cosmétiques artisanaux du Sénégal.',
    image: `${SITE_URL}/images/oil.webp`,
  },
  {
    route: '/partenariat',
    title: `Partenariat Agricole, RSE & Foncier au Sénégal | ${SITE_NAME}`,
    description:
      'Devenez partenaire de la Ferme Agroécologique des Niayes : collaborations B2B, programmes RSE, ONG, reboisement et projets agricoles durables au Sénégal.',
    image: `${SITE_URL}/images/land.webp`,
  },
  {
    route: '/mentions-legales',
    title: `Mentions légales | ${SITE_NAME}`,
    description: 'Mentions légales, identification NINEA/RCCM et politique de protection des données de la Ferme Agroécologique des Niayes.',
    image: `${SITE_URL}/images/ferme_1.webp`,
  },
  {
    route: '/cgv',
    title: `Conditions générales de vente | ${SITE_NAME}`,
    description: 'Conditions générales de vente, livraison au Sénégal et modalités de paiement Mobile Money de la Ferme Agroécologique des Niayes.',
    image: `${SITE_URL}/images/ferme_1.webp`,
  },
];

const escapeAttr = (str) =>
  String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

if (!fs.existsSync(BASE_HTML_PATH)) {
  console.error('[postbuild-seo] dist/index.html introuvable.');
  process.exit(1);
}

const baseHtml = fs.readFileSync(BASE_HTML_PATH, 'utf8');

for (const page of ROUTES) {
  const canonical = `${SITE_URL}${page.route}`;
  const titleEsc = escapeAttr(page.title);
  const descEsc = escapeAttr(page.description);
  const imgEsc = escapeAttr(page.image);

  let html = baseHtml
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${titleEsc}</title>`)
    .replace(
      /<meta name="description" content="[^"]*"\s*\/?>/,
      `<meta name="description" content="${descEsc}" />`
    )
    .replace(
      /<link rel="canonical" href="[^"]*"\s*\/?>/,
      `<link rel="canonical" href="${canonical}" />`
    )
    .replace(
      /<link rel="alternate" hreflang="fr-SN" href="[^"]*"\s*\/?>/,
      `<link rel="alternate" hreflang="fr-SN" href="${canonical}" />`
    )
    .replace(
      /<link rel="alternate" hreflang="fr" href="[^"]*"\s*\/?>/,
      `<link rel="alternate" hreflang="fr" href="${canonical}" />`
    )
    .replace(
      /<link rel="alternate" hreflang="x-default" href="[^"]*"\s*\/?>/,
      `<link rel="alternate" hreflang="x-default" href="${canonical}" />`
    )
    .replace(
      /<meta property="og:url" content="[^"]*"\s*\/?>/,
      `<meta property="og:url" content="${canonical}" />`
    )
    .replace(
      /<meta property="og:title" content="[^"]*"\s*\/?>/,
      `<meta property="og:title" content="${titleEsc}" />`
    )
    .replace(
      /<meta property="og:description" content="[^"]*"\s*\/?>/,
      `<meta property="og:description" content="${descEsc}" />`
    )
    .replace(
      /<meta property="og:image" content="[^"]*"\s*\/?>/,
      `<meta property="og:image" content="${imgEsc}" />`
    )
    .replace(
      /<meta name="twitter:url" content="[^"]*"\s*\/?>/,
      `<meta name="twitter:url" content="${canonical}" />`
    )
    .replace(
      /<meta name="twitter:title" content="[^"]*"\s*\/?>/,
      `<meta name="twitter:title" content="${titleEsc}" />`
    )
    .replace(
      /<meta name="twitter:description" content="[^"]*"\s*\/?>/,
      `<meta name="twitter:description" content="${descEsc}" />`
    )
    .replace(
      /<meta name="twitter:image" content="[^"]*"\s*\/?>/,
      `<meta name="twitter:image" content="${imgEsc}" />`
    );

  const outDir = path.join(DIST_DIR, page.route.replace(/^\//, ''));
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'index.html'), html, 'utf8');
}

console.log(`[postbuild-seo] ${ROUTES.length} routes SEO statiques générées dans dist/.`);
