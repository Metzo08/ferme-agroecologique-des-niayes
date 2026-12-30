import React, { useState } from 'react';
import { X, Smartphone, AlertCircle, Clock } from 'lucide-react';

// Panneau de demande de paiement mobile money.
// ⚠️ Aucun paiement réel n'est traité ici : la commande est enregistrée avec le
// statut « En attente » et confirmée par la ferme après réception effective du
// paiement (transfert Wave / Orange Money vers le numéro marchand).
// `onConfirm` est le callback officiel ; `onSuccess` reste accepté comme alias
// pour ne jamais faire planter le tunnel de réservation/inscription.
const PaymentSimulator = ({ amount, isOpen, onClose, onConfirm, onSuccess }) => {
  const [step, setStep] = useState(1); // 1: opérateur, 2: téléphone
  const [provider, setProvider] = useState(null);
  const [phone, setPhone] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const cleanPhone = (val) => {
    let cleaned = val.replace(/\D/g, '');
    if (cleaned.startsWith('221') && cleaned.length >= 12) cleaned = cleaned.slice(3);
    return cleaned;
  };

  const handleProviderSelect = (selected) => {
    setProvider(selected);
    setStep(2);
  };

  const handlePhoneSubmit = (e) => {
    e.preventDefault();
    if (cleanPhone(phone).length !== 9) {
      setError('Veuillez entrer un numéro valide à 9 chiffres (ex: 77 123 45 67)');
      return;
    }
    setError('');
    const confirmAction = onConfirm || onSuccess;
    if (typeof confirmAction !== 'function') {
      setError('Action indisponible. Rechargez la page puis réessayez.');
      return;
    }
    setIsLoading(true);
    // Transfert du numéro au marchand pour l'envoi de la demande USSD réelle.
    setTimeout(() => {
      setIsLoading(false);
      confirmAction({ provider, phone: cleanPhone(phone) });
    }, 800);
  };

  const resetAndClose = () => {
    setStep(1);
    setProvider(null);
    setPhone('');
    setError('');
    onClose();
  };

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, width: '100%', height: '100%',
      backgroundColor: 'rgba(0,0,0,0.6)', zIndex: 9999,
      display: 'flex', alignItems: 'center', justifyContent: 'center', backdropFilter: 'blur(4px)'
    }}>
      <div className="card animate-slide" style={{ width: '100%', maxWidth: '400px', position: 'relative', margin: '20px' }}>

        <button
          onClick={resetAndClose}
          style={{ position: 'absolute', top: '16px', right: '16px', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
          aria-label="Fermer"
        >
          <X size={24} />
        </button>

        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <h3 style={{ margin: 0 }}>Paiement Mobile Money</h3>
          <p style={{ fontWeight: 'bold', fontSize: '1.2rem', color: 'var(--text-charcoal)', marginTop: '8px' }}>
            {amount.toLocaleString('fr-FR')} FCFA
          </p>
        </div>

        {error && (
          <div style={{ backgroundColor: '#FDECEA', color: '#D32F2F', padding: '12px', borderRadius: 'var(--radius-sm)', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.9rem' }}>
            <AlertCircle size={18} />
            {error}
          </div>
        )}

        {step === 1 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <p style={{ fontSize: '0.9rem', marginBottom: '8px' }}>Choisissez votre opérateur :</p>
            {[
              { id: 'Wave', color: '#14C8F4', label: 'Wave' },
              { id: 'Orange', color: '#FF6600', label: 'Orange Money' },
              { id: 'Free', color: '#E3000F', label: 'Free Money' },
            ].map((op) => (
              <button key={op.id} onClick={() => handleProviderSelect(op.id)} style={{ display: 'flex', alignItems: 'center', gap: '16px', padding: '16px', borderRadius: 'var(--radius-md)', border: '2px solid var(--border-color)', backgroundColor: 'var(--white)', cursor: 'pointer', transition: '0.2s' }}>
                <div style={{ width: '40px', height: '40px', backgroundColor: op.color, borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 'bold', fontSize: '1.2rem' }}>{op.id[0]}</div>
                <span style={{ fontWeight: 600, fontSize: '1.1rem', color: 'var(--text-charcoal)' }}>{op.label}</span>
              </button>
            ))}
          </div>
        )}

        {step === 2 && (
          <form onSubmit={handlePhoneSubmit}>
            <div className="form-group">
              <label className="form-label">Numéro {provider} qui recevra la demande</label>
              <div style={{ display: 'flex', alignItems: 'center', position: 'relative' }}>
                <span style={{ position: 'absolute', left: '16px', color: 'var(--text-muted)', fontWeight: 'bold' }}>+221</span>
                <input
                  type="tel"
                  className="form-control"
                  style={{ paddingLeft: '64px' }}
                  placeholder="77 123 45 67"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  autoFocus
                />
              </div>
            </div>
            <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '16px' }} disabled={isLoading}>
              {isLoading ? 'Enregistrement…' : 'Confirmer ma commande'}
            </button>
            <button type="button" className="btn btn-link" style={{ width: '100%', marginTop: '12px', fontSize: '0.9rem' }} onClick={() => setStep(1)} disabled={isLoading}>
              Changer d'opérateur
            </button>
          </form>
        )}

        <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px', marginTop: '20px', marginBottom: 0, lineHeight: 1.5 }}>
          <Clock size={14} style={{ flexShrink: 0 }} />
          Votre commande est enregistrée « en attente ». Vous recevez une demande de paiement {provider} ; elle sera validée par la ferme après réception.
        </p>

        <div hidden><Smartphone size={1} /></div>
      </div>
    </div>
  );
};

export default PaymentSimulator;
