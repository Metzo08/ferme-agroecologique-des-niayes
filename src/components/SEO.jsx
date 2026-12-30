import React from 'react';
import { Helmet } from 'react-helmet-async';
import { useLocation } from 'react-router-dom';

const SITE_URL = 'https://fermesdesniayes.com';
const SITE_NAME = 'Ferme Agroécologique des Niayes';
const DEFAULT_IMAGE = `${SITE_URL}/images/ferme_1.webp`;

const toAbsoluteUrl = (pathOrUrl) => {
  if (!pathOrUrl) return DEFAULT_IMAGE;
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  return `${SITE_URL}${pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`}`;
};

const ROUTE_LABELS = {
  '/farms': 'Nos Fermes',
  '/nursery': 'Pépinière Bio',
  '/shop': 'Boutique Agricole',
  '/marche': 'Le Marché',
  '/camping': 'Séjours & Camping',
  '/trainings': 'Formations Pratiques',
  '/services': 'Aménagements & Services',
  '/pisciculture': 'Pisciculture & Aquaponie',
  '/apiculture': 'Apiculture & Miel Bio',
  '/transformation': 'Transformation Bio',
  '/partenariat': 'Partenariat & Foncier',
  '/mentions-legales': 'Mentions légales',
  '/cgv': 'Conditions générales de vente',
};

const SEO = ({
  title,
  description,
  keywords,
  image,
  type = 'website',
  noIndex = false,
  canonicalPath,
  breadcrumbs,
  structuredData,
}) => {
  const { pathname } = useLocation();
  const normalizedPath = canonicalPath ?? (pathname === '/' ? '/' : pathname.replace(/\/+$/, ''));
  const canonicalUrl = `${SITE_URL}${normalizedPath}`;
  const fullTitle = title && title !== 'Accueil'
    ? `${title} | ${SITE_NAME}`
    : `${SITE_NAME} | Pépinière Bio, Formations & Éco-Camping au Sénégal`;
  const ogImage = toAbsoluteUrl(image);

  // Fil d'Ariane automatique Schema.org pour toutes les sous-pages publiques
  const autoBreadcrumbs = !noIndex && normalizedPath !== '/'
    ? (breadcrumbs || [
        { name: 'Accueil', url: `${SITE_URL}/` },
        { name: ROUTE_LABELS[normalizedPath] || title || 'Page', url: canonicalUrl },
      ])
    : null;

  const breadcrumbSchema = autoBreadcrumbs
    ? {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: autoBreadcrumbs.map((crumb, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: crumb.name,
          item: crumb.url.startsWith('http') ? crumb.url : `${SITE_URL}${crumb.url}`,
        })),
      }
    : null;

  const extraSchemas = Array.isArray(structuredData)
    ? structuredData.filter(Boolean)
    : structuredData
      ? [structuredData]
      : [];

  return (
    <Helmet>
      <html lang="fr" />
      <title>{fullTitle}</title>
      {description && <meta name="description" content={description} />}
      {keywords && <meta name="keywords" content={keywords} />}
      <meta
        name="robots"
        content={noIndex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'}
      />

      {!noIndex && <link rel="canonical" href={canonicalUrl} />}
      {!noIndex && <link rel="alternate" hrefLang="fr-SN" href={canonicalUrl} />}
      {!noIndex && <link rel="alternate" hrefLang="fr" href={canonicalUrl} />}
      {!noIndex && <link rel="alternate" hrefLang="x-default" href={canonicalUrl} />}

      {/* Open Graph / Facebook / LinkedIn / WhatsApp */}
      <meta property="og:type" content={type} />
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:locale" content="fr_SN" />
      <meta property="og:url" content={canonicalUrl} />
      <meta property="og:title" content={fullTitle} />
      {description && <meta property="og:description" content={description} />}
      <meta property="og:image" content={ogImage} />
      <meta property="og:image:alt" content={fullTitle} />

      {/* Twitter / X */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:url" content={canonicalUrl} />
      <meta name="twitter:title" content={fullTitle} />
      {description && <meta name="twitter:description" content={description} />}
      <meta name="twitter:image" content={ogImage} />

      {breadcrumbSchema && (
        <script type="application/ld+json">{JSON.stringify(breadcrumbSchema)}</script>
      )}
      {extraSchemas.map((schema, i) => (
        <script key={i} type="application/ld+json">{JSON.stringify(schema)}</script>
      ))}
    </Helmet>
  );
};

export default SEO;
