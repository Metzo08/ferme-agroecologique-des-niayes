import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import SEO from '../components/SEO';
import { Home as HomeIcon, Search } from 'lucide-react';

const NotFound = () => {
  useEffect(() => { window.scrollTo(0, 0); }, []);

  return (
    <div className="section container text-center" style={{ minHeight: '65vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
      <SEO title="Page introuvable" description="La page demandée n'existe pas ou a été déplacée." noIndex />
      <div style={{
        fontSize: 'clamp(5rem, 16vw, 9rem)', fontWeight: 800, lineHeight: 1,
        background: 'linear-gradient(135deg, var(--primary), #2E7D32)',
        WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
      }}>
        404
      </div>
      <h1 style={{ margin: '12px 0 8px', color: 'var(--text-charcoal)' }}>Page introuvable</h1>
      <p style={{ color: 'var(--text-muted)', maxWidth: '480px', marginBottom: '32px', lineHeight: 1.7 }}>
        La page que vous cherchez n'existe pas ou a été déplacée. Explorez nos fermes,
        notre pépinière ou notre boutique depuis les liens ci-dessous.
      </p>
      <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap', justifyContent: 'center' }}>
        <Link to="/" className="btn btn-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '12px 26px', borderRadius: '999px' }}>
          <HomeIcon size={18} /> Retour à l'accueil
        </Link>
        <Link to="/nursery" className="btn" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '12px 26px', borderRadius: '999px', border: '1.5px solid var(--primary)', color: 'var(--primary)' }}>
          <Search size={18} /> Voir la pépinière
        </Link>
      </div>
    </div>
  );
};

export default NotFound;
