import React, { useEffect, useState, useContext } from 'react';
import { Link } from 'react-router-dom';
import SEO from '../components/SEO';
import { AppContext } from '../context/AppContext';
import { Scale, ShieldCheck } from 'lucide-react';

const CONTENT = {
  mentions: {
    title: 'Mentions légales',
    intro: "Informations légales relatives à l'exploitation de la Ferme Agroécologique des Niayes et à l'utilisation de ce site.",
    sections: [
      { h: 'Éditeur du site', p: 'Ferme Agroécologique des Niayes (FAEN) — Domaines de Mboro (Khondio) et Ngaparou (Mbour), Sénégal. Propriétaire : Abdou Karim Mbengue. Contact : +221 77 916 72 97 (Mboro) / +221 76 656 55 86 (Ngaparou).' },
      { h: "Identification de l'entreprise", p: 'Ninéa : 004346583 — Registre de commerce : SN.MBR.2025.A.3642.' },
      { h: 'Hébergement', p: "Le site est hébergé sur une infrastructure cloud sécurisée (GitHub Pages pour la partie statique, et un serveur applicatif Node.js pour l'API et les données)." },
      { h: 'Propriété intellectuelle', p: "L'ensemble des contenus (textes, photographies, logo FAEN, catalogues) est la propriété exclusive de la Ferme Agroécologique des Niayes. Toute reproduction, même partielle, est interdite sans autorisation écrite." },
      { h: 'Données personnelles', p: "Les informations transmises via les formulaires (nom, téléphone, e-mail) sont utilisées uniquement pour le traitement des commandes, réservations, demandes de devis ou de partenariat. Elles ne sont jamais revendues ni transmises à des tiers. Vous pouvez demander leur suppression par simple e-mail." },
      { h: 'Cookies & stockage local', p: "Ce site utilise uniquement le stockage local du navigateur (panier, cache du catalogue) à des fins fonctionnelles. Aucun cookie publicitaire ni traceur tiers n'est déposé." },
    ],
  },
  cgv: {
    title: 'Conditions générales de vente',
    intro: 'Conditions applicables aux ventes de plants et produits, aux inscriptions aux formations et aux séjours au camping.',
    sections: [
      { h: '1. Commandes', p: "Toute commande passée sur la boutique est enregistrée avec le statut « En attente ». La commande n'est définitive qu'après réception effective du paiement Mobile Money (Wave, Orange Money, Free Money) et validation par la ferme." },
      { h: '2. Prix', p: 'Les prix sont indiqués en francs CFA (XOF), toutes taxes comprises. Les frais de transport éventuels sont affichés avant validation et recalculés côté serveur selon les stocks disponibles.' },
      { h: '3. Livraison & enlèvement', p: 'Les plants et produits sont livrés sur les sites de Mboro ou Ngaparou, ou livrés sur site moyennant les frais de transport indiqués. Les stocks sont vérifiés en temps réel : une commande peut être refusée si l\'article n\'est plus disponible.' },
      { h: '4. Formations', p: "L'inscription à une formation est confirmée après paiement (total ou acompte de 30 %). Le solde est exigé au plus tard le premier jour de la session. En cas d'annulation par le participant moins de 7 jours avant la session, l'acompte reste acquis à la ferme." },
      { h: '5. Camping', p: "La réservation bloque l'emplacement pour les dates choisies. Toute nuit entamée est due. Les heures d'arrivée et de départ sont indiquées sur le formulaire de réservation." },
      { h: '6. Végétaux vivants', p: "Les plants sont des organismes vivants : ils sont livrés en bon état sanitaire. La responsabilité de la ferme ne saurait être engagée en cas de mauvaises conditions de plantation, d'arrosage ou d'exposition après la remise." },
      { h: '7. Rétractation & litiges', p: "Pour toute demande d'annulation, de remboursement ou de réclamation, contactez la ferme par téléphone ou e-mail. À défaut d'accord amiable, les litiges relèvent des tribunaux compétents du Sénégal." },
    ],
  },
};

const Legal = ({ doc = 'mentions' }) => {
  const data = CONTENT[doc] || CONTENT.mentions;
  useEffect(() => { window.scrollTo(0, 0); }, []);

  return (
    <div className="section" style={{ backgroundColor: 'var(--bg-sand)', minHeight: '80vh', paddingTop: '60px', paddingBottom: '80px' }}>
      <SEO title={data.title} description={data.intro} />
      <div className="container" style={{ maxWidth: '860px' }}>
        <div className="card" style={{ border: 'none', padding: 'clamp(28px, 5vw, 56px)', boxShadow: '0 12px 36px rgba(0,0,0,0.06)', borderTop: '4px solid var(--primary)' }}>
          <span className="badge" style={{ backgroundColor: 'var(--primary-light)', color: 'var(--primary)', marginBottom: '16px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            {doc === 'cgv' ? <Scale size={14} /> : <ShieldCheck size={14} />} Document légal
          </span>
          <h1 style={{ color: 'var(--text-charcoal)', marginBottom: '12px', fontSize: 'clamp(1.8rem, 4vw, 2.4rem)' }}>{data.title}</h1>
          <p style={{ color: 'var(--text-muted)', lineHeight: 1.8, marginBottom: '36px' }}>{data.intro}</p>

          {data.sections.map((s, i) => (
            <div key={i} style={{ marginBottom: '28px' }}>
              <h2 style={{ fontSize: '1.15rem', color: 'var(--primary)', marginBottom: '10px' }}>{s.h}</h2>
              <p style={{ color: 'var(--text-muted)', lineHeight: 1.85, margin: 0 }}>{s.p}</p>
            </div>
          ))}

          <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '20px', marginTop: '36px', display: 'flex', gap: '20px', flexWrap: 'wrap', fontSize: '0.9rem' }}>
            <Link to="/mentions-legales" style={{ color: doc === 'mentions' ? 'var(--primary)' : 'var(--text-muted)', fontWeight: 600 }}>Mentions légales</Link>
            <Link to="/cgv" style={{ color: doc === 'cgv' ? 'var(--primary)' : 'var(--text-muted)', fontWeight: 600 }}>Conditions générales de vente</Link>
            <span style={{ color: 'var(--text-muted)' }}>© {new Date().getFullYear()} Ferme Agroécologique des Niayes</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Legal;

