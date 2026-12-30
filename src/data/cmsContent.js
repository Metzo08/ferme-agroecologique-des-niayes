// =============================================================
// Définition côté client des contenus éditoriaux (CMS) modifiables
// dans l'espace admin → onglet « Contenus du site ».
// ⚠️ Doit rester synchronisé avec CONTENT_KEYS (server/schema.js) :
// le serveur refuse toute clé absente de cette liste.
// =============================================================

export const CMS_CONTENT = [
  {
    cle: 'home.hero',
    label: 'Accueil — Bannière principale',
    type: 'hero',
    defaut: {
      badge: 'Agroécologie & écotourisme au Sénégal',
      title: "Cultivons l'avenir,\npréservons la nature.",
      subtitle: "Découvrez nos fermes agroécologiques d'excellence à Mboro et Ngaparou. Pépinière, formations pratiques et campings écoresponsables.",
      image: '/images/whatsapp_image_2026_05_27_at_19.12.49.webp',
    },
  },
  {
    cle: 'nursery.hero',
    label: 'Pépinière — Bannière',
    type: 'hero',
    defaut: {
      badge: 'Végétalisation & Biodiversité',
      title: 'Pépinière Agroécologique',
      subtitle: "Des plants acclimatés, robustes et élevés sans produits chimiques de synthèse. Prêts pour le reboisement, le maraîchage ou l'ornement de vos jardins.",
      image: 'https://images.unsplash.com/photo-1416879595882-3373a0480b5b?q=80&w=1400&auto=format&fit=crop',
    },
  },
  {
    cle: 'shop.hero',
    label: 'Boutique — Bannière',
    type: 'hero',
    defaut: { badge: 'Boutique & matériel', title: 'Matériel & intrants bio', subtitle: '', image: '' },
  },
  {
    cle: 'camping.hero',
    label: 'Camping — Bannière',
    type: 'hero',
    defaut: {
      badge: '🏕️ Séjours & nature',
      title: 'Séjours nature & campings',
      subtitle: "Plongez au cœur de l'agroécologie sénégalaise. Nos fermes vous accueillent dans des espaces de camping aménagés, respectueux de l'environnement, avec un niveau de sécurité optimal.",
      image: '/images/camping.webp',
    },
  },
  {
    cle: 'trainings.hero',
    label: 'Formations — Bannière',
    type: 'hero',
    defaut: {
      badge: 'Partage de savoirs',
      title: 'Formations Pratiques',
      subtitle: "Apprenez les techniques de l'agroécologie directement sur le terrain. Des formations conçues pour les débutants curieux comme pour les professionnels.",
      image: '/images/training.webp',
    },
  },
  {
    cle: 'services.hero',
    label: 'Services — Bannière',
    type: 'hero',
    defaut: {
      badge: '🔧 Aménagements & conseils',
      title: 'Services techniques',
      subtitle: "Au-delà de la production, nous accompagnons les particuliers, entreprises et collectivités dans la réalisation de leurs projets écologiques.",
      image: '/images/whatsapp_image_2026_05_27_at_19.12.44.webp',
    },
  },
  {
    cle: 'farms.hero',
    label: 'Nos fermes — Bannière',
    type: 'hero',
    defaut: { badge: 'Nos fermes', title: 'Deux fermes, une vision', subtitle: '', image: '' },
  },
  {
    cle: 'partenariat.hero',
    label: 'Partenariat — Bannière',
    type: 'hero',
    defaut: {
      badge: 'Rejoignez notre réseau',
      title: 'Partenariat & foncier',
      subtitle: "Rejoignez l'aventure des Fermes des Niayes en tant que collaborateur ou investissez dans l'avenir grâce à la vente de terrains agricoles à fort potentiel.",
      image: '/images/land.webp',
    },
  },
  {
    cle: 'pisciculture.hero',
    label: 'Pisciculture — Bannière',
    type: 'hero',
    defaut: { badge: 'Pisciculture', title: '', subtitle: '', image: '' },
  },
  {
    cle: 'apiculture.hero',
    label: 'Apiculture — Bannière',
    type: 'hero',
    defaut: { badge: 'Apiculture', title: '', subtitle: '', image: '' },
  },
  {
    cle: 'transformation.hero',
    label: 'Transformation — Bannière',
    type: 'hero',
    defaut: { badge: 'Transformation', title: '', subtitle: '', image: '' },
  },
  {
    cle: 'marche.hero',
    label: 'Marché (denrées alimentaires) — Bannière',
    type: 'hero',
    defaut: {
      badge: '🛒 Frais & local',
      title: 'Le Marché des Niayes',
      subtitle: "Légumes, viandes, poissons, fruits et produits de la récolte : toutes nos denrées alimentaires fraîches, cultivées et élevées en agroécologie à Mboro et Ngaparou.",
      image: '/images/garden.webp',
    },
  },
  {
    cle: 'home.missions',
    label: 'Accueil — Section missions',
    type: 'json',
    defaut: {},
  },
  {
    cle: 'home.stats',
    label: 'Accueil — Chiffres clés',
    type: 'json',
    defaut: {},
  },
  {
    cle: 'footer.contacts',
    label: 'Pied de page — Contacts',
    type: 'json',
    defaut: {},
  },
  {
    cle: 'general.phones',
    label: 'Général — Téléphones',
    type: 'json',
    defaut: {},
  },
  {
    cle: 'general.announcement',
    label: 'Général — Annonce (bandeau)',
    type: 'json',
    defaut: {},
  },
];

export const CMS_KEYS = CMS_CONTENT.map((c) => c.cle);
