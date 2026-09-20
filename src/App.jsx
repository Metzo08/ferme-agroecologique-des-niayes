import React, { useState, useEffect, Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { AppProvider } from './context/AppContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ScrollToTop from './components/ScrollToTop';
import Lightbox from './components/Lightbox';

// Code-splitting : chaque page est chargée à la demande (chunk séparé).
const Home = lazy(() => import('./pages/Home'));
const Nursery = lazy(() => import('./pages/Nursery'));
const Camping = lazy(() => import('./pages/Camping'));
const Farms = lazy(() => import('./pages/Farms'));
const Shop = lazy(() => import('./pages/Shop'));
const Services = lazy(() => import('./pages/Services'));
const Trainings = lazy(() => import('./pages/Trainings'));
const Admin = lazy(() => import('./pages/Admin'));
const Cart = lazy(() => import('./pages/Cart'));
const Pisciculture = lazy(() => import('./pages/Pisciculture'));
const Apiculture = lazy(() => import('./pages/Apiculture'));
const Transformation = lazy(() => import('./pages/Transformation'));
const Partnership = lazy(() => import('./pages/Partnership'));
const NotFound = lazy(() => import('./pages/NotFound'));
const MyAccount = lazy(() => import('./pages/MyAccount'));
const Legal = lazy(() => import('./pages/Legal'));

function App() {
  const [lightboxImg, setLightboxImg] = useState(null);

  useEffect(() => {
    // Écouteur global pour ouvrir la lightbox sur clic de n'importe quelle image
    const handleGlobalClick = (e) => {
      if (e.target.tagName === 'IMG') {
        // Ignorer les logos de la navigation et du footer
        if (e.target.closest('nav') || e.target.closest('footer')) return;
        // Ignorer les petites icônes si elles ont une classe spécifique
        if (e.target.classList.contains('no-lightbox')) return;
        
        setLightboxImg(e.target.src);
      }
    };

    document.addEventListener('click', handleGlobalClick);
    return () => document.removeEventListener('click', handleGlobalClick);
  }, []);

  return (
    <HelmetProvider>
      <AppProvider>
      <Router>
        {/* ScrollToTop remet la page en haut à chaque changement de route */}
        <ScrollToTop />
        <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
          <Navbar />
          <main style={{ flex: 1 }}>
            <Suspense fallback={<div className="section container" style={{ minHeight: '50vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>Chargement…</div>}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/farms" element={<Farms />} />
              <Route path="/nursery" element={<Nursery />} />
              <Route path="/shop" element={<Shop />} />
              <Route path="/camping" element={<Camping />} />
              <Route path="/services" element={<Services />} />
              <Route path="/trainings" element={<Trainings />} />
              <Route path="/admin" element={<Admin />} />
              <Route path="/cart" element={<Cart />} />
              <Route path="/pisciculture" element={<Pisciculture />} />
              <Route path="/apiculture" element={<Apiculture />} />
              <Route path="/transformation" element={<Transformation />} />
              <Route path="/partenariat" element={<Partnership />} />
              <Route path="/mon-compte" element={<MyAccount />} />
              <Route path="/mentions-legales" element={<Legal doc="mentions" />} />
              <Route path="/cgv" element={<Legal doc="cgv" />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
            </Suspense>
          </main>
          <Footer />
        </div>
        
        {/* Lightbox globale */}
        {lightboxImg && (
          <Lightbox src={lightboxImg} onClose={() => setLightboxImg(null)} />
        )}
      </Router>
    </AppProvider>
    </HelmetProvider>
  );
}

export default App;

