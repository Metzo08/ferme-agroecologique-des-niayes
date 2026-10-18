// =============================================================
// Utilitaire de compression d'images côté client (canvas).
// - Redimensionne en conservant les proportions
// - Convertit en WebP (≈30 % plus léger que JPEG à qualité égale,
//   rendu visuellement identique), avec repli JPEG si le navigateur
//   ne supporte pas l'encodage WebP
// - Baisse progressivement la qualité jusqu'à respecter la taille cible
// Utilisé par l'espace admin pour toutes les photos téléversées
// (produits, formations, camping, denrées, contenus CMS).
// =============================================================

const loadImageFromFile = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new window.Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("Impossible de lire l'image."));
      img.src = event.target.result;
    };
    reader.onerror = () => reject(new Error("Fichier illisible."));
    reader.readAsDataURL(file);
  });

// Taille réelle approximative d'un Data URL (base64 → octets)
const dataUrlSize = (dataUrl) => {
  const comma = dataUrl.indexOf(',');
  const base64 = dataUrl.slice(comma + 1);
  const padding = (base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0);
  return Math.floor((base64.length * 3) / 4) - padding;
};

export const formatBytes = (bytes) => {
  if (!bytes) return '0 o';
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
};

/**
 * Compresse une image locale en Data URL légère.
 * @param {File} file fichier image sélectionné par l'admin
 * @param {object} options
 *   - maxWidth/maxHeight : dimensions maximales (défaut 1200 px, bon compromis rendu/poids)
 *   - maxKB              : taille cible en Ko (défaut 300 Ko)
 *   - minQuality        : qualité plancher (défaut 0.45)
 * @returns {Promise<{dataUrl: string, width: number, height: number, originalSize: number, compressedSize: number, format: string}>}
 */
export const compressImage = async (file, options = {}) => {
  const {
    maxWidth = 1200,
    maxHeight = 1200,
    maxKB = 300,
    minQuality = 0.45,
  } = options;

  const img = await loadImageFromFile(file);

  // Redimensionnement en conservant les proportions
  let { width, height } = img;
  if (width > maxWidth || height > maxHeight) {
    const ratio = Math.min(maxWidth / width, maxHeight / height);
    width = Math.round(width * ratio);
    height = Math.round(height * ratio);
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  // Fond blanc optionnel : évite les coins noirs sur les PNG transparents convertis
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, width, height);

  // Détection du support WebP par le navigateur
  const webpSupported = canvas.toDataURL('image/webp').startsWith('data:image/webp');
  const format = webpSupported ? 'image/webp' : 'image/jpeg';
  const maxBytes = maxKB * 1024;

  // Qualité dégressive jusqu'à atteindre la taille cible
  let quality = 0.82;
  let dataUrl = canvas.toDataURL(format, quality);
  while (dataUrlSize(dataUrl) > maxBytes && quality > minQuality) {
    quality = Math.max(minQuality, quality - 0.12);
    dataUrl = canvas.toDataURL(format, quality);
  }

  return {
    dataUrl,
    width,
    height,
    originalSize: file.size,
    compressedSize: dataUrlSize(dataUrl),
    format: webpSupported ? 'WebP' : 'JPEG',
  };
};

export default compressImage;
