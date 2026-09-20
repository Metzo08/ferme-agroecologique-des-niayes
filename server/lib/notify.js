// =============================================================
// Notifications internes (table `notifications`) + e-mail SMTP optionnel
// - Chaque commande / réservation / inscription / devis / partenariat génère
//   une notification consultable dans l'espace admin (cloche + compteur).
// - Si un SMTP est configuré, un e-mail est aussi envoyé (non bloquant).
// =============================================================
import nodemailer from 'nodemailer';
import pool from '../db.js';

let transporter = null;
if (process.env.SMTP_HOST && process.env.SMTP_USER) {
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD },
  });
}

// Crée une notification admin (jamais bloquante pour la requête appelante).
export async function notify({ type = 'info', titre, message, refId = null }) {
  try {
    await pool.query(
      `INSERT INTO "notifications" ("id", "type", "titre", "message", "ref_id", "lu")
       VALUES ($1, $2, $3, $4, $5, false)`,
      ['NOT_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8), type, titre, message, refId || null]
    );
  } catch (err) {
    console.error('notify:', err.message);
  }
}

// E-mail de notification (non bloquant, silencieux si SMTP non configuré).
export async function sendMail(subject, text) {
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER) return { sent: false, reason: 'smtp-not-configured' };
  try {
    await transporter.sendMail({
      from: process.env.SMTP_USER,
      to: process.env.NOTIFICATIONS_TO || process.env.SMTP_USER,
      subject,
      text: subject + '\n\n' + text,
    });
    return { sent: true };
  } catch (err) {
    console.error('sendMail:', err.message);
    return { sent: false, reason: err.message };
  }
}
