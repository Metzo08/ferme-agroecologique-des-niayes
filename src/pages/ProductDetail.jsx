import { useContext, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import SEO from '../components/SEO';
import { AppContext } from '../context/AppContext';
import { mediaUrl } from '../utils/mediaUrl';
import { ArrowLeft, ShoppingCart, CheckCircle, MapPin, Calendar, GraduationCap, Share2 } from 'lucide-react';

const TYPE_META = {
  plant: { label: 'Pépinière', backTo: '/nursery', cartType: 'plant' },
  equipment: { label: 'Boutique agricole', backTo: '/shop', cartType: 'equipment' },
  denree: { label: 'Le Marché des Niayes', backTo: '/marche', cartType: 'denree' },
  training: { label: 'Formations pratiques', backTo: '/trainings', cartType: null },
};

const ProductDetail = () => {
  const { type, id } = useParams();
  const { plants, equipment, denrees, trainings, addToCart } = useContext(AppContext);
  const [activeIdx, setActiveIdx] = useState(0);
  const [copied, setCopied] = useState(false);

  const meta = TYPE_META[type];
  const list =
    type === 'plant' ? plants
      : type === 'equipment' ? equipment
        : type === 'denree' ? denrees
          : type === 'training' ? trainings
            : [];

  const item = (Array.isArray(list) ? list : []).find((x) => String(x.id) === String(id));

  if (!meta || !item) {
    return (
      <div className="section container text-center" style={{ minHeight: '60vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        <SEO title="Fiche introuvable" description="Ce produit ou cette formation n'est plus disponible." noIndex />
        <h2>Élément introuvable</h2>
        <p style={{ color: 'var(--text-muted)', marginBottom: '24px' }}>Ce produit ou cette formation a peut-être été retiré du catalogue.</p>
        <Link to="/" className="btn btn-primary">Retour à l&apos;accueil</Link>
      </div>
    );
  }

  const title = item.title || item.name;
  const images = [...new Set([item.image, ...(Array.isArray(item.gallery) ? item.gallery : [])].filter(Boolean))].map((u) => mediaUrl(u));
  const mainImg = images[activeIdx] || images[0] || mediaUrl('/images/garden.webp');
  const isTraining = type === 'training';

  const jsonLd = isTraining
    ? {
        '@context': 'https://schema.org',
        '@type': 'Course',
        name: title,
        description: item.description || '',
        provider: { '@type': 'Organization', name: 'Ferme Agroécologique des Niayes' },
      }
    : {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: title,
        description: item.description || '',
        image: mainImg,
        offers: {
          '@type': 'Offer',
          priceCurrency: 'XOF',
          price: Number(item.price || 0),
          availability: (item.stock ?? 1) > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
        },
      };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="section" style={{ backgroundColor: 'var(--bg-sand)', minHeight: '80vh', paddingBottom: '80px' }}>
      <SEO
        title={`${title} — ${meta.label}`}
        description={item.description || `${title} disponible à la Ferme Agroécologique des Niayes au Sénégal.`}
        image={mainImg}
        type={isTraining ? 'website' : 'product'}
        breadcrumbs={[
          { name: 'Accueil', url: '/' },
          { name: meta.label, url: meta.backTo },
          { name: title, url: `/produit/${type}/${id}` },
        ]}
        structuredData={jsonLd}
      />

      <div className="container" style={{ maxWidth: '1040px' }}>
        <div style={{ marginBottom: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          <Link to={meta.backTo} style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontWeight: 600, color: 'var(--primary)' }}>
            <ArrowLeft size={18} /> Retour à {meta.label}
          </Link>
          <button type="button" className="btn btn-secondary" onClick={handleShare} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '8px 14px', fontSize: '0.85rem' }}>
            <Share2 size={15} /> {copied ? 'Lien copié !' : 'Partager'}
          </button>
        </div>

        <div className="card grid-2" style={{ gap: '36px', padding: 'clamp(20px, 4vw, 40px)', border: 'none', boxShadow: '0 12px 32px rgba(0,0,0,0.06)', alignItems: 'start' }}>
          <div>
            <div style={{ borderRadius: '14px', overflow: 'hidden', height: '340px', backgroundColor: '#f1f5f9' }}>
              <img
                src={mainImg}
                alt={title}
                onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = mediaUrl('/images/garden.webp'); }}
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
              />
            </div>
            {images.length > 1 && (
              <div style={{ display: 'flex', gap: '10px', marginTop: '12px', overflowX: 'auto' }}>
                {images.map((u, i) => (
                  <img
                    key={i}
                    src={u}
                    alt={`${title} ${i + 1}`}
                    className="no-lightbox"
                    onClick={() => setActiveIdx(i)}
                    style={{ width: '68px', height: '68px', objectFit: 'cover', borderRadius: '8px', cursor: 'pointer', border: `2px solid ${i === activeIdx ? 'var(--primary)' : 'var(--border-color)'}` }}
                  />
                ))}
              </div>
            )}
          </div>

          <div>
            <span className="badge" style={{ backgroundColor: 'var(--primary-light)', color: 'var(--primary)', marginBottom: '12px' }}>
              {item.category || meta.label}
            </span>
            <h1 style={{ fontSize: 'clamp(1.6rem, 3.5vw, 2.2rem)', margin: '0 0 12px', color: 'var(--text-charcoal)' }}>{title}</h1>
            <p style={{ color: 'var(--text-muted)', lineHeight: 1.75, marginBottom: '20px' }}>{item.description}</p>

            {item.tips && (
              <div style={{ backgroundColor: '#E8F5E9', padding: '14px 16px', borderRadius: '10px', marginBottom: '20px', fontSize: '0.9rem', color: '#1B5E20' }}>
                <strong>Conseil agroécologique :</strong> {item.tips}
              </div>
            )}
            {item.specs && (
              <div style={{ backgroundColor: '#F1F5F9', padding: '14px 16px', borderRadius: '10px', marginBottom: '20px', fontSize: '0.9rem', color: 'var(--text-charcoal)' }}>
                <strong>Caractéristiques :</strong> {item.specs}
              </div>
            )}

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', marginBottom: '24px', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
              {item.location && <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}><MapPin size={16} color="var(--primary)" /> {item.location === 'both' ? 'Mboro & Ngaparou' : item.location}</span>}
              {item.date && <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}><Calendar size={16} color="var(--primary)" /> {item.date}</span>}
              {item.duration && <span>• {item.duration}</span>}
            </div>

            <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
              <div>
                <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--primary)' }}>
                  {Number(item.price || 0).toLocaleString('fr-FR')} FCFA
                  {item.unite ? <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)', fontWeight: 600 }}> / {item.unite}</span> : null}
                </div>
                {!isTraining && (
                  <div style={{ fontSize: '0.85rem', marginTop: '4px', color: (item.stock ?? 0) > 0 ? 'var(--primary)' : '#D32F2F', display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 600 }}>
                    <CheckCircle size={14} /> {(item.stock ?? 0) > 0 ? `${item.stock} en stock` : 'Rupture de stock'}
                  </div>
                )}
                {isTraining && (
                  <div style={{ fontSize: '0.85rem', marginTop: '4px', color: 'var(--primary)', fontWeight: 600 }}>
                    {item.availablePlaces ?? 0} place(s) restante(s)
                  </div>
                )}
              </div>

              {isTraining ? (
                <Link to="/trainings" className="btn btn-primary" style={{ padding: '12px 24px', display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                  <GraduationCap size={18} /> S&apos;inscrire à cette formation
                </Link>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={(item.stock ?? 0) <= 0}
                  onClick={() => addToCart(item, meta.cartType)}
                  style={{ padding: '12px 24px', display: 'inline-flex', alignItems: 'center', gap: '8px' }}
                >
                  <ShoppingCart size={18} /> Ajouter au panier
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductDetail;
