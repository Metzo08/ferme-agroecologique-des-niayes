import { useState, useEffect, Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { AppProvider } from './context/AppContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ScrollToTop from './components/ScrollToTop';
import Lightbox from './components/Lightbox';
import ErrorBoundary from './components/ErrorBoundary';
import FloatingWhatsApp from './components/FloatingWhatsApp';

// Code-splitting avec reprise sur erreur : après un déploiement, le cache du
// navigateur peut référencer un chunk renommé (404) → page blanche. On recharge
// automatiquement une fois pour récupérer le nouveau index.html.
const lazyRetry = (importer, cacheKey) =>
  lazy(async () => {
    try {
      return await importer();
    } catch (err) {
      const key = `ferme_chunk_reload_${cacheKey}`;
      if (!sessionStorage.getItem(key)) {
        sessionStorage.setItem(key, '1');
        window.location.reload();
      }
      throw err;
    }
  });

const Home = lazyRetry(() => import('./pages/Home'), 'home');
const Nursery = lazyRetry(() => import('./pages/Nursery'), 'nursery');
const Camping = lazyRetry(() => import('./pages/Camping'), 'camping');
const Farms = lazyRetry(() => import('./pages/Farms'), 'farms');
const Shop = lazyRetry(() => import('./pages/Shop'), 'shop');
const Marche = lazyRetry(() => import('./pages/Marche'), 'marche');
const Services = lazyRetry(() => import('./pages/Services'), 'services');
const Trainings = lazyRetry(() => import('./pages/Trainings'), 'trainings');
const Admin = lazyRetry(() => import('./pages/Admin'), 'admin');
const Cart = lazyRetry(() => import('./pages/Cart'), 'cart');
const Pisciculture = lazyRetry(() => import('./pages/Pisciculture'), 'pisciculture');
const Apiculture = lazyRetry(() => import('./pages/Apiculture'), 'apiculture');
const Transformation = lazyRetry(() => import('./pages/Transformation'), 'transformation');
const Partnership = lazyRetry(() => import('./pages/Partnership'), 'partenariat');
const NotFound = lazyRetry(() => import('./pages/NotFound'), 'notfound');
const MyAccount = lazyRetry(() => import('./pages/MyAccount'), 'myaccount');
const Legal = lazyRetry(() => import('./pages/Legal'), 'legal');
const ProductDetail = lazyRetry(() => import('./pages/ProductDetail'), 'productdetail');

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
            <ErrorBoundary>
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/farms" element={<Farms />} />
                <Route path="/nursery" element={<Nursery />} />
                <Route path="/shop" element={<Shop />} />
                <Route path="/marche" element={<Marche />} />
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
                <Route path="/produit/:type/:id" element={<ProductDetail />} />
                <Route path="/mentions-legales" element={<Legal doc="mentions" />} />
                <Route path="/cgv" element={<Legal doc="cgv" />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </ErrorBoundary>
            </Suspense>
          </main>
          <Footer />
        </div>

        <FloatingWhatsApp />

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

