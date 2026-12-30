import { describe, it, expect } from 'vitest';
import {
  cleanText, cleanPhone, cleanMoney, todayStr,
  formatDateOnly, PAYMENT_STATUSES, DEVIS_STATUSES,
  isEmail, isValidDateRange,
} from '../server/lib/validate.js';
import { normalizeProvider, verifyWebhookSignature, verifyWaveWebhookSignature, gatewayEnabled } from '../server/lib/payments.js';
import { COLUMN_WHITELISTS, CONTENT_KEYS, ADMIN_ROLES } from '../server/schema.js';

describe('validate.js', () => {
  it('cleanText tronque et nettoie les entrées', () => {
    expect(cleanText('  Bonjour  ', 5)).toBe('Bonjo');
    expect(cleanText(null)).toBe('');
    expect(cleanText(123)).toBe('123');
  });
  it('cleanPhone ne conserve que chiffres, + et séparateurs', () => {
    expect(cleanPhone('+221 77 123-45 67')).toBe('+221 77 123-45 67');
    expect(cleanPhone('77abc123def45')).toBe('7712345');
  });
  it('cleanMoney borne les montants à zéro ou plus', () => {
    expect(cleanMoney('1500')).toBe(1500);
    expect(cleanMoney(-50)).toBe(0);
    expect(cleanMoney('abc')).toBe(0);
  });
  it('todayStr produit une date ISO', () => {
    expect(todayStr()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
  it('formatDateOnly extrait la partie date', () => {
    expect(formatDateOnly('2026-06-12T00:00:00.000Z')).toBe('2026-06-12');
    expect(formatDateOnly('2026-06-12')).toBe('2026-06-12');
    expect(formatDateOnly(null)).toBe('');
  });
  it('isEmail valide les adresses', () => {
    expect(isEmail('contact@fermesdesniayes.com')).toBe(true);
    expect(isEmail('pas-un-email')).toBe(false);
  });
  it('isValidDateRange refuse les plages inversées', () => {
    expect(isValidDateRange('2026-06-10', '2026-06-12')).toBe(true);
    expect(isValidDateRange('2026-06-12', '2026-06-10')).toBe(false);
    expect(isValidDateRange('pas-une-date', '2026-06-12')).toBe(false);
  });
});

describe('statuts métier', () => {
  it('les statuts de paiement couvrent le cycle manuel', () => {
    expect(PAYMENT_STATUSES).toContain('En attente');
    expect(PAYMENT_STATUSES).toContain('Payé');
    expect(PAYMENT_STATUSES).toContain('Acompte');
  });
  it('les statuts devis couvrent le cycle de traitement', () => {
    expect(DEVIS_STATUSES).toContain('Nouveau');
    expect(DEVIS_STATUSES).toContain('Traité');
  });
});

describe('payments.js', () => {
  it('normalizeProvider reconnaît les opérateurs sénégalais', () => {
    expect(normalizeProvider('Orange Money')).toBe('Orange Money');
    expect(normalizeProvider('orange')).toBe('Orange Money');
    expect(normalizeProvider('wave')).toBe('Wave');
    expect(normalizeProvider('Free Money')).toBe('Free Money');
    expect(normalizeProvider('inconnu')).toBe('inconnu');
  });
  it('gatewayEnabled est faux sans clés configurées', () => {
    delete process.env.WAVE_API_KEY;
    delete process.env.PAYTECH_API_KEY;
    delete process.env.PAYTECH_SECRET_KEY;
    expect(gatewayEnabled()).toBe(false);
  });
  it('verifyWebhookSignature refuse sans secret configuré', () => {
    delete process.env.PAYTECH_WEBHOOK_SECRET;
    delete process.env.PAYTECH_SECRET_KEY;
    expect(verifyWebhookSignature({ ref: '1' }, 'abc')).toBe(false);
  });
  it('verifyWaveWebhookSignature refuse sans secret configuré', () => {
    delete process.env.WAVE_WEBHOOK_SECRET;
    expect(verifyWaveWebhookSignature('{}', 't=1,v1=abc')).toBe(false);
  });
});

describe('schema.js', () => {
  it('COLUMN_WHITELISTS protège chaque table modifiable', () => {
    for (const table of ['plantes', 'equipements', 'formations', 'camping_spots', 'denrees']) {
      expect(Array.isArray(COLUMN_WHITELISTS[table])).toBe(true);
      expect(COLUMN_WHITELISTS[table]).not.toContain('id');
      expect(COLUMN_WHITELISTS[table]).not.toContain('created_at');
    }
  });
  it('les clés CMS couvrent toutes les pages du site', () => {
    for (const key of ['home.hero', 'nursery.hero', 'shop.hero', 'marche.hero', 'footer.contacts', 'general.phones']) {
      expect(CONTENT_KEYS).toContain(key);
    }
  });
  it('les rôles admin sont ceux implémentés par le middleware', () => {
    expect(ADMIN_ROLES).toEqual(['super_admin', 'editeur', 'lecteur']);
  });
});
