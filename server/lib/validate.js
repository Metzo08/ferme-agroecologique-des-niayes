// =============================================================
// Helpers de validation & formatage (fonctions pures, testées)
// =============================================================

export const cleanText = (v, max = 300) => String(v ?? '').trim().slice(0, max);

export const cleanPhone = (v) => String(v ?? '').replace(/[^\d+\s-]/g, '').trim().slice(0, 25);

export const cleanMoney = (v) => Math.max(0, Number(v) || 0);

export const todayStr = () => new Date().toISOString().split('T')[0];

// Les colonnes DATE PostgreSQL arrivent en "2026-06-12T00:00:00.000Z" : on
// n'affiche que la partie date.
export const formatDateOnly = (value) => {
  if (!value) return '';
  const str = String(value);
  return str.length >= 10 ? str.slice(0, 10) : str;
};

// Statuts de paiement autorisés, par type de document.
export const PAYMENT_STATUSES = ['En attente', 'Acompte', 'Payé', 'Partiel', 'Annulé'];
export const DEVIS_STATUSES = ['Nouveau', 'En cours', 'Traité', 'Refusé'];

export const isEmail = (v) => typeof v === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

export const isValidDateRange = (debut, fin) =>
  /^\d{4}-\d{2}-\d{2}$/.test(debut) && /^\d{4}-\d{2}-\d{2}$/.test(fin) && fin > debut;
