import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { MessageCircle, X } from 'lucide-react';

const FloatingWhatsApp = () => {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  if (pathname.startsWith('/admin')) return null;

  return (
    <div style={{ position: 'fixed', bottom: '20px', right: '20px', zIndex: 990, display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '10px' }}>
      {open && (
        <div
          className="card animate-slide"
          style={{ padding: '16px', width: '250px', borderRadius: '16px', boxShadow: '0 12px 32px rgba(0,0,0,0.18)', border: '1px solid var(--border-color)' }}
        >
          <p style={{ margin: '0 0 10px', fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-charcoal)' }}>
            Écrire sur WhatsApp
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <a
              href="https://wa.me/221779167297?text=Bonjour%20Ferme%20de%20Mboro%20(Khondio)%2C%20je%20souhaite%20un%20renseignement."
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setOpen(false)}
              style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '9px 12px', borderRadius: '10px', backgroundColor: '#E8F5E9', color: '#1B5E20', fontWeight: 600, fontSize: '0.84rem', textDecoration: 'none' }}
            >
              <span>Mboro (Khondio)</span>
              <span>77 916 72 97</span>
            </a>
            <a
              href="https://wa.me/221766565586?text=Bonjour%20Ferme%20de%20Ngaparou%2C%20je%20souhaite%20un%20renseignement."
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setOpen(false)}
              style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '9px 12px', borderRadius: '10px', backgroundColor: '#FFF3E0', color: '#E65100', fontWeight: 600, fontSize: '0.84rem', textDecoration: 'none' }}
            >
              <span>Ngaparou (Mbour)</span>
              <span>76 656 55 86</span>
            </a>
          </div>
        </div>
      )}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? 'Fermer le menu WhatsApp' : 'Nous contacter sur WhatsApp'}
        style={{
          width: '54px', height: '54px', borderRadius: '50%', border: 'none',
          backgroundColor: '#25D366', color: 'white', cursor: 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: '0 6px 20px rgba(37,211,102,0.45)',
          transition: 'transform 0.2s ease'
        }}
      >
        {open ? <X size={24} /> : <MessageCircle size={26} />}
      </button>
    </div>
  );
};

export default FloatingWhatsApp;
