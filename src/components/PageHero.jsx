// =============================================================
// Bloc « héros » réutilisable : titre / sous-titre / image / vidéo
// modifiables via le CMS (espace admin → onglet « Contenus du site »).
// Si hero.video est défini (URL ou Data URL), une vidéo de fond
// muette en boucle est affichée à la place de l'image.
// =============================================================
import React, { useContext } from 'react';
import { AppContext } from '../context/AppContext';

const PageHero = ({ cle, defaut = {}, style = {}, children = null, badgeStyle = {}, overlay = null }) => {
  const { getContent } = useContext(AppContext);
  const hero = getContent(cle, defaut);
  const image = hero.image || defaut.image;
  const video = hero.video || defaut.video || '';

  return (
    <section style={{
      position: 'relative', minHeight: '480px', display: 'flex', alignItems: 'center',
      justifyContent: 'center', textAlign: 'center', padding: '60px 20px',
      color: 'white', overflow: 'hidden',
      backgroundImage: video ? undefined : (image ? `url("${image}")` : undefined),
      backgroundSize: 'cover', backgroundPosition: 'center',
      ...style,
    }}>
      {video ? (
        <video
          src={video}
          autoPlay muted loop playsInline
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', zIndex: 0 }}
        />
      ) : null}
      <div style={{
        position: 'absolute', inset: 0,
        background: overlay || 'linear-gradient(135deg, rgba(21,101,192,0.82) 0%, rgba(27,94,32,0.65) 55%, rgba(0,0,0,0.5) 100%)',
        zIndex: 1
      }} />
      <div style={{ position: 'relative', zIndex: 2, maxWidth: '820px', textShadow: '0 2px 14px rgba(0,0,0,0.5)' }}>
        {hero.badge && (
          <span className="badge" style={{
            display: 'inline-block', backgroundColor: '#1565C0', color: 'white',
            borderRadius: '999px', padding: '7px 22px', fontSize: '0.95rem',
            fontWeight: 700, marginBottom: '22px', letterSpacing: '0.5px',
            boxShadow: '0 4px 14px rgba(0,0,0,0.3)', ...badgeStyle,
          }}>
            {hero.badge}
          </span>
        )}
        {hero.title && (
          <h1 style={{ color: 'white', marginBottom: '18px', fontSize: 'clamp(2.5rem, 5.5vw, 4.2rem)', lineHeight: 1.1, whiteSpace: 'pre-line' }}>
            {hero.title}
          </h1>
        )}
        {hero.subtitle && (
          <p style={{ margin: '0 auto 32px', fontSize: '1.2rem', color: 'rgba(255,255,255,0.92)', maxWidth: '680px', lineHeight: 1.75 }}>
            {hero.subtitle}
          </p>
        )}
        {children}
      </div>
    </section>
  );
};

export default PageHero;
