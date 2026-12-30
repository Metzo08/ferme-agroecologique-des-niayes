// Résolution centralisée des URLs médias :
// - Compatibilité descendante : les anciens chemins PostgreSQL en .jpg/.jpeg/.png
//   pointent automatiquement vers la version .webp optimisée.
// - Support Cloudflare R2 : si VITE_MEDIA_CDN_URL est défini (ex. https://pub-xxx.r2.dev),
//   les médias /images/* sont servis directement depuis Cloudflare R2.

const CDN_BASE = (import.meta.env.VITE_MEDIA_CDN_URL || '').replace(/\/+$/, '');

export function mediaUrl(src, fallback = '/images/garden.webp') {
  const raw = String(src || '').trim();
  if (!raw) return CDN_BASE ? `${CDN_BASE}${fallback}` : fallback;
  if (/^(https?:|data:|blob:)/i.test(raw)) return raw;

  let normalized = raw.startsWith('/') ? raw : `/${raw}`;
  if (normalized.startsWith('/images/') && !normalized.endsWith('logo_faen.jpeg')) {
    normalized = normalized.replace(/\.(jpe?g|png)$/i, '.webp');
  }
  return CDN_BASE ? `${CDN_BASE}${normalized}` : normalized;
}
