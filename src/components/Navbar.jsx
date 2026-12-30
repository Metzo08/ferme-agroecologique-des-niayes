import { useContext, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ShoppingCart, Menu, X, MapPin, User, Shield, Phone } from 'lucide-react';
import { AppContext } from '../context/AppContext';

const Navbar = () => {
  const { cart, activeFermeFilter, setActiveFermeFilter } = useContext(AppContext);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const location = useLocation();

  const toggleMenu = () => setIsMobileMenuOpen((prev) => !prev);
  const cartItemsCount = cart.reduce((acc, item) => acc + item.qty, 0);

  const navLinks = [
    { name: 'Accueil', path: '/' },
    { name: 'Nos fermes', path: '/farms' },
    { name: 'Pépinière', path: '/nursery' },
    { name: 'Boutique', path: '/shop' },
    { name: 'Marché', path: '/marche' },
    { name: 'Camping', path: '/camping' },
    { name: 'Services', path: '/services' },
    { name: 'Formations', path: '/trainings' },
    { name: 'Partenariat', path: '/partenariat' },
  ];

  const handleFilterChange = (e) => setActiveFermeFilter(e.target.value);

  return (
    <header style={{ position: 'sticky', top: 0, zIndex: 1000, width: '100%' }}>
      {/* ── Barre utilitaire supérieure (desktop uniquement) ── */}
      <div className="nav-topbar" style={{ backgroundColor: '#1B4332', color: 'rgba(255,255,255,0.92)', fontSize: '0.8rem' }}>
        <div className="container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', minHeight: '38px', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', backgroundColor: 'rgba(255,255,255,0.12)', padding: '3px 10px', borderRadius: '999px' }}>
              <MapPin size={13} color="#A7F3D0" />
              <select
                value={activeFermeFilter}
                onChange={handleFilterChange}
                aria-label="Filtrer par ferme"
                style={{
                  border: 'none', outline: 'none', background: 'transparent',
                  color: 'white', fontWeight: 600, fontSize: '0.78rem', cursor: 'pointer',
                }}
              >
                <option value="all" style={{ color: '#1e293b' }}>Toutes nos fermes</option>
                <option value="mboro" style={{ color: '#1e293b' }}>Mboro (Khondio)</option>
                <option value="ngaparou" style={{ color: '#1e293b' }}>Ngaparou (Mbour)</option>
              </select>
            </div>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: 'rgba(255,255,255,0.82)' }}>
              <Phone size={12} color="#A7F3D0" />
              <a href="tel:+221779167297" style={{ color: 'inherit' }}>Mboro 77 916 72 97</a>
              <span style={{ opacity: 0.5 }}>·</span>
              <a href="tel:+221766565586" style={{ color: 'inherit' }}>Ngaparou 76 656 55 86</a>
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexShrink: 0 }}>
            <Link
              to="/mon-compte"
              style={{
                display: 'inline-flex', alignItems: 'center', gap: '5px',
                color: location.pathname === '/mon-compte' ? '#A7F3D0' : 'white',
                fontWeight: 600, whiteSpace: 'nowrap',
              }}
            >
              <User size={14} /> Mon compte
            </Link>
            <Link
              to="/admin"
              style={{
                display: 'inline-flex', alignItems: 'center', gap: '5px',
                backgroundColor: location.pathname === '/admin' ? '#A7F3D0' : 'rgba(255,255,255,0.14)',
                color: location.pathname === '/admin' ? '#1B4332' : 'white',
                padding: '3px 10px', borderRadius: '999px',
                fontWeight: 700, whiteSpace: 'nowrap',
              }}
            >
              <Shield size={13} /> Admin
            </Link>
          </div>
        </div>
      </div>

      {/* ── Barre de navigation principale ── */}
      <nav className="glass" style={{ width: '100%', borderBottom: '1px solid var(--border-color)' }}>
        <div className="container">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', height: '68px', gap: '16px' }}>

            {/* Logo FAEN (jamais écrasé) */}
            <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
              <img
                src="/images/logo_faen.webp"
                alt="Logo FAEN"
                onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = '/images/logo_faen.jpeg'; }}
                style={{ width: '44px', height: '44px', borderRadius: '50%', objectFit: 'cover', border: '2px solid var(--primary)', flexShrink: 0 }}
              />
              <div style={{ display: 'flex', flexDirection: 'column', whiteSpace: 'nowrap' }}>
                <span style={{ fontFamily: 'var(--font-headings)', fontWeight: 800, fontSize: '1.02rem', lineHeight: 1.15, color: 'var(--primary)' }}>
                  Fermes des Niayes
                </span>
                <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 500 }}>
                  Mboro &amp; Ngaparou
                </span>
              </div>
            </Link>

            {/* Liens Desktop — centrés, aérés, sans débordement */}
            <div className="desktop-nav" style={{ alignItems: 'center', gap: '4px', flexWrap: 'nowrap' }}>
              {navLinks.map((link) => {
                const active = location.pathname === link.path;
                return (
                  <Link
                    key={link.path}
                    to={link.path}
                    style={{
                      fontWeight: active ? 700 : 600,
                      fontSize: '0.86rem',
                      whiteSpace: 'nowrap',
                      color: active ? 'var(--primary)' : 'var(--text-charcoal)',
                      backgroundColor: active ? 'var(--primary-light)' : 'transparent',
                      padding: '7px 11px',
                      borderRadius: '999px',
                      transition: 'background-color 0.2s, color 0.2s',
                    }}
                  >
                    {link.name}
                  </Link>
                );
              })}
            </div>

            {/* Actions droite : Panier + Burger mobile */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
              <Link
                to="/cart"
                aria-label="Voir le panier"
                style={{
                  position: 'relative', cursor: 'pointer',
                  display: 'inline-flex', alignItems: 'center', gap: '6px',
                  padding: '8px 12px', borderRadius: '999px',
                  backgroundColor: location.pathname === '/cart' ? 'var(--primary)' : 'var(--bg-sand)',
                  color: location.pathname === '/cart' ? 'white' : 'var(--text-charcoal)',
                  fontWeight: 600, fontSize: '0.85rem', whiteSpace: 'nowrap',
                }}
              >
                <ShoppingCart size={18} />
                <span className="cart-label">Panier</span>
                {cartItemsCount > 0 && (
                  <span style={{
                    backgroundColor: 'var(--accent)', color: 'white',
                    fontSize: '0.7rem', fontWeight: 800,
                    minWidth: '19px', height: '19px', padding: '0 5px',
                    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                    borderRadius: '999px',
                  }}>
                    {cartItemsCount}
                  </span>
                )}
              </Link>

              <button
                type="button"
                onClick={toggleMenu}
                aria-label={isMobileMenuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
                style={{ background: 'none', border: '1px solid var(--border-color)', borderRadius: '10px', padding: '7px', cursor: 'pointer', alignItems: 'center', justifyContent: 'center', color: 'var(--text-charcoal)' }}
                className="mobile-nav-toggle"
              >
                {isMobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
              </button>
            </div>
          </div>
        </div>

        {/* ── Menu Mobile / Tablette ── */}
        {isMobileMenuOpen && (
          <div style={{
            position: 'absolute', top: '100%', left: 0, width: '100%',
            backgroundColor: 'var(--white)', borderBottom: '1px solid var(--border-color)',
            padding: '16px 20px 24px', display: 'flex', flexDirection: 'column', gap: '8px',
            boxShadow: '0 16px 32px rgba(0,0,0,0.12)', maxHeight: 'calc(100vh - 70px)', overflowY: 'auto',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', backgroundColor: 'var(--bg-sand)', padding: '10px 12px', borderRadius: '10px', border: '1px solid var(--border-color)', marginBottom: '6px' }}>
              <MapPin size={16} color="var(--primary)" />
              <select
                value={activeFermeFilter}
                onChange={handleFilterChange}
                style={{ border: 'none', outline: 'none', background: 'transparent', fontWeight: 600, width: '100%', fontSize: '0.95rem' }}
              >
                <option value="all">Toutes nos fermes</option>
                <option value="mboro">Mboro (Khondio)</option>
                <option value="ngaparou">Ngaparou (Mbour)</option>
              </select>
            </div>

            {navLinks.map((link) => {
              const active = location.pathname === link.path;
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  onClick={() => setIsMobileMenuOpen(false)}
                  style={{
                    fontWeight: active ? 700 : 600,
                    fontSize: '1rem',
                    color: active ? 'var(--primary)' : 'var(--text-charcoal)',
                    backgroundColor: active ? 'var(--primary-light)' : 'transparent',
                    padding: '10px 14px',
                    borderRadius: '10px',
                  }}
                >
                  {link.name}
                </Link>
              );
            })}

            <div style={{ borderTop: '1px solid var(--border-color)', marginTop: '8px', paddingTop: '12px', display: 'flex', gap: '10px' }}>
              <Link to="/mon-compte" onClick={() => setIsMobileMenuOpen(false)} className="btn btn-primary" style={{ flex: 1, textAlign: 'center', padding: '10px', fontSize: '0.9rem' }}>
                Mon compte
              </Link>
              <Link to="/admin" onClick={() => setIsMobileMenuOpen(false)} className="btn btn-secondary" style={{ flex: 1, textAlign: 'center', padding: '10px', fontSize: '0.9rem' }}>
                Administration
              </Link>
            </div>
          </div>
        )}
      </nav>

      <style>{`
        .nav-topbar { display: none; }
        .desktop-nav { display: none; }
        .mobile-nav-toggle { display: inline-flex; }
        .cart-label { display: none; }

        @media (min-width: 1080px) {
          .nav-topbar { display: block; }
          .desktop-nav { display: flex; }
          .mobile-nav-toggle { display: none; }
          .cart-label { display: inline; }
        }
      `}</style>
    </header>
  );
};

export default Navbar;
