// =============================================================
// Paiements en ligne
// - Si PAYTECH_API_KEY est configuré : création d'un lien de paiement réel
//   (PayTech Sénégal — Wave, Orange Money, cartes) + webhook de confirmation.
// - Sinon : mode « manuel » (demande Mobile Money confirmée par la ferme),
//   identique au comportement historique du site.
// =============================================================

import crypto from 'node:crypto';

const PAYTECH_BASES = {
  production: 'https://paytech.sn/api/payment/request-payment',
  test: 'https://paytech.sn/api/payment/request-payment',
};

export const gatewayEnabled = () =>
  Boolean(process.env.PAYTECH_API_KEY && process.env.PAYTECH_SECRET_KEY);

export function normalizeProvider(raw) {
  const p = String(raw || '').toLowerCase();
  if (p.includes('wave')) return 'Wave';
  if (p.includes('orange')) return 'Orange Money';
  if (p.includes('free')) return 'Free Money';
  return raw || 'Mobile Money';
}

/**
 * Crée une demande de paiement.
 * @returns {Promise<{mode:'gateway'|'manuel', paymentUrl?:string, token?:string}>}
 */
export async function createPaymentRequest({ amount, reference, provider, description, customerPhone, baseUrl }) {
  const montant = Math.max(100, Math.round(Number(amount) || 0));
  const moyen = normalizeProvider(provider);

  if (!gatewayEnabled()) {
    return { mode: 'manuel', provider: moyen, reference };
  }

  const host = process.env.PUBLIC_BASE_URL || baseUrl || 'https://fermesdesniayes.com';
  const res = await fetch(PAYTECH_BASES[process.env.PAYTECH_ENV] || PAYTECH_BASES.test, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'API_KEY': process.env.PAYTECH_API_KEY,
      'API_SECRET': process.env.PAYTECH_SECRET_KEY,
    },
    body: JSON.stringify({
      item_name: description || 'Commande Ferme des Niayes',
      item_price: montant,
      currency: 'XOF',
      ref_command: reference,
      command_name: description || 'Commande',
      env: process.env.PAYTECH_ENV === 'production' ? 'production' : 'test',
      success_url: `${host}/mon-compte?paiement=ok&ref=${encodeURIComponent(reference)}`,
      cancel_url: `${host}/mon-compte?paiement=annule&ref=${encodeURIComponent(reference)}`,
      custom_field: JSON.stringify({ telephone: customerPhone || '' }),
    }),
  });

  const body = await res.json().catch(() => ({}));
  if (!res.ok || !body?.success) {
    throw new Error(body?.message || `Passerelle de paiement indisponible (${res.status}).`);
  }
  return { mode: 'gateway', paymentUrl: body.redirect_url, token: body.token, provider: moyen };
}

/**
 * Vérifie la signature du webhook PayTech (IPN).
 * PayTech envoie `API_KEY` + `API_SECRET` + `hmac` (HMAC-SHA256 des champs
 * triés). On compare via le secret webhook si configuré.
 */
export function verifyWebhookSignature(payload = {}, receivedHmac = '') {
  const secret = process.env.PAYTECH_WEBHOOK_SECRET || process.env.PAYTECH_SECRET_KEY;
  if (!secret) return false; // sans secret configuré, on refuse la confirmation
  if (!receivedHmac) return false;
  const sorted = Object.keys(payload)
    .filter((k) => k !== 'hmac')
    .sort()
    .map((k) => `${k}=${payload[k]}`)
    .join('&');
  const expected = crypto.createHmac('sha256', secret).update(sorted).digest('hex');
  return expected === String(receivedHmac);
}
