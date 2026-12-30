import React, { useContext, useState } from 'react';
import SEO from '../components/SEO';
import PageHero from '../components/PageHero';
import { AppContext } from '../context/AppContext';
import {
  ShoppingCart, Search, CheckCircle, Package, Info, Leaf,
  Truck, ShieldCheck, MapPin, X
} from 'lucide-react';
import { Link } from 'react-router-dom';

// =============================================================
// Le Marché des Niayes — vente en ligne de denrées alimentaires
// (légumes, viandes, poissons, fruits, œufs, produits de la ruche…).
// Catalogue 100 % géré depuis l'espace admin (ajout / modification /
// suppression / photos compressées automatiquement).
// =============================================================

const CATEGORIES_ICONS = {
  'Légumes': '🥕',
  'Viandes': '🍗',
  'Poissons': '🐟',
  'Fruits': '🥭',
  'Œufs & volailles': '🥚',
  'Produits de la ruche': '🍯',
  'Céréales & légumineuses': '🌾',
  'Herbes & aromates': '🌿',
  'Autres denrées': '🧺',
};

const Marche = () => {
  const { denrees, addToCart, activeFermeFilter } = useContext(AppContext);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [activeGalleryIdx, setActiveGalleryIdx] = useState(0);

  const openProductModal = (item) => {
    setActiveGalleryIdx(0);
    setSelectedProduct(item);
  };

  const siteDenrees = (Array.isArray(denrees) ? denrees : []).filter((item) =>
    activeFermeFilter === 'all' || item.location === 'both' || item.location === activeFermeFilter
  );

  const categories = [...new Set(siteDenrees.map((item) => item.category).filter(Boolean))];
  const isCategoryAvailable = categoryFilter === 'all' || categories.includes(categoryFilter);
  const activeCategory = isCategoryAvailable ? categoryFilter : 'all';

  const todayStr = new Date().toISOString().slice(0, 10);
  const isFresh = (item) => item.date_recolte === todayStr;

  const filteredDenrees = siteDenrees
    .filter((item) => {
      const matchCategory = activeCategory === 'all' || item.category === activeCategory;
      const matchSearch =
        item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (item.description || '').toLowerCase().includes(searchTerm.toLowerCase());
      return matchCategory && matchSearch;
    })
    .sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0) || a.name.localeCompare(b.name));

  return (
    <div style={{ backgroundColor: 'var(--bg-sand)', minHeight: '100vh', paddingBottom: '80px' }}>
      <SEO
        title="Le Marché des Niayes — Denrées alimentaires fraîches"
        description="Achetez en ligne les denrées alimentaires fraîches des Fermes des Niayes : légumes bio, viandes et volailles élevées en plein air, poissons de nos étangs, fruits de saison et miel pur du Sénégal."
        keywords="marché Sénégal, légumes bio Niayes, viande fermière, tilapia frais, miel pur, denrées alimentaires Mboro, circuit court"
        image="/images/garden.webp"
      />

      {/* ─── HERO (modifiable depuis l'admin → Contenus du site) ─── */}
      <PageHero
        cle="marche.hero"
        style={{ minHeight: '480px', padding: '60px 20px' }}
        overlay="linear-gradient(135deg, rgba(46,125,50,0.85) 0%, rgba(0,131,143,0.65) 55%, rgba(0,0,0,0.45) 100%)"
        defaut={{
          badge: '🛒 Frais & local',
          title: 'Le Marché des Niayes',
          subtitle: "Légumes, viandes, poissons, fruits et produits de la récolte : toutes nos denrées alimentaires fraîches, cultivées et élevées en agroécologie à Mboro et Ngaparou.",
          image: '/images/garden.webp',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', flexWrap: 'wrap' }}>
          {[
            { value: '🌱 100%', label: 'Agroécologique' },
            { value: '🚚 24h', label: 'Livraison frais' },
            { value: '📍 2', label: 'Fermes' },
          ].map((s, i) => (
            <div key={i} style={{
              backgroundColor: 'rgba(15, 23, 42, 0.55)',
              backdropFilter: 'blur(12px)',
              border: '1px solid rgba(255, 255, 255, 0.15)',
              borderRadius: '14px',
              padding: '12px 24px',
              textAlign: 'center',
              minWidth: '110px',
              boxShadow: '0 8px 32px 0 rgba(0, 0, 0, 0.25)'
            }}>
              <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#FFFFFF', lineHeight: 1 }}>{s.value}</div>
              <div style={{ fontSize: '0.78rem', color: '#E2E8F0', fontWeight: 600, marginTop: '6px' }}>{s.label}</div>
            </div>
          ))}
        </div>
      </PageHero>

      <div className="container" style={{ marginTop: '60px' }}>

        {/* ─── ENGAGEMENTS (texte modifiable via l'admin) ─── */}
        <div className="grid-2" style={{ gap: '40px', alignItems: 'center', marginBottom: '70px' }}>
          <div className="card" style={{ border: 'none', padding: '44px', backgroundColor: 'var(--white)', boxShadow: '0 8px 30px rgba(0,0,0,0.04)' }}>
            <span className="badge" style={{ backgroundColor: 'var(--primary)', color: 'white', marginBottom: '16px' }}>Circuit court</span>
            <h2 style={{ color: 'var(--text-charcoal)', marginBottom: '24px', fontSize: '2rem' }}>Du champ à votre table</h2>
            <p style={{ lineHeight: 1.9, fontSize: '1.05rem', color: 'var(--text-muted)', marginBottom: '20px' }}>
              Le Marché des Niayes regroupe toutes nos <strong>denrées alimentaires fraîches</strong> : légumes du maraîchage bio, viandes et volailles élevées en plein air, poissons de nos bassins, fruits de saison, œufs fermiers et produits de la ruche. Chaque denrée est récoltée ou préparée à la commande.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '28px' }}>
              {[
                { icon: <Leaf size={18} color="var(--primary)" />, text: 'Culture et élevage 100% agroécologiques, sans produits chimiques de synthèse' },
                { icon: <Truck size={18} color="var(--primary)" />, text: 'Livraison réfrigérée sur Dakar, Mboro, Ngaparou et la Petite-Côte' },
                { icon: <ShieldCheck size={18} color="var(--primary)" />, text: 'Fraîcheur garantie : récolte et expédition le jour même' },
                { icon: <MapPin size={18} color="var(--primary)" />, text: 'Retrait gratuit à nos fermes de Mboro et Ngaparou' },
              ].map((item, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.95rem', color: 'var(--text-charcoal)' }}>
                  {item.icon}
                  <span>{item.text}</span>
                </div>
              ))}
            </div>
          </div>
          <div style={{ borderRadius: 'var(--radius-md)', overflow: 'hidden', height: '440px', boxShadow: '0 10px 30px rgba(0,0,0,0.08)' }}>
            <img
              src="/images/ferme_1.webp"
              alt="Récolte fraîche des Fermes des Niayes"
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          </div>
        </div>

        {/* ─── CATALOGUE DES DENRÉES ─── */}
        <div id="catalogue-marche">
          <div style={{ textAlign: 'center', marginBottom: '44px' }}>
            <span className="badge" style={{ backgroundColor: 'var(--accent)', color: 'white', marginBottom: '12px' }}>Disponibilités du jour</span>
            <h2 style={{ fontSize: '2rem', color: 'var(--text-charcoal)', margin: 0 }}>Toutes nos denrées alimentaires</h2>
            <p style={{ color: 'var(--text-muted)', marginTop: '10px' }}>Filtrez par catégorie ou recherchez le produit dont vous avez besoin.</p>
          </div>

          {/* Barre de recherche */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px', backgroundColor: 'var(--white)', padding: '16px 20px', borderRadius: '16px', boxShadow: '0 4px 15px rgba(0,0,0,0.02)' }}>
            <div style={{ position: 'relative', width: '100%' }}>
              <Search size={18} color="var(--text-muted)" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)' }} />
              <input
                type="text"
                placeholder="Rechercher une denrée (ex: tomate, poulet, tilapia, miel)..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{
                  width: '100%',
                  padding: '12px 14px 12px 42px',
                  borderRadius: '12px',
                  border: '1px solid var(--border-color)',
                  fontSize: '0.95rem',
                  outline: 'none',
                  backgroundColor: 'var(--bg-sand)'
                }}
              />
            </div>
            {searchTerm && (
              <button onClick={() => setSearchTerm('')} aria-label="Effacer la recherche" style={{ border: 'none', background: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
                <X size={20} />
              </button>
            )}
          </div>


          {/* Filtres par catégorie */}
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '36px', justifyContent: 'center' }}>
            <button
              onClick={() => setCategoryFilter('all')}
              style={{
                backgroundColor: activeCategory === 'all' ? 'var(--primary)' : 'var(--white)',
                color: activeCategory === 'all' ? 'white' : 'var(--text-charcoal)',
                border: '1px solid var(--border-color)',
                borderRadius: '999px',
                padding: '10px 22px',
                fontWeight: 700,
                cursor: 'pointer',
                fontSize: '0.9rem'
              }}
            >
              🧺 Toutes
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setCategoryFilter(cat)}
                style={{
                  backgroundColor: activeCategory === cat ? 'var(--primary)' : 'var(--white)',
                  color: activeCategory === cat ? 'white' : 'var(--text-charcoal)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '999px',
                  padding: '10px 22px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  fontSize: '0.9rem'
                }}
              >
                {CATEGORIES_ICONS[cat] || '🍽️'} {cat}
              </button>
            ))}
          </div>


          {/* Grille de produits */}
          {filteredDenrees.length > 0 ? (
            <div className="grid-3" style={{ gap: '30px' }}>
              {filteredDenrees.map((item) => (
                <div key={item.id} className="card hover-scale" style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden', border: 'none', boxShadow: '0 8px 24px rgba(0,0,0,0.05)' }}>
                  <div className="card-img-wrapper" style={{ height: '200px', position: 'relative' }}>
                    <img
                      src={item.image || '/images/garden.webp'}
                      alt={item.name}
                      className="card-img"
                      onError={(err) => { err.currentTarget.onerror = null; err.currentTarget.src = '/images/garden.webp'; }}
                    />
                    <span style={{
                      position: 'absolute', top: '12px', left: '12px',
                      backgroundColor: 'rgba(255,255,255,0.92)', color: 'var(--primary)',
                      padding: '4px 12px', borderRadius: '999px', fontSize: '0.75rem', fontWeight: 800
                    }}>
                      {CATEGORIES_ICONS[item.category] || '🍽️'} {item.category}
                    </span>
                    {item.featured && (
                      <span style={{
                        position: 'absolute', top: '12px', right: '12px',
                        backgroundColor: '#00838F', color: 'white',
                        padding: '4px 10px', borderRadius: '999px', fontSize: '0.7rem', fontWeight: 800,
                        boxShadow: '0 2px 8px rgba(0,131,143,0.4)'
                      }}>
                        ⭐ Produit du moment
                      </span>
                    )}
                    {isFresh(item) && (
                      <span style={{
                        position: 'absolute', bottom: '10px', left: '12px',
                        backgroundColor: 'var(--primary)', color: 'white',
                        padding: '3px 10px', borderRadius: '999px', fontSize: '0.7rem', fontWeight: 800
                      }}>
                        🌱 Récolté aujourd'hui
                      </span>
                    )}
                  </div>
                  <div className="card-body" style={{ display: 'flex', flexDirection: 'column', flexGrow: 1, padding: '20px' }}>
                    <h4 style={{ marginBottom: '10px', fontSize: '1.1rem', color: 'var(--text-charcoal)', lineHeight: '1.3', cursor: 'pointer' }} onClick={() => openProductModal(item)}>
                      {item.name}
                    </h4>
                    <p style={{ fontSize: '0.88rem', marginBottom: '18px', flexGrow: 1, color: 'var(--text-muted)', lineHeight: 1.5 }}>
                      {item.description}
                    </p>
                    <div style={{ marginTop: 'auto', borderTop: '1px solid var(--border-color)', paddingTop: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <span style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-charcoal)' }}>
                          {item.price.toLocaleString('fr-FR')} F <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)' }}>/ {item.unite || 'kg'}</span>
                        </span>
                        {item.stock > 0 ? (
                          <span style={{ fontSize: '0.78rem', color: 'var(--primary)', display: 'inline-flex', alignItems: 'center', gap: '4px', fontWeight: 600 }}>
                            <CheckCircle size={12} /> {item.stock} {item.unite || 'unité(s)'}
                          </span>
                        ) : (
                          <span style={{ fontSize: '0.78rem', color: '#D32F2F', fontWeight: 600 }}>Rupture</span>
                        )}
                      </div>
                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        <button
                          className="btn btn-secondary"
                          style={{ flex: '1 1 95px', padding: '9px 12px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '5px', fontSize: '0.84rem' }}
                          onClick={() => openProductModal(item)}
                          title="Voir les détails"
                        >
                          <Info size={14} /> Détails
                        </button>
                        <button
                          className="btn btn-primary"
                          style={{ flex: '1 1 110px', padding: '9px 14px', borderRadius: 'var(--radius-full)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '5px', fontSize: '0.84rem' }}
                          onClick={() => addToCart(item, 'denree')}
                          disabled={item.stock === 0}
                          title="Ajouter au panier"
                        >
                          <ShoppingCart size={14} />
                          {item.stock > 0 ? 'Ajouter' : 'Rupture'}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="card text-center" style={{ padding: '60px', alignItems: 'center', border: 'none' }}>
              <Package size={64} color="var(--border-color)" style={{ marginBottom: '24px' }} />
              <h3 style={{ fontSize: '1.5rem', marginBottom: '16px' }}>Aucune denrée pour cette sélection</h3>
              <p style={{ color: 'var(--text-muted)' }}>Essayez de modifier votre filtre, ou sélectionnez « Toutes nos fermes » dans le menu.</p>
              <button className="btn btn-secondary mt-16" onClick={() => { setCategoryFilter('all'); setSearchTerm(''); }}>Voir toutes les denrées</button>
            </div>
          )}
        </div>


        {/* ─── MODALE DÉTAIL PRODUIT ─── */}
        {selectedProduct && (() => {
          const modalImages = [...new Set([selectedProduct.image, ...(Array.isArray(selectedProduct.gallery) ? selectedProduct.gallery : [])].filter(Boolean))];
          const mainImg = modalImages[activeGalleryIdx] || modalImages[0] || '/images/garden.webp';
          return (
          <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', backgroundColor: 'rgba(0,0,0,0.6)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', backdropFilter: 'blur(4px)' }} onClick={() => setSelectedProduct(null)}>
            <div className="card animate-slide" style={{ width: '100%', maxWidth: '640px', maxHeight: '90vh', overflowY: 'auto', margin: '20px', padding: '0', position: 'relative' }} onClick={(e) => e.stopPropagation()}>
              <button onClick={() => setSelectedProduct(null)} aria-label="Fermer" style={{ position: 'absolute', top: '16px', right: '16px', background: 'rgba(255,255,255,0.9)', border: 'none', borderRadius: '50%', padding: '8px', cursor: 'pointer', color: 'var(--text-charcoal)', zIndex: 2 }}>
                <X size={20} />
              </button>
              <div style={{ position: 'relative', width: '100%', height: '260px', overflow: 'hidden', backgroundColor: '#f3f4f6' }}>
                <img
                  src={mainImg}
                  alt={selectedProduct.name}
                  className="no-lightbox"
                  onError={(err) => { err.currentTarget.onerror = null; err.currentTarget.src = '/images/garden.webp'; }}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                />
                {selectedProduct.featured && (
                  <span style={{ position: 'absolute', top: '12px', right: '12px', backgroundColor: '#00838F', color: 'white', padding: '4px 10px', borderRadius: '999px', fontSize: '0.7rem', fontWeight: 800, boxShadow: '0 2px 8px rgba(0,131,143,0.4)' }}>
                    ⭐ Produit du moment
                  </span>
                )}
                {isFresh(selectedProduct) && (
                  <span style={{ position: 'absolute', bottom: '10px', left: '12px', backgroundColor: 'var(--primary)', color: 'white', padding: '3px 10px', borderRadius: '999px', fontSize: '0.7rem', fontWeight: 800 }}>
                    🌱 Récolté aujourd'hui
                  </span>
                )}
                {modalImages.length > 1 && (
                  <div style={{ position: 'absolute', bottom: '8px', left: '50%', transform: 'translateX(-50%)', display: 'flex', gap: '6px' }}>
                    {modalImages.map((_, i) => (
                      <button
                        type="button"
                        key={i}
                        aria-label={`Image ${i + 1}`}
                        onClick={() => setActiveGalleryIdx(i)}
                        style={{ width: '11px', height: '11px', padding: 0, borderRadius: '50%', backgroundColor: i === activeGalleryIdx ? 'var(--primary)' : 'rgba(255,255,255,0.75)', cursor: 'pointer', border: '2px solid white', boxShadow: '0 1px 3px rgba(0,0,0,0.25)' }}
                      />
                    ))}
                  </div>
                )}
              </div>
              {modalImages.length > 1 && (
                <div style={{ padding: '10px 28px 0', display: 'flex', gap: '8px', overflowX: 'auto' }}>
                  {modalImages.map((url, i) => (
                    <img
                      key={i}
                      src={url}
                      alt={`${selectedProduct.name} ${i + 1}`}
                      className="no-lightbox"
                      onClick={() => setActiveGalleryIdx(i)}
                      onError={(err) => { err.currentTarget.style.display = 'none'; }}
                      style={{ width: '68px', height: '68px', objectFit: 'cover', borderRadius: '8px', border: `2px solid ${i === activeGalleryIdx ? 'var(--primary)' : 'var(--border-color)'}`, cursor: 'pointer', flexShrink: 0, opacity: i === activeGalleryIdx ? 1 : 0.75 }}
                    />
                  ))}
                </div>
              )}
              <div style={{ padding: '28px' }}>
                <span className="badge" style={{ backgroundColor: 'var(--primary-light)', color: 'var(--primary)', marginBottom: '12px' }}>
                  {CATEGORIES_ICONS[selectedProduct.category] || '🍽️'} {selectedProduct.category}
                </span>
                <h3 style={{ marginBottom: '12px', color: 'var(--text-charcoal)' }}>{selectedProduct.name}</h3>
                <p style={{ color: 'var(--text-muted)', lineHeight: 1.7, marginBottom: '20px' }}>{selectedProduct.description}</p>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--border-color)', paddingTop: '20px', flexWrap: 'wrap', gap: '12px' }}>
                  <div>
                    <span style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--primary)' }}>
                      {selectedProduct.price.toLocaleString('fr-FR')} FCFA
                    </span>
                    <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}> / {selectedProduct.unite || 'kg'}</span>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: '6px 0 0' }}>
                      {selectedProduct.stock > 0 ? `Disponible : ${selectedProduct.stock} ${selectedProduct.unite || 'unité(s)'}` : 'Rupture de stock'}
                    </p>
                  </div>
                  <button
                    className="btn btn-primary"
                    style={{ padding: '12px 24px', display: 'flex', alignItems: 'center', gap: '8px' }}
                    disabled={selectedProduct.stock === 0}
                    onClick={() => { addToCart(selectedProduct, 'denree'); setSelectedProduct(null); }}
                  >
                    <ShoppingCart size={18} /> Ajouter au panier
                  </button>
                </div>
              </div>
            </div>
          </div>
          );
        })()}


        {/* ─── CTA FINAL ─── */}
        <div className="card text-center" style={{ marginTop: '70px', padding: '48px', border: 'none', boxShadow: '0 10px 30px rgba(0,0,0,0.05)', background: 'linear-gradient(135deg, var(--primary-light) 0%, var(--white) 100%)' }}>
          <h2 style={{ color: 'var(--text-charcoal)', marginBottom: '16px' }}>Envie de cultiver vos propres denrées ?</h2>
          <p style={{ color: 'var(--text-muted)', maxWidth: '600px', margin: '0 auto 28px', lineHeight: 1.7 }}>
            Découvrez aussi notre pépinière de plants agroécologiques et nos formations pratiques pour devenir autonome.
          </p>
          <div style={{ display: 'flex', gap: '14px', justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link to="/nursery" className="btn btn-primary" style={{ padding: '12px 28px', display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
              <Leaf size={18} /> Voir la pépinière
            </Link>
            <Link to="/trainings" className="btn btn-secondary" style={{ padding: '12px 28px' }}>
              Nos formations
            </Link>
          </div>
        </div>

      </div>
    </div>
  );
};

export default Marche;

