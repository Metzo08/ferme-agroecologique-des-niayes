// =============================================================
// Paiements en ligne — Ferme Agroécologique des Niayes
// Ordre de priorité automatique :
// 1. Wave Business Checkout API direct (si WAVE_API_KEY est configuré)
// 2. PayTech Sénégal (si PAYTECH_API_KEY + PAYTECH_SECRET_KEY sont configurés)
// 3. Mode « manuel » (demande Mobile Money confirmée par la ferme)
// =============================================================

import crypto from 'node:crypto';

const PAYTECH_BASES = {
  production: 'https://paytech.sn/api/payment/request-payment',
  test: 'https://paytech.sn/api/payment/request-payment',
};

const WAVE_CHECKOUT_URL = 'https://api.wave.com/v1/checkout/sessions';

export const waveEnabled = () => Boolean(process.env.WAVE_API_KEY);

export const paytechEnabled = () =>
  Boolean(process.env.PAYTECH_API_KEY && process.env.PAYTECH_SECRET_KEY);

export const gatewayEnabled = () => waveEnabled() || paytechEnabled();

export function normalizeProvider(raw) {
  const p = String(raw || '').toLowerCase();
  if (p.includes('wave')) return 'Wave';
  if (p.includes('orange')) return 'Orange Money';
  if (p.includes('free')) return 'Free Money';
  return raw || 'Mobile Money';
}

/**
 * Crée une demande de paiement (Wave Business direct, PayTech ou manuel).
 * @returns {Promise<{mode:'gateway'|'manuel', paymentUrl?:string, token?:string, provider:string, reference:string}>}
 */
export async function createPaymentRequest({ amount, reference, provider, description, customerPhone, baseUrl }) {
  const montant = Math.max(100, Math.round(Number(amount) || 0));
  const moyen = normalizeProvider(provider);
  const host = (process.env.PUBLIC_BASE_URL || baseUrl || 'https://fermesdesniayes.com').replace(/\/+$/, '');

  // 1) Wave Business Checkout direct (si Wave sélectionné ou seule passerelle active)
  if (waveEnabled() && (moyen === 'Wave' || !paytechEnabled())) {
    const res = await fetch(WAVE_CHECKOUT_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.WAVE_API_KEY}`,
      },
      body: JSON.stringify({
        amount: String(montant),
        currency: 'XOF',
        client_reference: reference,
        success_url: `${host}/mon-compte?paiement=ok&ref=${encodeURIComponent(reference)}`,
        error_url: `${host}/mon-compte?paiement=annule&ref=${encodeURIComponent(reference)}`,
      }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok || !body?.wave_launch_url) {
      throw new Error(body?.message || `Wave Business indisponible (${res.status}).`);
    }
    return {
      mode: 'gateway',
      gateway: 'wave',
      paymentUrl: body.wave_launch_url,
      token: body.id || reference,
      provider: 'Wave',
      reference,
    };
  }

  // 2) PayTech Sénégal (Wave, Orange Money, Free Money, Cartes)
  if (paytechEnabled()) {
    const res = await fetch(PAYTECH_BASES[process.env.PAYTECH_ENV] || PAYTECH_BASES.test, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        API_KEY: process.env.PAYTECH_API_KEY,
        API_SECRET: process.env.PAYTECH_SECRET_KEY,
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
    return {
      mode: 'gateway',
      gateway: 'paytech',
      paymentUrl: body.redirect_url,
      token: body.token,
      provider: moyen,
      reference,
    };
  }

  // 3) Mode manuel Mobile Money
  return { mode: 'manuel', provider: moyen, reference };
}

/**
 * Vérifie la signature du webhook PayTech (HMAC-SHA256).
 */
export function verifyWebhookSignature(payload = {}, receivedHmac = '') {
  const secret = process.env.PAYTECH_WEBHOOK_SECRET || process.env.PAYTECH_SECRET_KEY;
  if (!secret || !receivedHmac) return false;
  const sorted = Object.keys(payload)
    .filter((k) => k !== 'hmac')
    .sort()
    .map((k) => `${k}=${payload[k]}`)
    .join('&');
  const expected = crypto.createHmac('sha256', secret).update(sorted).digest('hex');
  return expected === String(receivedHmac);
}

/**
 * Vérifie la signature du webhook Wave Business (`Wave-Signature: t=...,v1=...`).
 */
export function verifyWaveWebhookSignature(rawBody = '', signatureHeader = '') {
  const secret = process.env.WAVE_WEBHOOK_SECRET;
  if (!secret || !signatureHeader) return false;
  const parts = Object.fromEntries(
    String(signatureHeader)
      .split(',')
      .map((kv) => kv.trim().split('='))
      .filter((pair) => pair.length === 2)
  );
  if (!parts.t || !parts.v1) return false;
  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${parts.t}${rawBody}`)
    .digest('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(parts.v1));
  } catch {
    return false;
  }
}
